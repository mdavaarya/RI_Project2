import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { memberService } from '../services/memberService';
import { Member, MemberStatus, DAFTAR_DESA } from '../types';
import { dataCache } from '../utils/dataCache';
import { Alert } from '../components/ui/Alert';
import { LoadingState } from '../components/access/LoadingState';
import { formatIndonesianDate } from '../utils/formatters';
import { Pagination } from '../components/ui/Pagination';
import { Search, Plus, X } from 'lucide-react';

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}

export function ManageMembersPage() {
  const { profile } = useAuth();
  const cachedMembers = dataCache.get<Member[]>('members:all');
  const [members, setMembers] = useState<Member[]>(cachedMembers || []);
  const [loading, setLoading] = useState(!cachedMembers);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [actionLoading, setActionLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);

  // Add Member Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newNama, setNewNama] = useState('');
  const [newNik, setNewNik] = useState('');
  const [newNoHp, setNewNoHp] = useState('');
  const [newAlamat, setNewAlamat] = useState('');
  const [newDesa, setNewDesa] = useState<string>(DAFTAR_DESA[0]);
  const [newPekerjaan, setNewPekerjaan] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  if (profile && profile.role !== 'pengurus') {
    return <Navigate to="/dashboard" replace />;
  }

  const loadMembers = async (force = false) => {
    if (!dataCache.get('members:all')) {
      setLoading(true);
    }
    try {
      const data = await memberService.getAllMembers(force);
      setMembers(data);
    } catch (err) {
      console.error('Error loading members:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const handleUpdateStatus = async (memberId: string, newStatus: MemberStatus) => {
    setActionLoading(true);
    setActionFeedback(null);
    try {
      const res = await memberService.updateMemberStatus(memberId, newStatus);
      if (res.success) {
        setActionFeedback({
          type: 'success',
          message: `Status anggota berhasil diubah menjadi ${newStatus === 'aktif' ? 'Aktif' : newStatus === 'nonaktif' ? 'Nonaktif' : 'Menunggu'}.`,
        });
        await loadMembers(true);
      } else {
        setActionFeedback({
          type: 'danger',
          message: res.error || 'Gagal mengubah status anggota.',
        });
      }
    } catch {
      setActionFeedback({
        type: 'danger',
        message: 'Terjadi kendala jaringan saat memperbarui status.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    setActionFeedback(null);
    try {
      const res = await memberService.createMemberByAdmin({
        nama: newNama,
        nik: newNik,
        no_hp: newNoHp,
        alamat: newAlamat,
        domisili_desa: newDesa,
        pekerjaan: newPekerjaan,
        status: 'aktif',
      });
      if (res.success) {
        setShowAddModal(false);
        setNewNama('');
        setNewNik('');
        setNewNoHp('');
        setNewAlamat('');
        setNewPekerjaan('');
        setActionFeedback({ type: 'success', message: 'Anggota baru berhasil ditambahkan.' });
        await loadMembers(true);
      } else {
        setActionFeedback({ type: 'danger', message: res.error || 'Gagal menambah anggota.' });
      }
    } finally {
      setIsCreating(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  if (loading) {
    return <LoadingState message="Memuat daftar anggota koperasi..." />;
  }

  const countAll = members.length;
  const countPending = members.filter((m) => m.status === 'pending').length;
  const countAktif = members.filter((m) => m.status === 'aktif').length;
  const countNonaktif = members.filter((m) => m.status === 'nonaktif').length;

  const filteredMembers = members.filter((m) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      (m.profile?.nama?.toLowerCase() || '').includes(q) ||
      m.nomor_anggota.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const paginatedMembers = filteredMembers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#17212B]">Kelola Anggota Koperasi</h1>
        <p className="text-sm text-[#526170] mt-1">
          Verifikasi pendaftaran dan status keanggotaan aktif.
        </p>
      </div>

      {actionFeedback && <Alert variant={actionFeedback.type}>{actionFeedback.message}</Alert>}

      {/* Toolbar Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari berdasarkan nama atau nomor anggota..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1 rounded-lg border border-[#E2E8F0]">
            {[
              { id: 'all', label: `Semua (${countAll})` },
              { id: 'pending', label: `Pending (${countPending})` },
              { id: 'aktif', label: `Aktif (${countAktif})` },
              { id: 'nonaktif', label: `Nonaktif (${countNonaktif})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-[#C8102E] text-white'
                    : 'text-[#526170] hover:bg-[#F1F5F9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A50D26] shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tambah Anggota
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        {filteredMembers.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#718096]">
            Belum ada data anggota yang sesuai. Data anggota akan tampil di sini setelah pendaftaran atau seed diisi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-[#718096] uppercase tracking-wider bg-[#F8FAFC]">
                  <th className="py-3.5 px-6">Nama</th>
                  <th className="py-3.5 px-4">No. Anggota</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Tanggal Daftar</th>
                  <th className="py-3.5 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {paginatedMembers.map((mem) => {
                  const nama = mem.profile?.nama || 'Anggota';
                  return (
                    <tr key={mem.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-4 px-6">
                        <Link
                          to={`/pengurus/anggota/${mem.id}`}
                          className="flex items-center gap-3 group"
                        >
                          <div className="w-9 h-9 rounded-full bg-[#FCE7EA] text-[#C8102E] text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(nama)}
                          </div>
                          <span className="font-semibold text-[#17212B] group-hover:text-[#C8102E] transition-colors">
                            {nama}
                          </span>
                        </Link>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[#526170]">
                        {mem.nomor_anggota}
                      </td>
                      <td className="py-4 px-4">
                        {mem.status === 'pending' && (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309]">
                            Menunggu
                          </span>
                        )}
                        {mem.status === 'aktif' && (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]">
                            Aktif
                          </span>
                        )}
                        {mem.status === 'nonaktif' && (
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#B91C1C]">
                            Nonaktif
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-xs text-[#526170]">
                        {formatIndonesianDate(mem.tanggal_daftar)}
                      </td>
                      <td className="py-4 px-6 text-right">
                        {mem.status === 'pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleUpdateStatus(mem.id, 'aktif')}
                              className="px-3 py-1 rounded-md bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A50D26]"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleUpdateStatus(mem.id, 'nonaktif')}
                              className="px-3 py-1 rounded-md border border-[#E2E8F0] text-xs font-semibold text-[#526170] hover:bg-[#F1F5F9]"
                            >
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <Link
                            to={`/pengurus/anggota/${mem.id}`}
                            className="inline-flex px-3.5 py-1 rounded-md border border-[#E2E8F0] text-xs font-semibold text-[#526170] hover:bg-[#F1F5F9]"
                          >
                            Detail
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination
              currentPage={currentPage}
              totalItems={filteredMembers.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#17212B]">Tambah Anggota Baru</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-[#718096] hover:text-[#17212B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateMember} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[#526170] mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                  className="w-full h-9 px-3 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#526170] mb-1">NIK (16 Digit) *</label>
                  <input
                    type="text"
                    required
                    maxLength={16}
                    value={newNik}
                    onChange={(e) => setNewNik(e.target.value.replace(/\D/g, ''))}
                    className="w-full h-9 px-3 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#526170] mb-1">Nomor HP *</label>
                  <input
                    type="text"
                    required
                    value={newNoHp}
                    onChange={(e) => setNewNoHp(e.target.value)}
                    className="w-full h-9 px-3 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#526170] mb-1">Desa Domisili</label>
                  <select
                    value={newDesa}
                    onChange={(e) => setNewDesa(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  >
                    {DAFTAR_DESA.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#526170] mb-1">Pekerjaan</label>
                  <input
                    type="text"
                    value={newPekerjaan}
                    onChange={(e) => setNewPekerjaan(e.target.value)}
                    placeholder="Petani / Wiraswasta"
                    className="w-full h-9 px-3 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#526170] mb-1">Alamat Lengkap *</label>
                <textarea
                  rows={2}
                  required
                  value={newAlamat}
                  onChange={(e) => setNewAlamat(e.target.value)}
                  className="w-full p-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#526170]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A50D26] disabled:opacity-50"
                >
                  {isCreating ? 'Menyimpan...' : 'Simpan Anggota'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
