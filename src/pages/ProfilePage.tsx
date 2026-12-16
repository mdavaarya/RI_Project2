import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { memberService } from '../services/memberService';
import { accountActionService } from '../services/accountActionService';
import { formatIndonesianDate, maskNIK } from '../utils/formatters';
import { Alert } from '../components/ui/Alert';
import {
  Lock,
  Save,
  MapPin,
  Trash2,
  ArrowRightLeft,
  AlertTriangle,
  Pencil,
  X,
} from 'lucide-react';
import { DAFTAR_DESA, DomisiliTransferRequest, AccountDeletionRequest } from '../types';

export function ProfilePage() {
  const { session, profile, member, refreshSession } = useAuth();

  const [nama, setNama] = useState(profile?.nama || '');
  const [noHp, setNoHp] = useState(profile?.no_hp || '');
  const [alamat, setAlamat] = useState(member?.alamat || '');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'danger' | 'warning'; message: string } | null>(null);

  useEffect(() => {
    if (profile?.nama) setNama(profile.nama);
    if (profile?.no_hp !== undefined) setNoHp(profile.no_hp || '');
    if (member?.alamat !== undefined) setAlamat(member.alamat || '');
  }, [profile?.nama, profile?.no_hp, member?.alamat]);

  const handleCancel = () => {
    setNama(profile?.nama || '');
    setNoHp(profile?.no_hp || '');
    setAlamat(member?.alamat || '');
    setIsEditing(false);
  };

  // Domisili Transfer State
  const [showDomisiliModal, setShowDomisiliModal] = useState(false);
  const [desaTujuan, setDesaTujuan] = useState<string>(DAFTAR_DESA[1] || 'Desa Sukamakmur');
  const [alasanDomisili, setAlasanDomisili] = useState('');
  const [domisiliRequests, setDomisiliRequests] = useState<DomisiliTransferRequest[]>([]);
  const [isDomisLoading, setIsDomisLoading] = useState(false);

  // Account Deletion State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [alasanHapus, setAlasanHapus] = useState('');
  const [deleteConfirmCheck, setDeleteConfirmCheck] = useState(false);
  const [deletionRequests, setDeletionRequests] = useState<AccountDeletionRequest[]>([]);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  const loadRequests = async () => {
    if (member?.id) {
      const [domRes, delRes] = await Promise.all([
        accountActionService.getDomisiliTransferRequests(member.id),
        accountActionService.getDeletionRequests(member.id),
      ]);
      setDomisiliRequests(domRes);
      setDeletionRequests(delRes);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [member?.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      setFeedback({ type: 'danger', message: 'Nama lengkap tidak boleh kosong.' });
      return;
    }
    if (member && !alamat.trim()) {
      setFeedback({ type: 'danger', message: 'Alamat domisili terdaftar tidak boleh kosong.' });
      return;
    }
    if (!profile?.id) return;

    setIsLoading(true);
    setFeedback(null);

    try {
      const res = await memberService.updateProfile(profile.id, {
        nama: nama.trim(),
        no_hp: noHp.trim(),
        alamat: alamat.trim(),
        memberId: member?.id,
      });

      if (res.success) {
        setFeedback({ type: 'success', message: 'Data profil dan alamat domisili berhasil diperbarui.' });
        setIsEditing(false);
        await refreshSession();
      } else {
        setFeedback({ type: 'danger', message: res.error || 'Gagal menyimpan perubahan profil.' });
      }
    } catch {
      setFeedback({ type: 'danger', message: 'Terjadi kendala jaringan saat menyimpan profil.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitDomisili = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;

    setIsDomisLoading(true);
    try {
      const res = await accountActionService.requestDomisiliTransfer({
        member_id: member.id,
        nama_anggota: profile?.nama || 'Anggota',
        nomor_anggota: member.nomor_anggota,
        desa_asal: member.domisili_desa || 'Desa Sukamaju',
        desa_tujuan: desaTujuan,
        alasan: alasanDomisili,
      });

      if (res.success) {
        setFeedback({
          type: 'success',
          message: 'Permohonan perpindahan domisili koperasi berhasil dikirim dan menunggu verifikasi pengurus.',
        });
        setShowDomisiliModal(false);
        setAlasanDomisili('');
        await loadRequests();
      } else {
        setFeedback({ type: 'danger', message: res.error || 'Gagal mengirim permohonan.' });
      }
    } finally {
      setIsDomisLoading(false);
    }
  };

  const handleSubmitDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    if (!deleteConfirmCheck) {
      setFeedback({ type: 'danger', message: 'Harap centang konfirmasi pemahaman konsekuensi penghapusan akun.' });
      return;
    }

    setIsDeleteLoading(true);
    try {
      const res = await accountActionService.requestAccountDeletion({
        member_id: member.id,
        nama_anggota: profile?.nama || 'Anggota',
        nomor_anggota: member.nomor_anggota,
        alasan: alasanHapus,
      });

      if (res.success) {
        setFeedback({
          type: 'warning',
          message: 'Pengajuan penghapusan akun telah diterima. Pengurus akan memeriksa saldo dan kewajiban sebelum penutupan akun.',
        });
        setShowDeleteModal(false);
        setAlasanHapus('');
        setDeleteConfirmCheck(false);
        await loadRequests();
      } else {
        setFeedback({ type: 'danger', message: res.error || 'Gagal mengirim pengajuan penghapusan akun.' });
      }
    } finally {
      setIsDeleteLoading(false);
    }
  };

  const activeDeletion = deletionRequests.find((r) => r.status === 'menunggu');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2937]">Profil Saya & Pengaturan Akun</h1>
        <p className="text-sm text-[#6B7280] mt-1">
          Informasi akun, domisili unit koperasi, dan kendali data keanggotaan.
        </p>
      </div>

      {feedback && <Alert variant={feedback.type}>{feedback.message}</Alert>}

      {activeDeletion && (
        <Alert variant="warning" title="Status Pengajuan Penghapusan Akun Aktif">
          Pengajuan penghapusan akun Anda per tanggal {formatIndonesianDate(activeDeletion.tanggal_pengajuan)} sedang dalam proses peninjauan pengurus koperasi.
        </Alert>
      )}

      {/* Main 2-Column Profile Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Summary Card */}
        <div className="md:col-span-4 bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-xs text-center space-y-5">
          <div className="w-20 h-20 rounded-full bg-[#FDEAEC] text-[#C8102E] flex items-center justify-center font-bold text-2xl mx-auto">
            {profile?.nama ? profile.nama.charAt(0).toUpperCase() : 'A'}
          </div>

          <div>
            <h3 className="font-bold text-lg text-[#1F2937]">{profile?.nama || 'Anggota'}</h3>
            <p className="text-xs text-[#6B7280] mt-0.5">{session?.user.email}</p>
          </div>

          {member && (
            <div className="pt-4 border-t border-[#E5E7EB] space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[#6B7280]">Nomor Anggota</span>
                <span className="font-mono font-bold text-[#1F2937]">{member.nomor_anggota}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#6B7280]">Domisili Kopdes</span>
                <span className="font-semibold text-[#C8102E] bg-[#FDEAEC] px-2.5 py-0.5 rounded-full">
                  {member.domisili_desa || 'Desa Sukamaju'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#6B7280]">Status Keanggotaan</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold bg-[#E0F2FE] text-[#0369A1]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0369A1]" />
                  {member.status === 'aktif' ? 'Aktif' : member.status === 'pending' ? 'Menunggu' : 'Nonaktif'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#6B7280]">Terdaftar Sejak</span>
                <span className="font-semibold text-[#1F2937]">{formatIndonesianDate(member.tanggal_daftar)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Card: Informasi Akun */}
        <div className="md:col-span-8 bg-white rounded-xl border border-[#E5E7EB] shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[#1F2937]">Informasi Akun</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Kelola data pribadi dan kontak yang terhubung dengan akun Anda.
              </p>
            </div>
            {!isEditing ? (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#1F2937] hover:bg-gray-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                Ubah Profil
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#6B7280] hover:bg-gray-100"
              >
                Batal
              </button>
            )}
          </div>

          <div className="p-6">
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Nama Lengkap*
                </label>
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  disabled={!isEditing}
                  required
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[#E5E7EB] bg-white disabled:bg-gray-50/60 focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Alamat Email
                  </label>
                  <input
                    type="text"
                    value={session?.user.email || ''}
                    disabled
                    className="w-full h-10 px-3 text-sm rounded-lg border border-[#E5E7EB] bg-gray-50/60 text-[#6B7280]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                    Nomor HP / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    disabled={!isEditing}
                    placeholder="08xxxxxxxxxx"
                    className="w-full h-10 px-3 text-sm rounded-lg border border-[#E5E7EB] bg-white disabled:bg-gray-50/60 focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                  Alamat Domisili Terdaftar
                </label>
                {isEditing ? (
                  <textarea
                    rows={2}
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    required
                    className="w-full p-3 text-sm rounded-lg border border-[#E5E7EB] focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  />
                ) : (
                  <div className="px-3 py-2.5 text-sm rounded-lg border border-[#E5E7EB] bg-gray-50/60 text-[#1F2937]">
                    {alamat || member?.alamat || 'Belum diisi'}
                  </div>
                )}
              </div>

              {/* Protected Read-Only Fields */}
              <div className="pt-4 border-t border-[#E5E7EB] space-y-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Data Resmi Keanggotaan (Hanya Dibaca)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#6B7280] mb-1.5">NIK</label>
                    <input
                      type="text"
                      value={member?.nik ? maskNIK(member.nik) : '-'}
                      disabled
                      className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-[#E5E7EB] bg-gray-100/70 text-[#6B7280]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#6B7280] mb-1.5">
                      Nomor Anggota Koperasi
                    </label>
                    <input
                      type="text"
                      value={member?.nomor_anggota || '-'}
                      disabled
                      className="w-full h-10 px-3 text-sm font-mono rounded-lg border border-[#E5E7EB] bg-gray-100/70 text-[#6B7280]"
                    />
                  </div>
                </div>
              </div>

              {isEditing && (
                <div className="flex justify-end gap-2 pt-4 border-t border-[#E5E7EB]">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#8F0E21] disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isLoading ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* Domisili Unit Koperasi Desa Card */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#FDEAEC] text-[#C8102E] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1F2937]">Domisili Unit Koperasi Desa</h2>
              <p className="text-xs text-[#6B7280]">
                Unit koperasi desa tempat keanggotaan Anda saat ini terdaftar:{' '}
                <strong className="text-[#1F2937]">{member?.domisili_desa || 'Desa Sukamaju'}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDomisiliModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#C8102E] hover:bg-[#FDEAEC] transition-colors shrink-0"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Ajukan Pindah Domisili
          </button>
        </div>

        {domisiliRequests.length > 0 && (
          <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-lg overflow-hidden">
            {domisiliRequests.map((req) => (
              <div key={req.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-[#1F2937]">
                    {req.desa_asal} → {req.desa_tujuan}
                  </span>
                  <p className="text-[#6B7280] mt-0.5">Alasan: {req.alasan}</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-semibold ${
                    req.status === 'menunggu'
                      ? 'bg-amber-50 text-amber-700'
                      : req.status === 'disetujui'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {req.status === 'menunggu'
                    ? 'Menunggu Verifikasi'
                    : req.status === 'disetujui'
                    ? 'Disetujui'
                    : 'Ditolak'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Zona Kendali Akun — Pengajuan Penghapusan Akun */}
      <div className="bg-white rounded-xl border border-[#F9D0D7] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#FDEAEC] text-[#C8102E] flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#1F2937]">Pengajuan Penghapusan Akun Keanggotaan</h2>
            <p className="text-xs text-[#6B7280] mt-0.5 max-w-2xl">
              Pengajuan penutupan akun akan ditinjau pengurus untuk memastikan hak simpanan telah diselesaikan sebelum akun dinonaktifkan.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={Boolean(activeDeletion)}
          onClick={() => setShowDeleteModal(true)}
          className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#8F0E21] disabled:opacity-50 shrink-0"
        >
          {activeDeletion ? 'Permohonan Sedang Ditinjau' : 'Ajukan Hapus Akun'}
        </button>
      </div>

      {/* Modal Pindah Domisili */}
      {showDomisiliModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-base font-bold text-[#1F2937] flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-[#C8102E]" />
                Formulir Pindah Domisili Koperasi
              </h4>
              <button type="button" onClick={() => setShowDomisiliModal(false)} className="text-[#6B7280]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B7280] mb-4">
              Domisili saat ini: <strong>{member?.domisili_desa || 'Desa Sukamaju'}</strong>
            </p>
            <form onSubmit={handleSubmitDomisili} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">Pilih Desa Tujuan Baru</label>
                <select
                  value={desaTujuan}
                  onChange={(e) => setDesaTujuan(e.target.value)}
                  className="w-full h-10 px-3 bg-white text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                >
                  {DAFTAR_DESA.filter((d) => d !== (member?.domisili_desa || 'Desa Sukamaju')).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">Alasan Perpindahan</label>
                <textarea
                  rows={3}
                  value={alasanDomisili}
                  onChange={(e) => setAlasanDomisili(e.target.value)}
                  placeholder="Contoh: Pindah tempat tinggal karena pekerjaan..."
                  className="w-full p-2.5 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDomisiliModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isDomisLoading}
                  className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#8F0E21]"
                >
                  {isDomisLoading ? 'Mengirim...' : 'Kirim Pengajuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Hapus Akun */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <h4 className="text-base font-bold text-[#C8102E] mb-3 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Konfirmasi Penghapusan Akun
            </h4>
            <div className="bg-[#FDEAEC] border border-[#F9D0D7] rounded-lg p-3 text-xs text-[#8F0E21] mb-4 space-y-1">
              <p className="font-semibold">Konsekuensi Tindakan:</p>
              <p>• Akun akan dinonaktifkan setelah diverifikasi pengurus.</p>
              <p>• Seluruh sisa saldo simpanan akan diproses pengembaliannya sesuai AD/ART.</p>
            </div>
            <form onSubmit={handleSubmitDeletion} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">Alasan Penghapusan Akun</label>
                <textarea
                  rows={3}
                  value={alasanHapus}
                  onChange={(e) => setAlasanHapus(e.target.value)}
                  className="w-full p-2.5 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                  required
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-[#6B7280] cursor-pointer">
                <input
                  type="checkbox"
                  checked={deleteConfirmCheck}
                  onChange={(e) => setDeleteConfirmCheck(e.target.checked)}
                  className="mt-0.5 rounded text-[#C8102E]"
                />
                <span>Saya memahami konsekuensi penutupan akun dan menyatakan permohonan ini dengan sadar.</span>
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!deleteConfirmCheck || isDeleteLoading}
                  className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#8F0E21] disabled:opacity-50"
                >
                  {isDeleteLoading ? 'Mengirim...' : 'Kirim Permohonan Hapus'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
