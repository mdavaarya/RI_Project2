import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { accountActionService } from '../services/accountActionService';
import { memberService } from '../services/memberService';
import { DomisiliTransferRequest, AccountDeletionRequest } from '../types';
import { dataCache } from '../utils/dataCache';
import { Alert } from '../components/ui/Alert';
import { LoadingState } from '../components/access/LoadingState';
import { formatIndonesianDate } from '../utils/formatters';
import { Pagination } from '../components/ui/Pagination';
import { ArrowRightLeft, Trash2, Search, X } from 'lucide-react';

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}

export function ManageRequestsPage() {
  const { profile } = useAuth();
  const cachedDom = dataCache.get<DomisiliTransferRequest[]>('actions:domisili:all');
  const cachedDel = dataCache.get<AccountDeletionRequest[]>('actions:deletion:all');
  const hasCache = cachedDom !== undefined && cachedDel !== undefined;

  const [activeTab, setActiveTab] = useState<'domisili' | 'deletion'>('domisili');
  const [statusFilter, setStatusFilter] = useState<'all' | 'menunggu' | 'disetujui' | 'ditolak'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [domisiliList, setDomisiliList] = useState<DomisiliTransferRequest[]>(cachedDom || []);
  const [deletionList, setDeletionList] = useState<AccountDeletionRequest[]>(cachedDel || []);
  const [loading, setLoading] = useState(!hasCache);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);
  const [detailModal, setDetailModal] = useState<{
    type: 'domisili' | 'deletion';
    item: DomisiliTransferRequest | AccountDeletionRequest;
  } | null>(null);

  if (profile && profile.role !== 'pengurus') {
    return <Navigate to="/dashboard" replace />;
  }

  const loadData = async (force = false) => {
    if (!dataCache.get('actions:domisili:all') || !dataCache.get('actions:deletion:all')) {
      setLoading(true);
    }
    try {
      const [domData, delData] = await Promise.all([
        accountActionService.getDomisiliTransferRequests(undefined, force),
        accountActionService.getDeletionRequests(undefined, force),
      ]);
      setDomisiliList(domData);
      setDeletionList(delData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDomisiliAction = async (req: DomisiliTransferRequest, status: 'disetujui' | 'ditolak') => {
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await accountActionService.updateDomisiliStatus(
        req.id,
        status,
        status === 'disetujui'
          ? 'Perpindahan domisili diverifikasi dan disetujui.'
          : 'Ditolak karena berkas belum lengkap.'
      );

      if (res.success) {
        if (status === 'disetujui') {
          const dataStr = localStorage.getItem('simkopdes_local_store');
          if (dataStr) {
            const store = JSON.parse(dataStr);
            const idx = store.members.findIndex((m: any) => m.id === req.member_id);
            if (idx !== -1) {
              store.members[idx].domisili_desa = req.desa_tujuan;
              localStorage.setItem('simkopdes_local_store', JSON.stringify(store));
            }
          }
        }
        setFeedback({
          type: 'success',
          message: `Permohonan perpindahan domisili ${req.nama_anggota} berhasil ${status}.`,
        });
        await loadData(true);
      } else {
        setFeedback({ type: 'danger', message: res.error || 'Gagal memproses permohonan.' });
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeletionAction = async (req: AccountDeletionRequest, status: 'disetujui' | 'ditolak') => {
    setActionLoading(true);
    setFeedback(null);
    try {
      const res = await accountActionService.updateDeletionStatus(
        req.id,
        status,
        status === 'disetujui'
          ? 'Penutupan akun disetujui. Keanggotaan dinonaktifkan.'
          : 'Penutupan akun ditolak.'
      );

      if (res.success) {
        if (status === 'disetujui') {
          await memberService.updateMemberStatus(req.member_id, 'nonaktif');
        }
        setFeedback({
          type: 'success',
          message: `Pengajuan penghapusan akun ${req.nama_anggota} berhasil ${status}.`,
        });
        await loadData(true);
      } else {
        setFeedback({ type: 'danger', message: res.error || 'Gagal memproses pengajuan.' });
      }
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, statusFilter, searchTerm]);

  if (loading) {
    return <LoadingState message="Memuat daftar permohonan layanan..." />;
  }

  const q = searchTerm.toLowerCase();
  const filteredDomisili = domisiliList.filter((item) => {
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchSearch =
      !q ||
      item.nama_anggota.toLowerCase().includes(q) ||
      item.nomor_anggota.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const filteredDeletion = deletionList.filter((item) => {
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchSearch =
      !q ||
      item.nama_anggota.toLowerCase().includes(q) ||
      item.nomor_anggota.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const paginatedDomisili = filteredDomisili.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const paginatedDeletion = filteredDeletion.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const renderStatusBadge = (status: 'menunggu' | 'disetujui' | 'ditolak') => {
    if (status === 'menunggu') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
          Menunggu
        </span>
      );
    }
    if (status === 'disetujui') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
          Disetujui
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#B91C1C]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
        Ditolak
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17212B]">Permohonan Layanan Anggota</h1>
        <p className="text-sm text-[#526170] mt-1">
          Verifikasi pengajuan pindah domisili dan penghapusan akun anggota.
        </p>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.message}</Alert>}

      {/* Underline Tabs */}
      <div className="flex gap-6 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setActiveTab('domisili')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'domisili'
              ? 'border-[#C8102E] text-[#C8102E]'
              : 'border-transparent text-[#526170] hover:text-[#17212B]'
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          Pindah Domisili
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'domisili'
                ? 'bg-[#FDF2F4] text-[#C8102E]'
                : 'bg-[#F1F5F9] text-[#526170]'
            }`}
          >
            {domisiliList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('deletion')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'deletion'
              ? 'border-[#C8102E] text-[#C8102E]'
              : 'border-transparent text-[#526170] hover:text-[#17212B]'
          }`}
        >
          <Trash2 className="w-4 h-4" />
          Penghapusan Akun
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'deletion'
                ? 'bg-[#FDF2F4] text-[#C8102E]'
                : 'bg-[#F1F5F9] text-[#526170]'
            }`}
          >
            {deletionList.length}
          </span>
        </button>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'menunggu', label: 'Menunggu' },
            { id: 'disetujui', label: 'Disetujui' },
            { id: 'ditolak', label: 'Ditolak' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id as any)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                statusFilter === pill.id
                  ? 'bg-[#C8102E] text-white'
                  : 'bg-white border border-[#E2E8F0] text-[#526170] hover:bg-[#F8FAFC]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama atau no. anggota..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-sm font-bold text-[#17212B]">Daftar Pengajuan</h2>
        </div>

        {activeTab === 'domisili' ? (
          filteredDomisili.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#718096]">
              Belum ada pengajuan perpindahan domisili.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-[#718096] uppercase tracking-wider bg-[#F8FAFC]">
                    <th className="py-3 px-6">Anggota</th>
                    <th className="py-3 px-4">Perpindahan Domisili</th>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {paginatedDomisili.map((req) => (
                    <tr key={req.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#FCE7EA] text-[#C8102E] text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(req.nama_anggota)}
                          </div>
                          <div>
                            <p className="font-semibold text-[#17212B]">{req.nama_anggota}</p>
                            <p className="text-xs font-mono text-[#718096]">{req.nomor_anggota}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-sm text-[#526170]">
                        <span>{req.desa_asal}</span>
                        <span className="mx-1.5 text-[#94A3B8]">→</span>
                        <strong className="text-[#17212B]">{req.desa_tujuan}</strong>
                      </td>
                      <td className="py-4 px-4 text-xs text-[#526170]">
                        {formatIndonesianDate(req.tanggal_pengajuan)}
                      </td>
                      <td className="py-4 px-4">{renderStatusBadge(req.status)}</td>
                      <td className="py-4 px-6 text-right">
                        {req.status === 'menunggu' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleDomisiliAction(req, 'disetujui')}
                              className="px-3 py-1 rounded-md text-xs font-semibold border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleDomisiliAction(req, 'ditolak')}
                              className="px-3 py-1 rounded-md text-xs font-semibold border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]"
                            >
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDetailModal({ type: 'domisili', item: req })}
                            className="px-3 py-1 rounded-md text-xs font-semibold border border-[#E2E8F0] text-[#526170] hover:bg-[#F1F5F9]"
                          >
                            Detail
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                currentPage={currentPage}
                totalItems={filteredDomisili.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
              />
            </div>
          )
        ) : filteredDeletion.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#718096]">
            Belum ada pengajuan penghapusan akun.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-[#718096] uppercase tracking-wider bg-[#F8FAFC]">
                  <th className="py-3 px-6">Anggota</th>
                  <th className="py-3 px-4">Alasan Penghapusan</th>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {paginatedDeletion.map((req) => (
                  <tr key={req.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#FCE7EA] text-[#C8102E] text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(req.nama_anggota)}
                        </div>
                        <div>
                          <p className="font-semibold text-[#17212B]">{req.nama_anggota}</p>
                          <p className="text-xs font-mono text-[#718096]">{req.nomor_anggota}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-sm text-[#526170] max-w-xs truncate">
                      {req.alasan}
                    </td>
                    <td className="py-4 px-4 text-xs text-[#526170]">
                      {formatIndonesianDate(req.tanggal_pengajuan)}
                    </td>
                    <td className="py-4 px-4">{renderStatusBadge(req.status)}</td>
                    <td className="py-4 px-6 text-right">
                      {req.status === 'menunggu' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleDeletionAction(req, 'disetujui')}
                            className="px-3 py-1 rounded-md text-xs font-semibold border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]"
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleDeletionAction(req, 'ditolak')}
                            className="px-3 py-1 rounded-md text-xs font-semibold border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]"
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDetailModal({ type: 'deletion', item: req })}
                          className="px-3 py-1 rounded-md text-xs font-semibold border border-[#E2E8F0] text-[#526170] hover:bg-[#F1F5F9]"
                        >
                          Detail
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              currentPage={currentPage}
              totalItems={filteredDeletion.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {detailModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#17212B]">Detail Permohonan</h3>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="p-1 text-[#718096] hover:text-[#17212B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-[#718096]">Nama Anggota</p>
                <p className="font-semibold text-[#17212B]">
                  {detailModal.item.nama_anggota} ({detailModal.item.nomor_anggota})
                </p>
              </div>
              <div>
                <p className="text-xs text-[#718096]">Alasan</p>
                <p className="text-[#17212B]">{detailModal.item.alasan}</p>
              </div>
              {detailModal.item.catatan_pengurus && (
                <div>
                  <p className="text-xs text-[#718096]">Catatan Pengurus</p>
                  <p className="text-[#17212B]">{detailModal.item.catatan_pengurus}</p>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#17212B] hover:bg-[#F8FAFC]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
