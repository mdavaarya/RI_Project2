import { supabase, isConfigured } from './supabase';
import { AccountDeletionRequest, DomisiliTransferRequest } from '../types';
import { dataCache } from '../utils/dataCache';

const DELETION_KEY = 'simkopdes_account_deletions';
const DOMISILI_KEY = 'simkopdes_domisili_transfers';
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

export const accountActionService = {
  // --- Account Deletion Requests (PRD v2.0 FR-04) ---
  async requestAccountDeletion(params: {
    member_id: string;
    nama_anggota: string;
    nomor_anggota: string;
    alasan: string;
  }): Promise<{ success: boolean; data?: AccountDeletionRequest; error?: string }> {
    if (!params.alasan.trim()) {
      return { success: false, error: 'Alasan pengajuan penghapusan akun wajib diisi.' };
    }

    if (isConfigured && !isDemoSessionActive()) {
      try {
        const { data: existing } = await supabase
          .from('account_deletion_requests')
          .select('id')
          .eq('member_id', params.member_id)
          .eq('status', 'menunggu')
          .limit(1);

        if (existing && existing.length > 0) {
          return { success: false, error: 'Anda sudah memiliki permohonan penghapusan akun yang sedang ditinjau.' };
        }

        const { data, error } = await supabase
          .from('account_deletion_requests')
          .insert({
            member_id: params.member_id,
            nama_anggota: params.nama_anggota,
            nomor_anggota: params.nomor_anggota,
            alasan: params.alasan.trim(),
            status: 'menunggu',
          })
          .select()
          .single();

        if (error) return { success: false, error: error.message };
        dataCache.invalidate('actions:deletion:');
        return { success: true, data: data as AccountDeletionRequest };
      } catch (err: any) {
        return { success: false, error: err.message || 'Gagal mengirim permohonan.' };
      }
    }

    const items = getStore<AccountDeletionRequest>(DELETION_KEY, []);
    const existingActive = items.find(
      (item) => item.member_id === params.member_id && item.status === 'menunggu'
    );
    if (existingActive) {
      return { success: false, error: 'Anda sudah memiliki permohonan penghapusan akun yang sedang ditinjau.' };
    }

    const newReq: AccountDeletionRequest = {
      id: `del-${Date.now()}`,
      member_id: params.member_id,
      nama_anggota: params.nama_anggota,
      nomor_anggota: params.nomor_anggota,
      alasan: params.alasan.trim(),
      status: 'menunggu',
      tanggal_pengajuan: new Date().toISOString(),
    };

    items.unshift(newReq);
    saveStore(DELETION_KEY, items);
    dataCache.invalidate('actions:deletion:');
    return { success: true, data: newReq };
  },

  async getDeletionRequests(memberId?: string, force = false): Promise<AccountDeletionRequest[]> {
    const cacheKey = `actions:deletion:${memberId || 'all'}`;
    return dataCache.fetch(cacheKey, async () => {
      if (isConfigured && !isDemoSessionActive()) {
        try {
          let query = supabase
            .from('account_deletion_requests')
            .select('*')
            .order('tanggal_pengajuan', { ascending: false });

          if (memberId) {
            query = query.eq('member_id', memberId);
          }

          const { data, error } = await query;
          if (!error && data) {
            return data as AccountDeletionRequest[];
          }
        } catch {
          // Fall back to local store
        }
      }

      const items = getStore<AccountDeletionRequest>(DELETION_KEY, []);
      if (memberId) {
        return items.filter((item) => item.member_id === memberId);
      }
      return items;
    }, { force });
  },

  async updateDeletionStatus(
    requestId: string,
    status: 'menunggu' | 'disetujui' | 'ditolak',
    catatan?: string
  ): Promise<{ success: boolean; error?: string }> {
    if (isConfigured && !isDemoSessionActive()) {
      try {
        const updatePayload: Record<string, any> = { status };
        if (catatan) updatePayload.catatan_pengurus = catatan;

        const { error } = await supabase
          .from('account_deletion_requests')
          .update(updatePayload)
          .eq('id', requestId);

        if (error) return { success: false, error: error.message };
        dataCache.invalidate('actions:deletion:');
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message || 'Gagal memperbarui status.' };
      }
    }

    const items = getStore<AccountDeletionRequest>(DELETION_KEY, []);
    const idx = items.findIndex((i) => i.id === requestId);
    if (idx === -1) return { success: false, error: 'Permohonan tidak ditemukan.' };

    items[idx].status = status;
    if (catatan) items[idx].catatan_pengurus = catatan;
    saveStore(DELETION_KEY, items);
    dataCache.invalidate('actions:deletion:');
    return { success: true };
  },

  // --- Domisili Transfer Requests (PRD v2.0 FR-03) ---
  async requestDomisiliTransfer(params: {
    member_id: string;
    nama_anggota: string;
    nomor_anggota: string;
    desa_asal: string;
    desa_tujuan: string;
    alasan: string;
  }): Promise<{ success: boolean; data?: DomisiliTransferRequest; error?: string }> {
    if (!params.desa_tujuan) {
      return { success: false, error: 'Pilih desa domisili tujuan.' };
    }
    if (params.desa_asal === params.desa_tujuan) {
      return { success: false, error: 'Desa tujuan tidak boleh sama dengan domisili asal.' };
    }
    if (!params.alasan.trim()) {
      return { success: false, error: 'Alasan perpindahan domisili koperasi wajib diisi.' };
    }

    if (isConfigured && !isDemoSessionActive()) {
      try {
        const { data: existing } = await supabase
          .from('domisili_transfer_requests')
          .select('id')
          .eq('member_id', params.member_id)
          .eq('status', 'menunggu')
          .limit(1);

        if (existing && existing.length > 0) {
          return { success: false, error: 'Anda masih memiliki permohonan perpindahan domisili yang sedang menunggu verifikasi.' };
        }

        const { data, error } = await supabase
          .from('domisili_transfer_requests')
          .insert({
            member_id: params.member_id,
            nama_anggota: params.nama_anggota,
            nomor_anggota: params.nomor_anggota,
            desa_asal: params.desa_asal,
            desa_tujuan: params.desa_tujuan,
            alasan: params.alasan.trim(),
            status: 'menunggu',
          })
          .select()
          .single();

        if (error) return { success: false, error: error.message };
        dataCache.invalidate('actions:domisili:');
        return { success: true, data: data as DomisiliTransferRequest };
      } catch (err: any) {
        return { success: false, error: err.message || 'Gagal mengirim permohonan.' };
      }
    }

    const items = getStore<DomisiliTransferRequest>(DOMISILI_KEY, []);
    const existing = items.find(
      (item) => item.member_id === params.member_id && item.status === 'menunggu'
    );
    if (existing) {
      return { success: false, error: 'Anda masih memiliki permohonan perpindahan domisili yang sedang menunggu verifikasi.' };
    }

    const newReq: DomisiliTransferRequest = {
      id: `dom-${Date.now()}`,
      member_id: params.member_id,
      nama_anggota: params.nama_anggota,
      nomor_anggota: params.nomor_anggota,
      desa_asal: params.desa_asal,
      desa_tujuan: params.desa_tujuan,
      alasan: params.alasan.trim(),
      status: 'menunggu',
      tanggal_pengajuan: new Date().toISOString(),
    };

    items.unshift(newReq);
    saveStore(DOMISILI_KEY, items);
    dataCache.invalidate('actions:domisili:');
    return { success: true, data: newReq };
  },

  async getDomisiliTransferRequests(memberId?: string, force = false): Promise<DomisiliTransferRequest[]> {
    const cacheKey = `actions:domisili:${memberId || 'all'}`;
    return dataCache.fetch(cacheKey, async () => {
      if (isConfigured && !isDemoSessionActive()) {
        try {
          let query = supabase
            .from('domisili_transfer_requests')
            .select('*')
            .order('tanggal_pengajuan', { ascending: false });

          if (memberId) {
            query = query.eq('member_id', memberId);
          }

          const { data, error } = await query;
          if (!error && data) {
            return data as DomisiliTransferRequest[];
          }
        } catch {
          // Fall back to local store
        }
      }

      const items = getStore<DomisiliTransferRequest>(DOMISILI_KEY, []);
      if (memberId) {
        return items.filter((item) => item.member_id === memberId);
      }
      return items;
    }, { force });
  },

  async updateDomisiliStatus(
    requestId: string,
    status: 'menunggu' | 'disetujui' | 'ditolak',
    catatan?: string
  ): Promise<{ success: boolean; error?: string }> {
    if (isConfigured && !isDemoSessionActive()) {
      try {
        const updatePayload: Record<string, any> = { status };
        if (catatan) updatePayload.catatan_pengurus = catatan;

        const { error } = await supabase
          .from('domisili_transfer_requests')
          .update(updatePayload)
          .eq('id', requestId);

        if (error) return { success: false, error: error.message };
        dataCache.invalidate('actions:domisili:');
        dataCache.invalidate('members:all');
        dataCache.invalidate('member:profile:');
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message || 'Gagal memperbarui status.' };
      }
    }

    const items = getStore<DomisiliTransferRequest>(DOMISILI_KEY, []);
    const idx = items.findIndex((i) => i.id === requestId);
    if (idx === -1) return { success: false, error: 'Permohonan perpindahan tidak ditemukan.' };

    items[idx].status = status;
    if (catatan) items[idx].catatan_pengurus = catatan;
    saveStore(DOMISILI_KEY, items);
    dataCache.invalidate('actions:domisili:');
    dataCache.invalidate('members:all');
    dataCache.invalidate('member:profile:');
    return { success: true };
  },
};
