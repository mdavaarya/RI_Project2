import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { helpdeskService } from '../services/helpdeskService';
import { HelpdeskTicket, HelpdeskMessage, TicketCategory } from '../types';
import { dataCache } from '../utils/dataCache';
import { formatIndonesianDate } from '../utils/formatters';
import {
  MessageSquare,
  Send,
  Plus,
  Bot,
  ArrowLeft,
  X,
} from 'lucide-react';

export function HelpdeskPage() {
  const { profile, member } = useAuth();
  const cachedTickets = member?.id ? dataCache.get<HelpdeskTicket[]>(`helpdesk:tickets:${member.id}`) : undefined;
  const [tickets, setTickets] = useState<HelpdeskTicket[]>(cachedTickets || []);
  const [selectedTicket, setSelectedTicket] = useState<HelpdeskTicket | null>(
    cachedTickets && cachedTickets.length > 0 ? cachedTickets[0] : null
  );
  const [messages, setMessages] = useState<HelpdeskMessage[]>(
    cachedTickets && cachedTickets.length > 0
      ? dataCache.get<HelpdeskMessage[]>(`helpdesk:messages:${cachedTickets[0].id}`) || []
      : []
  );
  const [inputMsg, setInputMsg] = useState('');
  const [isSending, setIsSending] = useState(false);

  // New ticket dialog
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState<TicketCategory>('Layanan');
  const [initialMsg, setInitialMsg] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadTickets = async (force = false) => {
    if (member?.id) {
      const data = await helpdeskService.getTickets(member.id, force);
      setTickets(data);
      if (data.length > 0 && !selectedTicket) {
        setSelectedTicket(data[0]);
      }
    }
  };

  const loadMessages = async (ticketId: string, force = false) => {
    const msgs = await helpdeskService.getMessages(ticketId, force);
    setMessages(msgs);
  };

  useEffect(() => {
    loadTickets();
  }, [member?.id]);

  useEffect(() => {
    if (selectedTicket) {
      loadMessages(selectedTicket.id);
    }
  }, [selectedTicket?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim() || !selectedTicket) return;

    setIsSending(true);
    try {
      const res = await helpdeskService.sendMessage({
        ticket_id: selectedTicket.id,
        sender_role: 'anggota',
        sender_name: profile?.nama || 'Anggota',
        message: inputMsg.trim(),
      });

      if (res.success) {
        setInputMsg('');
        await loadMessages(selectedTicket.id, true);
        await loadTickets(true);
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;

    setIsCreating(true);
    try {
      const res = await helpdeskService.createTicket({
        member_id: member.id,
        nama_pengadu: profile?.nama || 'Anggota',
        nomor_anggota: member.nomor_anggota,
        judul,
        kategori,
        initialMessage: initialMsg,
      });

      if (res.success && res.ticket) {
        setShowNewTicketModal(false);
        setJudul('');
        setInitialMsg('');
        await loadTickets(true);
        setSelectedTicket(res.ticket);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const renderStatusPill = (status: HelpdeskTicket['status']) => {
    if (status === 'menunggu') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
          Menunggu
        </span>
      );
    }
    if (status === 'ditangani') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E0F2FE] text-[#0369A1]">
          Ditangani
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
        Selesai
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8102E] hover:underline mb-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Beranda
          </Link>
          <h1 className="text-2xl font-bold text-[#1F2937]">Layanan Bantuan & Chat Pengurus</h1>
          <p className="text-sm text-[#6B7280] mt-0.5">
            Sampaikan kendala akun, simpanan, atau domisili langsung di dalam portal.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="https://wa.me/6281234567890?text=Halo%20Pengurus%20SIMKOPDES,%20saya%20butuh%20bantuan"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#1F2937] hover:bg-gray-50"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#6B7280]" />
            Kontak WhatsApp
          </a>

          <button
            type="button"
            onClick={() => setShowNewTicketModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#8F0E21] shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Buat Pengaduan Baru
          </button>
        </div>
      </div>

      {/* Split Chat Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[580px]">
        {/* Left: Daftar Pengaduan */}
        <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB]">
            <h2 className="text-sm font-bold text-[#1F2937]">
              Daftar Pengaduan ({tickets.length} tiket)
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7EB]">
            {tickets.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#6B7280]">
                Belum ada pengaduan. Klik &quot;Buat Pengaduan Baru&quot; untuk memulai chat dengan pengurus.
              </div>
            ) : (
              tickets.map((tkt) => {
                const isSelected = selectedTicket?.id === tkt.id;
                return (
                  <button
                    key={tkt.id}
                    type="button"
                    onClick={() => setSelectedTicket(tkt)}
                    className={`w-full text-left p-4 transition-colors border-l-4 ${
                      isSelected
                        ? 'bg-[#FDEAEC] border-l-[#C8102E]'
                        : 'bg-white border-l-transparent hover:bg-gray-50'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#1F2937] mb-2">
                      {tkt.id.toUpperCase()} • {tkt.judul}
                    </p>
                    <div className="flex items-center justify-between text-[11px]">
                      {renderStatusPill(tkt.status)}
                      <span className="text-[#6B7280]">{formatIndonesianDate(tkt.updated_at)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Chat Panel */}
        <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl shadow-xs overflow-hidden flex flex-col">
          {selectedTicket ? (
            <>
              <div className="px-6 py-4 border-b border-[#E5E7EB]">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-base font-bold text-[#1F2937]">{selectedTicket.judul}</h3>
                  {renderStatusPill(selectedTicket.status)}
                </div>
                <p className="text-xs text-[#6B7280] mt-0.5">Pengurus: Koperasi KDKMP</p>
              </div>

              <div className="flex-1 p-6 overflow-y-auto space-y-4 max-h-[420px]">
                {messages.map((msg) => {
                  const isMe = msg.sender_role === 'anggota';
                  const isBot = msg.sender_role === 'system_bot';

                  if (isMe) {
                    return (
                      <div key={msg.id} className="flex flex-col items-end">
                        <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-[#C8102E] text-white px-4 py-3 text-sm leading-relaxed">
                          {msg.message}
                        </div>
                        <span className="text-[11px] text-[#6B7280] mt-1">
                          {formatIndonesianDate(msg.tanggal_kirim)}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex flex-col items-start">
                      <div className="flex items-start gap-2.5 max-w-[82%]">
                        {isBot && (
                          <div className="w-7 h-7 rounded-full bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center shrink-0 mt-0.5">
                            <Bot className="w-4 h-4" />
                          </div>
                        )}
                        <div className="rounded-2xl rounded-tl-sm bg-gray-100 text-[#1F2937] px-4 py-3 text-sm leading-relaxed">
                          {msg.message}
                        </div>
                      </div>
                      <span className="text-[11px] text-[#6B7280] mt-1">
                        {msg.sender_name} • {formatIndonesianDate(msg.tanggal_kirim)}
                      </span>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 border-t border-[#E5E7EB] bg-white">
                <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={inputMsg}
                    onChange={(e) => setInputMsg(e.target.value)}
                    placeholder="Tulis pesan balasan untuk pengurus..."
                    className="flex-1 h-10 px-4 text-sm bg-gray-50 border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                  <button
                    type="submit"
                    disabled={!inputMsg.trim() || isSending}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#8F0E21] disabled:opacity-50"
                  >
                    Kirim
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-[#6B7280]">
              <MessageSquare className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-sm font-semibold text-[#1F2937]">Belum Ada Pengaduan Dipilih</p>
              <p className="text-xs mt-1">
                Pilih tiket di sebelah kiri atau buat pengaduan baru untuk chat dengan pengurus.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* New Ticket Modal */}
      {showNewTicketModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#1F2937]">Buat Pengaduan Baru</h3>
              <button
                type="button"
                onClick={() => setShowNewTicketModal(false)}
                className="text-[#6B7280] hover:text-[#1F2937]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">Kategori</label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value as TicketCategory)}
                  className="w-full h-10 px-3 border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                >
                  <option value="Layanan">Layanan</option>
                  <option value="Simpanan">Simpanan</option>
                  <option value="Akun">Akun</option>
                  <option value="Domisili">Domisili</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">Judul Pengaduan *</label>
                <input
                  type="text"
                  required
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Kendala Verifikasi Simpanan"
                  className="w-full h-10 px-3 border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">Pesan Pengaduan *</label>
                <textarea
                  rows={3}
                  required
                  value={initialMsg}
                  onChange={(e) => setInitialMsg(e.target.value)}
                  placeholder="Jelaskan kendala Anda secara singkat..."
                  className="w-full p-2.5 border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewTicketModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#8F0E21]"
                >
                  {isCreating ? 'Mengirim...' : 'Kirim Pengaduan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
