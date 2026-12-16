import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Alert } from '../components/ui/Alert';
import { Eye, EyeOff, LogIn, User, Users, X } from 'lucide-react';
import { authService } from '../services/authService';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  // Forgot password modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStatus, setForgotStatus] = useState<{ type: 'success' | 'danger'; message: string } | null>(null);
  const [isForgotLoading, setIsForgotLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: typeof errors = {};

    if (!email.trim()) {
      newErrors.email = 'Email atau identitas akun wajib diisi.';
    }
    if (!password) {
      newErrors.password = 'Kata sandi wajib diisi.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsLoading(true);

    try {
      const res = await login(email.trim(), password);
      if (res.success) {
        if (res.role === 'pengurus') {
          navigate('/pengurus/dashboard');
        } else {
          navigate('/dashboard');
        }
      } else {
        setErrors({ general: res.error || 'Login belum berhasil. Silakan periksa kembali informasi masuk Anda.' });
      }
    } catch {
      setErrors({ general: 'Terjadi kendala jaringan saat proses masuk. Silakan coba beberapa saat lagi.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setForgotStatus({ type: 'danger', message: 'Masukkan format email yang valid.' });
      return;
    }

    setIsForgotLoading(true);
    setForgotStatus(null);
    try {
      const res = await authService.resetPassword(forgotEmail.trim());
      if (res.success) {
        setForgotStatus({
          type: 'success',
          message: 'Jika akun terdaftar, tautan pemulihan kata sandi telah dikirim ke email Anda.',
        });
      } else {
        setForgotStatus({ type: 'danger', message: res.error || 'Gagal mengirim instruksi pemulihan.' });
      }
    } catch {
      setForgotStatus({ type: 'danger', message: 'Terjadi kendala jaringan.' });
    } finally {
      setIsForgotLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-8 px-4">
      <div className="w-full max-w-[420px] bg-white rounded-2xl border border-[#E5E7EB] p-7 sm:p-8 shadow-sm">
        {/* Top Icon & Title */}
        <div className="text-center mb-6">
          <div className="mx-auto w-11 h-11 rounded-xl bg-[#C8102E] flex items-center justify-center text-white mb-3.5 shadow-xs">
            <LogIn className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-[#1F2937]">Masuk SIMKOPDES</h1>
        </div>

        {errors.general && (
          <Alert variant="danger" className="mb-4" title="Gagal Masuk">
            {errors.general}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
              Email / Identitas Akun <span className="text-[#C8102E]">*</span>
            </label>
            <input
              type="text"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              autoFocus
              className="w-full h-10 px-3.5 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E] placeholder:text-[#9CA3AF]"
            />
            {errors.email && <p className="text-xs text-[#C8102E] mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2937] mb-1.5">
              Kata Sandi <span className="text-[#C8102E]">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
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

            <div className="flex justify-end mt-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowForgotModal(true);
                  setForgotStatus(null);
                  setForgotEmail(email);
                }}
                className="text-xs font-semibold text-[#C8102E] hover:underline"
              >
                Lupa Kata Sandi?
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-10 rounded-lg bg-[#C8102E] hover:bg-[#8F0E21] text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {isLoading ? 'Memproses...' : 'Masuk ke Akun'}
          </button>

          {/* Quick Demo Credentials Box */}
          <div className="mt-4 p-3.5 bg-[#FDF2F4] border border-[#F9D0D7] rounded-xl text-xs">
            <p className="font-bold text-[#1F2937]">Kredensial Demo untuk Pengujian:</p>
            <p className="text-[11px] text-[#6B7280] mt-0.5 mb-2.5">
              Klik tombol di bawah untuk mengisi otomatis akun pengujian:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@simkopdes.id');
                  setPassword('password123');
                  setErrors({});
                }}
                className="py-2 px-2.5 bg-white hover:bg-gray-50 border border-[#E5E7EB] rounded-lg font-medium text-[11px] text-[#1F2937] flex items-center justify-center gap-1.5 truncate transition-colors"
                title="Admin / Pengurus (admin)"
              >
                <User className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                <span className="truncate">Admin / Pengurus</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('anggota@simkopdes.id');
                  setPassword('password123');
                  setErrors({});
                }}
                className="py-2 px-2.5 bg-white hover:bg-gray-50 border border-[#F9D0D7] rounded-lg font-medium text-[11px] text-[#1F2937] flex items-center justify-center gap-1.5 truncate transition-colors"
                title="Anggota (anggota)"
              >
                <Users className="w-3.5 h-3.5 text-[#C8102E] shrink-0" />
                <span className="truncate">Anggota (anggota)</span>
              </button>
            </div>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E5E7EB] text-center">
          <p className="text-xs text-[#6B7280]">
            Belum terdaftar sebagai anggota koperasi?{' '}
            <Link to="/daftar" className="font-semibold text-[#C8102E] hover:underline">
              Daftar sekarang
            </Link>
          </p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-title"
        >
          <div className="bg-white rounded-xl max-w-sm w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <h4 id="forgot-title" className="text-base font-bold text-[#1F2937]">
                Pemulihan Kata Sandi
              </h4>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="text-[#6B7280] hover:text-[#1F2937]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B7280] mb-4 leading-relaxed">
              Masukkan alamat email Anda yang terdaftar. Sistem akan mengirim instruksi untuk membuat kata sandi baru.
            </p>

            {forgotStatus && (
              <Alert variant={forgotStatus.type} className="mb-4">
                {forgotStatus.message}
              </Alert>
            )}

            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">Email Terdaftar</label>
                <input
                  type="email"
                  placeholder="nama@email.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#6B7280]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isForgotLoading}
                  className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#8F0E21]"
                >
                  {isForgotLoading ? 'Mengirim...' : 'Kirim Instruksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
