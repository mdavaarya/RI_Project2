import { supabase, isConfigured } from './supabase';
import { HelpdeskTicket, HelpdeskMessage, TicketCategory, TicketStatus } from '../types';
import { dataCache } from '../utils/dataCache';

const TICKETS_KEY = 'simkopdes_helpdesk_tickets';
const MESSAGES_KEY = 'simkopdes_helpdesk_messages';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isDemoSessionActive(): boolean {
  try {
    const raw = localStorage.getItem('simkopdes_local_store');
    if (!raw) return false;
    const store = JSON.parse(raw);
    const uid = store?.activeSession?.user?.id;
    return Boolean(uid && !UUID_REGEX.test(uid));
  } catch {
    return false;
  }
}

function getStore<T>(key: string, defaultVal: T[]): T[] {
  const data = localStorage.getItem(key);
  if (!data) return defaultVal;
  try {
    return JSON.parse(data);
  } catch {
    return defaultVal;
  }
}

function saveStore<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

export const helpdeskService = {
  /**
   * Create a new complaint ticket with an initial message
   */
  async createTicket(params: {
    member_id: string;
    nama_pengadu: string;
    nomor_anggota: string;
    judul: string;
    kategori: TicketCategory;
    initialMessage: string;
  }): Promise<{ success: boolean; ticket?: HelpdeskTicket; error?: string }> {
    if (!params.judul.trim()) return { success: false, error: 'Judul pengaduan wajib diisi.' };
    if (!params.initialMessage.trim()) return { success: false, error: 'Pesan pengaduan tidak boleh kosong.' };

    if (isConfigured && !isDemoSessionActive()) {
      try {
        const { data: ticketData, error: tktErr } = await supabase
          .from('helpdesk_tickets')
          .insert({
            member_id: params.member_id,
            nama_pengadu: params.nama_pengadu,
            nomor_anggota: params.nomor_anggota,
            judul: params.judul.trim(),
            kategori: params.kategori,
            status: 'menunggu',
            unread_by_admin: true,
          })
          .select()
          .single();

        if (tktErr || !ticketData) {
          return { success: false, error: tktErr?.message || 'Gagal membuat tiket pengaduan.' };
        }

        await supabase.from('helpdesk_messages').insert([
          {
            ticket_id: ticketData.id,
            sender_role: 'anggota',
            sender_name: params.nama_pengadu,
            message: params.initialMessage.trim(),
          },
          {
            ticket_id: ticketData.id,
            sender_role: 'system_bot',
            sender_name: 'Asisten Layanan SIMKOPDES',
            message: `Halo ${params.nama_pengadu}, laporan Anda perihal "${params.judul}" telah tercatat di sistem Helpdesk Koperasi. Pengurus koperasi desa akan segera meninjau dan merespons pesan Anda di sini.`,
          },
        ]);

        dataCache.invalidate('helpdesk:tickets:');
        dataCache.invalidate(`helpdesk:messages:${ticketData.id}`);
        return { success: true, ticket: ticketData as HelpdeskTicket };
      } catch (err: any) {
        return { success: false, error: err.message || 'Gagal membuat tiket.' };
      }
    }

    const tickets = getStore<HelpdeskTicket>(TICKETS_KEY, []);
    const messages = getStore<HelpdeskMessage>(MESSAGES_KEY, []);

    const ticketId = `tkt-${Date.now()}`;
    const newTicket: HelpdeskTicket = {
      id: ticketId,
      member_id: params.member_id,
      nama_pengadu: params.nama_pengadu,
      nomor_anggota: params.nomor_anggota,
      judul: params.judul.trim(),
      kategori: params.kategori,
      status: 'menunggu',
      tanggal_buat: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      unread_by_admin: true,
    };

    const firstMsg: HelpdeskMessage = {
      id: `msg-${Date.now()}`,
      ticket_id: ticketId,
      sender_role: 'anggota',
      sender_name: params.nama_pengadu,
      message: params.initialMessage.trim(),
      tanggal_kirim: new Date().toISOString(),
    };

    const botReply: HelpdeskMessage = {
      id: `msg-${Date.now() + 1}`,
      ticket_id: ticketId,
      sender_role: 'system_bot',
      sender_name: 'Asisten Layanan SIMKOPDES',
      message: `Halo ${params.nama_pengadu}, laporan Anda perihal "${params.judul}" telah tercatat di sistem Helpdesk Koperasi. Pengurus koperasi desa akan segera meninjau dan merespons pesan Anda di sini.`,
      tanggal_kirim: new Date(Date.now() + 1000).toISOString(),
    };

    tickets.unshift(newTicket);
    messages.push(firstMsg, botReply);

    saveStore(TICKETS_KEY, tickets);
    saveStore(MESSAGES_KEY, messages);
    dataCache.invalidate('helpdesk:tickets:');
    dataCache.invalidate(`helpdesk:messages:${ticketId}`);

    return { success: true, ticket: newTicket };
  },

  /**
   * Get tickets (filtered by member_id or all for admin)
   */
  async getTickets(memberId?: string, force = false): Promise<HelpdeskTicket[]> {
    const cacheKey = `helpdesk:tickets:${memberId || 'all'}`;
    return dataCache.fetch(cacheKey, async () => {
      if (isConfigured && !isDemoSessionActive()) {
        try {
          let query = supabase
            .from('helpdesk_tickets')
            .select('*')
            .order('updated_at', { ascending: false });

          if (memberId) {
            query = query.eq('member_id', memberId);
          }

          const { data, error } = await query;
          if (!error && data) {
            return data as HelpdeskTicket[];
          }
        } catch {
          // Fall back to local store
        }
      }

      const tickets = getStore<HelpdeskTicket>(TICKETS_KEY, []);
      if (memberId) {
        return tickets.filter((t) => t.member_id === memberId);
      }
      return tickets;
    }, { force });
  },

  /**
   * Get messages for a ticket
   */
  async getMessages(ticketId: string, force = false): Promise<HelpdeskMessage[]> {
    return dataCache.fetch(`helpdesk:messages:${ticketId}`, async () => {
      if (isConfigured && !isDemoSessionActive()) {
        try {
          const { data, error } = await supabase
            .from('helpdesk_messages')
            .select('*')
            .eq('ticket_id', ticketId)
            .order('tanggal_kirim', { ascending: true });

          if (!error && data) {
            return data as HelpdeskMessage[];
          }
        } catch {
          // Fall back to local store
        }
      }

      const messages = getStore<HelpdeskMessage>(MESSAGES_KEY, []);
      return messages.filter((m) => m.ticket_id === ticketId);
    }, { force });
  },

  /**
   * Send a chat message in a ticket
   */
  async sendMessage(params: {
    ticket_id: string;
    sender_role: 'anggota' | 'pengurus';
    sender_name: string;
    message: string;
  }): Promise<{ success: boolean; message?: HelpdeskMessage; error?: string }> {
    if (!params.message.trim()) return { success: false, error: 'Pesan tidak boleh kosong.' };

    if (isConfigured && !isDemoSessionActive()) {
      try {
        const { data: msgData, error: msgErr } = await supabase
          .from('helpdesk_messages')
          .insert({
            ticket_id: params.ticket_id,
            sender_role: params.sender_role,
            sender_name: params.sender_name,
            message: params.message.trim(),
          })
          .select()
          .single();

        if (msgErr || !msgData) {
          return { success: false, error: msgErr?.message || 'Gagal mengirim pesan.' };
        }

        const ticketUpdate: Record<string, any> = {
          updated_at: new Date().toISOString(),
        };
        if (params.sender_role === 'pengurus') {
          ticketUpdate.unread_by_member = true;
        } else {
          ticketUpdate.unread_by_admin = true;
        }

        await supabase
          .from('helpdesk_tickets')
          .update(ticketUpdate)
          .eq('id', params.ticket_id);

        dataCache.invalidate(`helpdesk:messages:${params.ticket_id}`);
        dataCache.invalidate('helpdesk:tickets:');
        return { success: true, message: msgData as HelpdeskMessage };
      } catch (err: any) {
        return { success: false, error: err.message || 'Gagal mengirim pesan.' };
      }
    }

    const tickets = getStore<HelpdeskTicket>(TICKETS_KEY, []);
    const messages = getStore<HelpdeskMessage>(MESSAGES_KEY, []);

    const ticketIdx = tickets.findIndex((t) => t.id === params.ticket_id);
    if (ticketIdx === -1) return { success: false, error: 'Tiket pengaduan tidak ditemukan.' };

    const newMsg: HelpdeskMessage = {
      id: `msg-${Date.now()}`,
      ticket_id: params.ticket_id,
      sender_role: params.sender_role,
      sender_name: params.sender_name,
      message: params.message.trim(),
      tanggal_kirim: new Date().toISOString(),
    };

    messages.push(newMsg);

    tickets[ticketIdx].updated_at = new Date().toISOString();
    if (params.sender_role === 'pengurus') {
      if (tickets[ticketIdx].status === 'menunggu') {
        tickets[ticketIdx].status = 'ditangani';
      }
      tickets[ticketIdx].unread_by_member = true;
    } else {
      tickets[ticketIdx].unread_by_admin = true;
    }

    saveStore(TICKETS_KEY, tickets);
    saveStore(MESSAGES_KEY, messages);
    dataCache.invalidate(`helpdesk:messages:${params.ticket_id}`);
    dataCache.invalidate('helpdesk:tickets:');

    return { success: true, message: newMsg };
  },

  /**
   * Update ticket status (e.g. Selesai)
   */
  async updateTicketStatus(ticketId: string, status: TicketStatus): Promise<{ success: boolean }> {
    if (isConfigured && !isDemoSessionActive()) {
      try {
        const { error } = await supabase
          .from('helpdesk_tickets')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', ticketId);

        if (!error) {
          dataCache.invalidate('helpdesk:tickets:');
          return { success: true };
        }
        return { success: false };
      } catch {
        return { success: false };
      }
    }

    const tickets = getStore<HelpdeskTicket>(TICKETS_KEY, []);
    const idx = tickets.findIndex((t) => t.id === ticketId);
    if (idx !== -1) {
      tickets[idx].status = status;
      tickets[idx].updated_at = new Date().toISOString();
      saveStore(TICKETS_KEY, tickets);
      dataCache.invalidate('helpdesk:tickets:');
      return { success: true };
    }
    return { success: false };
  },
};
