import React, { useEffect, useState, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { helpdeskService } from '../services/helpdeskService';
import { HelpdeskTicket, HelpdeskMessage, TicketStatus } from '../types';
import { dataCache } from '../utils/dataCache';
import { LoadingState } from '../components/access/LoadingState';
import { MessageSquare, Send, Search, Bot } from 'lucide-react';

function getInitials(name?: string) {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}

function formatTimeWIB(iso: string) {
  try {
    return (
      new Date(iso).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'
    );
  } catch {
    return '';
  }
}

function formatRelative(iso: string) {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${Math.max(mins, 1)} menit lalu`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} jam lalu`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Kemarin';
    return `${days} hari lalu`;
  } catch {
    return '';
  }
}

export function ManagerHelpdeskPage() {
  const { profile } = useAuth();
  const cachedTickets = dataCache.get<HelpdeskTicket[]>('helpdesk:tickets:all');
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
  const [searchTerm, setSearchTerm] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [loading, setLoading] = useState(!cachedTickets);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  if (profile && profile.role !== 'pengurus') {
    return <Navigate to="/dashboard" replace />;
  }

  const loadTickets = async (force = false) => {
    if (!dataCache.get('helpdesk:tickets:all')) {
      setLoading(true);
    }
    try {
      const all = await helpdeskService.getTickets(undefined, force);
      setTickets(all);
      if (all.length > 0 && !selectedTicket) {
        setSelectedTicket(all[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (ticketId: string, force = false) => {
    const msgs = await helpdeskService.getMessages(ticketId, force);
    setMessages(msgs);
  };

  useEffect(() => {
    loadTickets();
  }, []);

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
        sender_role: 'pengurus',
        sender_name: profile?.nama || 'Pengurus Koperasi',
        message: inputMsg.trim(),
      });

      if (res.success) {
        setInputMsg('');
        await loadMessages(selectedTicket.id, true);
        const updatedList = await helpdeskService.getTickets(undefined, true);
        setTickets(updatedList);
        const curr = updatedList.find((t) => t.id === selectedTicket.id);
        if (curr) setSelectedTicket(curr);
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleUpdateStatus = async (status: TicketStatus) => {
    if (!selectedTicket) return;
    await helpdeskService.updateTicketStatus(selectedTicket.id, status);
    setSelectedTicket({ ...selectedTicket, status });
    const updatedList = await helpdeskService.getTickets(undefined, true);
    setTickets(updatedList);
  };

  if (loading) {
    return <LoadingState message="Memuat layanan Helpdesk & Pengaduan..." />;
  }

  const countAll = tickets.length;
  const countMenunggu = tickets.filter((t) => t.status === 'menunggu').length;
  const countDitangani = tickets.filter((t) => t.status === 'ditangani').length;
  const countSelesai = tickets.filter((t) => t.status === 'selesai').length;

  const filteredTickets = tickets.filter((t) => {
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      (t.nama_pengadu || '').toLowerCase().includes(q) ||
      (t.id || '').toLowerCase().includes(q) ||
      (t.judul || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const renderStatusPill = (status: TicketStatus) => {
    if (status === 'menunggu') {
      return (
        <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#B45309]">
          Menunggu
        </span>
      );
    }
    if (status === 'ditangani') {
      return (
        <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E0F2FE] text-[#0369A1]">
          Ditangani
        </span>
      );
    }
    return (
      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D]">
        Selesai
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#17212B] flex items-center gap-2.5">
            <MessageSquare className="w-6 h-6 text-[#C8102E]" />
            Helpdesk & Pengaduan Masuk
          </h1>
          <p className="text-sm text-[#526170] mt-0.5">
            Kelola dan tanggapi kendala anggota secara langsung.
          </p>
        </div>

        {/* Status Filter Pills */}
        <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1 rounded-full border border-[#E2E8F0] shadow-xs">
          {[
            { id: 'all', label: `Semua (${countAll})` },
            { id: 'menunggu', label: `Menunggu (${countMenunggu})` },
            { id: 'ditangani', label: `Ditangani (${countDitangani})` },
            { id: 'selesai', label: `Selesai (${countSelesai})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#C8102E] text-white'
                  : 'text-[#526170] hover:bg-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Chat Container */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
        {/* Left: Tiket Masuk List */}
        <div className="lg:col-span-4 border-r border-[#E2E8F0] flex flex-col">
          <div className="p-4 border-b border-[#E2E8F0] space-y-3">
            <h2 className="text-sm font-bold text-[#17212B]">
              Tiket Masuk ({filteredTickets.length})
            </h2>
            <div className="relative">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama anggota atau nomor tiket..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
            {filteredTickets.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#718096]">
                Belum ada tiket pengaduan masuk.
              </div>
            ) : (
              filteredTickets.map((tkt) => {
                const isSelected = selectedTicket?.id === tkt.id;
                return (
                  <button
                    key={tkt.id}
                    type="button"
                    onClick={() => setSelectedTicket(tkt)}
                    className={`w-full text-left p-4 transition-colors border-l-4 ${
                      isSelected
                        ? 'bg-[#FDF2F4] border-l-[#C8102E]'
                        : 'bg-white border-l-transparent hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span
                        className={`font-mono font-bold ${
                          isSelected ? 'text-[#C8102E]' : 'text-[#526170]'
                        }`}
                      >
                        #{tkt.id.toUpperCase()}
                      </span>
                      <span className="text-[#94A3B8]">{formatRelative(tkt.updated_at)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-bold text-[#17212B] truncate">
                        {tkt.nama_pengadu}
                      </span>
                      {renderStatusPill(tkt.status)}
                    </div>
                    <p className="text-xs text-[#526170] truncate">{tkt.judul}</p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Chat Conversation */}
        <div className="lg:col-span-8 flex flex-col bg-[#F8FAFC]/40">
          {selectedTicket ? (
            <>
              {/* Chat Header */}
              <div className="px-6 py-4 bg-white border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#FCE7EA] text-[#C8102E] font-bold text-sm flex items-center justify-center shrink-0">
                    {getInitials(selectedTicket.nama_pengadu)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#17212B]">
                        {selectedTicket.nama_pengadu}
                      </h3>
                      <span className="text-xs text-[#718096] font-mono">
                        • {selectedTicket.nomor_anggota}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs font-mono text-[#718096]">
                        #{selectedTicket.id.toUpperCase()}
                      </span>
                      {renderStatusPill(selectedTicket.status)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {selectedTicket.status === 'menunggu' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus('ditangani')}
                      className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#17212B] hover:bg-[#F8FAFC]"
                    >
                      Tandai Ditangani
                    </button>
                  )}
                  {selectedTicket.status !== 'selesai' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus('selesai')}
                      className="px-3.5 py-1.5 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A50D26]"
                    >
                      Selesaikan Tiket
                    </button>
                  )}
                </div>
              </div>

              {/* Messages Thread */}
              <div className="flex-1 p-6 overflow-y-auto space-y-5 max-h-[430px]">
                <div className="flex justify-center">
                  <span className="px-3 py-1 rounded-full bg-[#F1F5F9] text-[11px] font-medium text-[#718096]">
                    Hari ini
                  </span>
                </div>

                {messages.map((msg) => {
                  const isPengurus = msg.sender_role === 'pengurus';
                  const isBot = msg.sender_role === 'system_bot';

                  if (isPengurus) {
                    return (
                      <div key={msg.id} className="flex flex-col items-end">
                        <div className="max-w-[78%] rounded-2xl rounded-tr-sm bg-[#C8102E] text-white px-4 py-3 text-sm leading-relaxed shadow-xs">
                          {msg.message}
                        </div>
                        <span className="text-[11px] text-[#94A3B8] mt-1">
                          {msg.sender_name} • {formatTimeWIB(msg.tanggal_kirim)}
                        </span>
                      </div>
                    );
                  }

                  if (isBot) {
                    return (
                      <div key={msg.id} className="flex items-start gap-2.5 max-w-[82%]">
                        <div className="w-8 h-8 rounded-full bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center shrink-0">
                          <Bot className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="rounded-2xl rounded-tl-sm bg-white border border-[#E2E8F0] px-4 py-3 text-sm text-[#17212B] leading-relaxed">
                            {msg.message}
                          </div>
                          <span className="text-[11px] text-[#94A3B8] mt-1 block">
                            {formatTimeWIB(msg.tanggal_kirim)}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex items-start gap-2.5 max-w-[82%]">
                      <div className="w-8 h-8 rounded-full bg-[#F1F5F9] text-[#526170] text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(msg.sender_name)}
                      </div>
                      <div>
                        <div className="rounded-2xl rounded-tl-sm bg-[#F1F5F9] px-4 py-3 text-sm text-[#17212B] leading-relaxed">
                          {msg.message}
                        </div>
                        <span className="text-[11px] text-[#94A3B8] mt-1 block">
                          {formatTimeWIB(msg.tanggal_kirim)}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <div className="p-4 bg-white border-t border-[#E2E8F0]">
                <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={inputMsg}
                    onChange={(e) => setInputMsg(e.target.value)}
                    placeholder="Tulis balasan resmi..."
                    className="flex-1 h-10 px-4 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                  <button
                    type="submit"
                    disabled={!inputMsg.trim() || isSending}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A50D26] disabled:opacity-50 transition-colors"
                  >
                    Kirim
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-[#718096]">
              <MessageSquare className="w-12 h-12 text-[#CBD5E1] mb-3" />
              <p className="text-sm font-medium text-[#17212B]">Belum Ada Percakapan Dipilih</p>
              <p className="text-xs mt-1">
                Pilih tiket pengaduan di sebelah kiri untuk mulai membalas anggota.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
