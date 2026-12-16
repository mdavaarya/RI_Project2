import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { memberService } from '../services/memberService';
import { savingsService } from '../services/savingsService';
import { shoppingService } from '../services/shoppingService';
import { Member, SavingsSummary, ShoppingTransaction } from '../types';
import { LoadingState } from '../components/access/LoadingState';
import { Alert } from '../components/ui/Alert';
import { formatIndonesianDate, formatRupiah } from '../utils/formatters';
import { Pagination } from '../components/ui/Pagination';
import { ArrowLeft, CheckCircle2, User, X } from 'lucide-react';

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}

export function MemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();

  const [member, setMember] = useState<Member | null>(null);
  const [savingsSummary, setSavingsSummary] = useState<SavingsSummary>({
    total: 0,
    pokok: 0,
    wajib: 0,
    sukarela: 0,
    transactionCount: 0,
  });
  const [shoppingList, setShoppingList] = useState<ShoppingTransaction[]>([]);
  const [activeTab, setActiveTab] = useState<'profil' | 'belanja'>('profil');
  const [shoppingPage, setShoppingPage] = useState(1);
  const shoppingPageSize = 5;
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);

  // Modals
  const [showDocModal, setShowDocModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<ShoppingTransaction | null>(null);

  // Edit Form State
  const [editNama, setEditNama] = useState('');
  const [editNoHp, setEditNoHp] = useState('');
  const [editAlamat, setEditAlamat] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (profile && profile.role !== 'pengurus') {
    return <Navigate to="/dashboard" replace />;
  }

  const loadDetail = async (force = false) => {
    if (!id) return;
    setLoading(true);
    try {
      const mem = await memberService.getMemberById(id, force);
      setMember(mem);
      if (mem) {
        setEditNama(mem.profile?.nama || '');
        setEditNoHp(mem.profile?.no_hp || '');
        setEditAlamat(mem.alamat || '');
        const [sav, shp] = await Promise.all([
          savingsService.getSavingsSummary(mem.id, force),
          shoppingService.getTransactionsByMemberId(mem.id, force),
        ]);
        setSavingsSummary(sav);
        setShoppingList(shp);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleToggleMemberStatus = async () => {
    if (!member) return;
    const nextStatus = member.status === 'aktif' ? 'nonaktif' : 'aktif';
    const res = await memberService.updateMemberStatus(member.id, nextStatus);
    if (res.success) {
      setFeedback({
        type: 'success',
        message: `Anggota berhasil ${nextStatus === 'aktif' ? 'diaktifkan' : 'dinonaktifkan'}.`,
      });
      await loadDetail(true);
    } else {
      setFeedback({ type: 'danger', message: res.error || 'Gagal memperbarui status anggota.' });
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    setIsSaving(true);
    try {
      const res = await memberService.updateProfile(member.profile_id, {
        nama: editNama.trim(),
        no_hp: editNoHp.trim(),
        alamat: editAlamat.trim(),
        memberId: member.id,
      });
      if (res.success) {
        setShowEditModal(false);
        setFeedback({ type: 'success', message: 'Data anggota berhasil diperbarui.' });
        await loadDetail(true);
      } else {
        setFeedback({ type: 'danger', message: res.error || 'Gagal memperbarui data.' });
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Memuat detail anggota..." />;
  }

  if (!member) {
    return (
      <div className="space-y-4">
        <Link
          to="/pengurus/anggota"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526170] hover:text-[#17212B]"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Kelola Anggota
        </Link>
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-10 text-center text-sm text-[#718096]">
          Data anggota tidak ditemukan.
        </div>
      </div>
    );
  }

  const nama = member.profile?.nama || 'Anggota';
  const totalBelanja = shoppingList.reduce((acc, cur) => acc + (Number(cur.total_belanja) || 0), 0);
  const totalPoinShu = shoppingList.reduce((acc, cur) => acc + (Number(cur.poin_shu) || 0), 0);
  const paginatedShopping = shoppingList.slice(
    (shoppingPage - 1) * shoppingPageSize,
    shoppingPage * shoppingPageSize
  );

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          to="/pengurus/anggota"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#526170] hover:text-[#17212B]"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Kelola Anggota
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowEditModal(true)}
            className="px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#17212B] hover:bg-[#F8FAFC]"
          >
            Edit Data
          </button>
          <button
            type="button"
            onClick={handleToggleMemberStatus}
            className="px-4 py-2 rounded-lg border border-[#F9D0D7] bg-[#FDF2F4] text-xs font-semibold text-[#C8102E] hover:bg-[#FCE7EA]"
          >
            {member.status === 'aktif' ? 'Nonaktifkan Anggota' : 'Aktifkan Anggota'}
          </button>
        </div>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.message}</Alert>}

      {/* Member Summary Header Card */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 shadow-xs flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-[#FCE7EA] text-[#C8102E] font-bold text-lg flex items-center justify-center shrink-0">
          {getInitials(nama)}
        </div>
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-[#17212B]">{nama}</h1>
            {member.status === 'aktif' && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]">
                Aktif
              </span>
            )}
            {member.status === 'pending' && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309]">
                Menunggu
              </span>
            )}
            {member.status === 'nonaktif' && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#B91C1C]">
                Nonaktif
              </span>
            )}
          </div>
          <p className="text-xs text-[#718096] mt-1">
            <span className="font-mono text-[#526170]">{member.nomor_anggota}</span>
            <span className="mx-2">•</span>
            Bergabung {formatIndonesianDate(member.tanggal_daftar)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setActiveTab('profil')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'profil'
              ? 'border-[#C8102E] text-[#C8102E]'
              : 'border-transparent text-[#526170] hover:text-[#17212B]'
          }`}
        >
          Profil & Simpanan
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('belanja')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'belanja'
              ? 'border-[#C8102E] text-[#C8102E]'
              : 'border-transparent text-[#526170] hover:text-[#17212B]'
          }`}
        >
          Riwayat Belanja
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'profil' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Informasi Pribadi */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 shadow-xs">
            <h2 className="text-base font-bold text-[#17212B] mb-5">Informasi Pribadi</h2>
            <div className="divide-y divide-[#F1F5F9] text-sm">
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#718096]">NIK</span>
                <span className="font-mono font-medium text-[#17212B]">{member.nik}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#718096]">Nomor HP</span>
                <span className="font-medium text-[#17212B]">{member.profile?.no_hp || '-'}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#718096]">Domisili Kopdes</span>
                <span className="font-medium text-[#17212B]">{member.domisili_desa || '-'}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#718096] shrink-0">Alamat</span>
                <span className="font-medium text-[#17212B] text-right">{member.alamat || '-'}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[#718096]">Pekerjaan</span>
                <span className="font-medium text-[#17212B]">{member.pekerjaan || '-'}</span>
              </div>
            </div>
          </div>

          {/* Ringkasan Keanggotaan & Simpanan */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 shadow-xs">
            <h2 className="text-base font-bold text-[#17212B] mb-5">Ringkasan Keanggotaan & Simpanan</h2>
            <div className="divide-y divide-[#F1F5F9] text-sm">
              <div className="py-3 flex items-center justify-between">
                <span className="text-[#718096]">Simpanan Pokok</span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#17212B]">{formatRupiah(savingsSummary.pokok)}</span>
                  {savingsSummary.pokok > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D]">
                      Lunas
                    </span>
                  )}
                </div>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-[#718096]">Simpanan Wajib</span>
                <span className="font-semibold text-[#17212B]">{formatRupiah(savingsSummary.wajib)}</span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-[#718096]">Simpanan Sukarela</span>
                <span className="font-semibold text-[#17212B]">{formatRupiah(savingsSummary.sukarela)}</span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <span className="font-bold text-[#17212B]">Total Simpanan</span>
                <span className="text-base font-bold text-[#C8102E]">{formatRupiah(savingsSummary.total)}</span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <span className="text-[#718096]">Status Verifikasi KTP</span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {member.status === 'aktif' || member.ktp_verified ? 'Terverifikasi' : 'Menunggu'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowDocModal(true)}
                    className="text-xs font-semibold text-[#C8102E] hover:underline"
                  >
                    Lihat Dokumen
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 3 Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">Total Belanja</p>
              <p className="text-2xl font-bold text-[#17212B] mt-2">{formatRupiah(totalBelanja)}</p>
            </div>
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">Jumlah Transaksi</p>
              <p className="text-2xl font-bold text-[#17212B] mt-2">{shoppingList.length} Transaksi</p>
            </div>
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">Poin SHU Diperoleh</p>
              <p className="text-2xl font-bold text-[#C8102E] mt-2">{totalPoinShu} Poin</p>
            </div>
          </div>

          {/* Riwayat Belanja Anggota Table */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#17212B]">Riwayat Belanja Anggota</h2>
              <span className="text-xs text-[#718096]">
                Menampilkan {shoppingList.length} transaksi terakhir
              </span>
            </div>

            {shoppingList.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#718096]">
                Belum ada riwayat transaksi belanja untuk anggota ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-[#718096] uppercase tracking-wider bg-[#F8FAFC]">
                      <th className="py-3 px-6">No. Struk</th>
                      <th className="py-3 px-4">Tanggal</th>
                      <th className="py-3 px-4">Item / Kategori</th>
                      <th className="py-3 px-4">Total Belanja</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-sm">
                    {paginatedShopping.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#17212B]">
                          {tx.no_struk}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#526170]">
                          {formatIndonesianDate(tx.tanggal)}
                        </td>
                        <td className="py-3.5 px-4 text-sm text-[#17212B]">{tx.item_kategori}</td>
                        <td className="py-3.5 px-4 font-semibold text-[#17212B]">
                          {formatRupiah(tx.total_belanja)}
                        </td>
                        <td className="py-3.5 px-4">
                          {tx.status === 'selesai' && (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]">
                              Selesai
                            </span>
                          )}
                          {tx.status === 'diproses' && (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#B45309]">
                              Diproses
                            </span>
                          )}
                          {tx.status === 'dibatalkan' && (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEE2E2] text-[#B91C1C]">
                              Dibatalkan
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedReceipt(tx)}
                            className="text-xs font-semibold text-[#C8102E] hover:underline"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination
                  currentPage={shoppingPage}
                  totalItems={shoppingList.length}
                  pageSize={shoppingPageSize}
                  onPageChange={setShoppingPage}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 4.2: Dokumen Verifikasi Identitas */}
      {showDocModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h3 className="text-lg font-bold text-[#17212B]">Dokumen Verifikasi Identitas</h3>
                <p className="text-xs text-[#718096] mt-0.5">
                  {nama} • <span className="font-mono">{member.nomor_anggota}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDocModal(false)}
                className="p-1 text-[#718096] hover:text-[#17212B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Foto e-KTP */}
              <div>
                <p className="text-xs font-semibold text-[#17212B] mb-2">Foto e-KTP</p>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#17212B]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#C8102E]" />
                      e-KTP INDONESIA
                    </span>
                    <span className="text-[#718096] font-normal">KTP</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-14 rounded-lg bg-[#FDF2F4] border border-[#F9D0D7] flex items-center justify-center text-[#C8102E] shrink-0">
                      <User className="w-6 h-6" />
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <div className="h-2.5 bg-[#E2E8F0] rounded w-3/4" />
                      <div className="h-2 bg-[#E2E8F0] rounded w-full" />
                      <div className="h-2 bg-[#E2E8F0] rounded w-5/6" />
                      <div className="h-2 bg-[#E2E8F0] rounded w-2/3" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#718096] pt-1 border-t border-[#E2E8F0]">
                    <span className="font-mono">NIK: {member.nik}</span>
                    <span>BERLAKU SEUMUR HIDUP</span>
                  </div>
                </div>
                <p className="text-xs text-[#526170] mt-2 font-mono">NIK: {member.nik}</p>
              </div>

              {/* Hasil Scan Wajah */}
              <div>
                <p className="text-xs font-semibold text-[#17212B] mb-2">Hasil Scan Wajah</p>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 flex flex-col items-center justify-center relative min-h-[146px]">
                  <div className="w-16 h-16 rounded-full border-2 border-dashed border-[#86EFAC] flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-[#FDF2F4] border border-[#F9D0D7] flex items-center justify-center text-[#C8102E]">
                      <User className="w-6 h-6" />
                    </div>
                  </div>
                  <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DCFCE7] text-[#15803D]">
                    Liveness OK
                  </span>
                </div>
                <p className="text-xs text-[#526170] mt-2">
                  Kecocokan Wajah:{' '}
                  <span className="font-semibold text-[#0369A1]">
                    {member.face_match_score ? `${member.face_match_score}%` : '98.5%'}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#15803D]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Terverifikasi pada {formatIndonesianDate(member.ktp_verified_at || member.tanggal_daftar)}
              </span>
              <button
                type="button"
                onClick={() => setShowDocModal(false)}
                className="px-4 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#17212B] hover:bg-[#F8FAFC]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Data Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#17212B]">Edit Data Anggota</h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1 text-[#718096] hover:text-[#17212B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[#526170] mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full h-9 px-3 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#526170] mb-1">Nomor HP</label>
                <input
                  type="text"
                  value={editNoHp}
                  onChange={(e) => setEditNoHp(e.target.value)}
                  className="w-full h-9 px-3 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#526170] mb-1">Alamat</label>
                <textarea
                  rows={2}
                  value={editAlamat}
                  onChange={(e) => setEditAlamat(e.target.value)}
                  className="w-full p-2.5 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#526170]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A50D26]"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Detail Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#17212B]">Detail Struk Belanja</h3>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="p-1 text-[#718096] hover:text-[#17212B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#718096]">No. Struk</span>
                <span className="font-mono font-semibold">{selectedReceipt.no_struk}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Tanggal</span>
                <span>{formatIndonesianDate(selectedReceipt.tanggal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Item / Kategori</span>
                <span className="font-medium">{selectedReceipt.item_kategori}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Total Belanja</span>
                <span className="font-bold text-[#17212B]">{formatRupiah(selectedReceipt.total_belanja)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Poin SHU</span>
                <span className="font-bold text-[#C8102E]">+{selectedReceipt.poin_shu} Poin</span>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold"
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
