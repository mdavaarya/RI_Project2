import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Alert } from '../components/ui/Alert';
import { UserPlus, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { Member, DAFTAR_DESA } from '../types';

export function RegisterPage() {
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    nama: '',
    nik: '',
    alamat: '',
    domisili_desa: DAFTAR_DESA[0] as string,
    no_hp: '',
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [registeredMember, setRegisteredMember] = useState<Member | null>(null);

  const validate = () => {
    const errs: Record<string, string> = {};

    if (!formData.nama.trim()) {
      errs.nama = 'Nama lengkap wajib diisi.';
    }

    if (!formData.nik.trim()) {
      errs.nik = 'NIK wajib diisi.';
    } else if (!/^\d{16}$/.test(formData.nik.trim())) {
      errs.nik = 'NIK harus tepat 16 digit angka.';
    }

    if (!formData.alamat.trim()) {
      errs.alamat = 'Alamat domisili wajib diisi.';
    }

    if (!formData.no_hp.trim()) {
      errs.no_hp = 'Nomor HP/WhatsApp wajib diisi.';
    } else if (formData.no_hp.replace(/\D/g, '').length < 9) {
      errs.no_hp = 'Nomor HP tidak valid (minimal 9 digit).';
    }

    if (!formData.email.trim()) {
      errs.email = 'Email wajib diisi.';
    } else if (!formData.email.includes('@') || !formData.email.includes('.')) {
      errs.email = 'Format email tidak valid.';
    }

    if (!formData.password) {
      errs.password = 'Kata sandi wajib diisi.';
    } else if (formData.password.length < 6) {
      errs.password = 'Kata sandi minimal 6 karakter.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const res = await register({
        nama: formData.nama.trim(),
        nik: formData.nik.trim(),
        alamat: formData.alamat.trim(),
        domisili_desa: formData.domisili_desa,
        no_hp: formData.no_hp.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      if (res.success && res.member) {
        setRegisteredMember(res.member);
      } else {
        setErrors({ general: res.error || 'Pendaftaran belum dapat diselesaikan. Silakan periksa kembali data Anda.' });
      }
    } catch {
      setErrors({ general: 'Terjadi kendala jaringan saat mengirim pendaftaran. Silakan coba lagi.' });
    } finally {
      setIsLoading(false);
    }
  };

  if (registeredMember) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-8 px-4">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-[#E5E7EB] p-8 shadow-sm text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center mb-4">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-[#1F2937] mb-2">
            Pendaftaran Berhasil Dikirim!
          </h2>
          <p className="text-sm text-[#6B7280] mb-6 leading-relaxed">
            Data keanggotaan Anda telah berhasil dicatat ke sistem SIMKOPDES.
          </p>

          <div className="bg-gray-50 border border-[#E5E7EB] rounded-xl p-4 text-left mb-6 space-y-2 text-sm">
            <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Nomor Anggota Sementara:</span>
              <span className="font-mono font-bold text-[#1F2937]">{registeredMember.nomor_anggota}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Nama Lengkap:</span>
              <span className="font-medium text-[#1F2937]">{formData.nama}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#6B7280]">Status Keanggotaan:</span>
              <span className="font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full text-xs">
                Menunggu Verifikasi (Pending)
              </span>
            </div>
          </div>

          <Alert variant="info" className="text-left mb-6">
            Sesuai kebijakan koperasi desa, akun baru berstatus <strong>Menunggu Verifikasi</strong>. Pengurus koperasi akan memvalidasi data Anda sebelum transaksi simpanan penuh dapat dilakukan.
          </Alert>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/login">
              <button
                type="button"
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#C8102E] hover:bg-[#8F0E21] text-white text-sm font-semibold"
              >
                Masuk ke Halaman Login
              </button>
            </Link>
            <Link to="/bantuan">
              <button
                type="button"
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-gray-50 text-sm font-semibold text-[#1F2937]"
              >
                Baca Panduan Anggota
              </button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-8 px-4">
      <div className="w-full max-w-[540px] bg-white rounded-2xl border border-[#E5E7EB] p-6 sm:p-8 shadow-sm">
        {/* Top Row: Back + Badge */}
        <div className="flex items-center justify-between mb-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#C8102E]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Login
          </Link>
          <span className="text-[11px] font-semibold px-2.5 py-1 bg-[#FDEAEC] text-[#C8102E] rounded-md">
            Formulir Anggota
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937] mb-5">
          Pendaftaran Anggota Koperasi
        </h1>

        {errors.general && (
          <Alert variant="danger" className="mb-4">
            {errors.general}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
              Nama Lengkap (sesuai KTP) <span className="text-[#C8102E]">*</span>
            </label>
            <input
              type="text"
              placeholder="Contoh: Budi Santoso"
              value={formData.nama}
              onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
              className="w-full h-10 px-3.5 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E] placeholder:text-[#9CA3AF]"
            />
            {errors.nama && <p className="text-xs text-[#C8102E] mt-1">{errors.nama}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
              NIK (Nomor Induk Kependudukan) <span className="text-[#C8102E]">*</span>
            </label>
            <input
              type="text"
              placeholder="16 digit nomor KTP"
              maxLength={16}
              value={formData.nik}
              onChange={(e) => setFormData({ ...formData, nik: e.target.value.replace(/\D/g, '') })}
              className="w-full h-10 px-3.5 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E] placeholder:text-[#9CA3AF]"
            />
            {errors.nik && <p className="text-xs text-[#C8102E] mt-1">{errors.nik}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
              Pilihan Domisili Unit Koperasi Desa <span className="text-[#C8102E]">*</span>
            </label>
            <select
              value={formData.domisili_desa}
              onChange={(e) => setFormData({ ...formData, domisili_desa: e.target.value })}
              className="w-full h-10 px-3 bg-white text-[#1F2937] text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
            >
              {DAFTAR_DESA.map((desa) => (
                <option key={desa} value={desa}>
                  {desa}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
              Alamat Domisili Lengkap <span className="text-[#C8102E]">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="RT/RW, Dusun, Desa, Kecamatan"
              value={formData.alamat}
              onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
              className="w-full p-3 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E] placeholder:text-[#9CA3AF]"
            />
            {errors.alamat && <p className="text-xs text-[#C8102E] mt-1">{errors.alamat}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Nomor HP / WhatsApp <span className="text-[#C8102E]">*</span>
              </label>
              <input
                type="tel"
                placeholder="08xxxxxxxxxx"
                value={formData.no_hp}
                onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                className="w-full h-10 px-3.5 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E] placeholder:text-[#9CA3AF]"
              />
              {errors.no_hp && <p className="text-xs text-[#C8102E] mt-1">{errors.no_hp}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
                Alamat Email <span className="text-[#C8102E]">*</span>
              </label>
              <input
                type="email"
                placeholder="nama@email.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full h-10 px-3.5 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E] placeholder:text-[#9CA3AF]"
              />
              {errors.email && <p className="text-xs text-[#C8102E] mt-1">{errors.email}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
              Kata Sandi Akun <span className="text-[#C8102E]">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimal 6 karakter"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full h-10 pl-3.5 pr-10 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E] placeholder:text-[#9CA3AF]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-[#C8102E] mt-1">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 mt-2 rounded-lg bg-[#C8102E] hover:bg-[#8F0E21] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            {isLoading ? 'Mengirim Pendaftaran...' : 'Daftar Sebagai Anggota'}
          </button>
        </form>
      </div>
    </div>
  );
}
