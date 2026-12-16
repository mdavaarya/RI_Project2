import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { memberService } from '../services/memberService';
import { accountActionService } from '../services/accountActionService';
import { Member } from '../types';
import { dataCache } from '../utils/dataCache';
import { LoadingState } from '../components/access/LoadingState';
import { formatIndonesianDate } from '../utils/formatters';
import { Users, UserCheck, Clock, UserMinus, Shield } from 'lucide-react';

function computeCounts(list: Member[]) {
  return {
    total: list.length,
    pending: list.filter((m) => m.status === 'pending').length,
    aktif: list.filter((m) => m.status === 'aktif').length,
    nonaktif: list.filter((m) => m.status === 'nonaktif').length,
  };
}

function getLast6MonthsData(members: Member[]) {
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const now = new Date();
  const buckets: { label: string; count: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    const count = members.filter((mem) => {
      const md = new Date(mem.tanggal_daftar);
      return md.getFullYear() === y && md.getMonth() === m;
    }).length;
    buckets.push({ label: monthNames[m], count });
  }

  return buckets;
}

export function ManagerDashboardPage() {
  const { profile } = useAuth();
  const cachedMembers = dataCache.get<Member[]>('members:all');
  const [members, setMembers] = useState<Member[]>(cachedMembers || []);
  const [counts, setCounts] = useState(cachedMembers ? computeCounts(cachedMembers) : { total: 0, pending: 0, aktif: 0, nonaktif: 0 });
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [loading, setLoading] = useState(!cachedMembers);

  // Guard: AC-025 - only role='pengurus' can access
  if (profile && profile.role !== 'pengurus') {
    return <Navigate to="/dashboard" replace />;
  }

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (!dataCache.get('members:all')) {
        setLoading(true);
      }
      try {
        const [list, domReqs, delReqs] = await Promise.all([
          memberService.getAllMembers(),
          accountActionService.getDomisiliTransferRequests(),
          accountActionService.getDeletionRequests(),
        ]);
        if (isMounted) {
          setMembers(list);
          setCounts(computeCounts(list));
          const pendingReq =
            domReqs.filter((r) => r.status === 'menunggu').length +
            delReqs.filter((r) => r.status === 'menunggu').length;
          setPendingRequestsCount(pendingReq);
        }
      } catch (err) {
        console.error('Error loading manager dashboard:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return <LoadingState message="Memuat dasbor pengurus koperasi..." />;
  }

  const recentMembers = members.slice(0, 5);
  const activeRatio = counts.total > 0 ? ((counts.aktif / counts.total) * 100).toFixed(1) : '0.0';

  const now = new Date();
  const thisMonthCount = members.filter((m) => {
    const d = new Date(m.tanggal_daftar);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;

  const monthlyData = getLast6MonthsData(members);
  const maxBar = Math.max(...monthlyData.map((b) => b.count), 1);
  const rangeLabel = `${monthlyData[0]?.label}–${monthlyData[monthlyData.length - 1]?.label}`;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#C8102E] to-[#B00E28] rounded-2xl text-white p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-white bg-white/15 px-3 py-1 rounded-full">
                <Shield className="w-3.5 h-3.5" /> Portal Pengurus Koperasi
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FEF3C7] bg-black/20 px-3 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FBBF24]" />
                {counts.pending} pengajuan baru menunggu verifikasi
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Ringkasan Operasional Koperasi
            </h1>
            <p className="text-sm text-white/85 mt-1">
              Pantau pendaftaran, verifikasi anggota, dan pembukuan koperasi secara real-time.
            </p>
          </div>

          <Link to="/pengurus/anggota" className="shrink-0">
            <button
              type="button"
              className="inline-flex items-center gap-2 bg-white text-[#17212B] hover:bg-[#F8FAFC] px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors"
            >
              <Users className="w-4 h-4 text-[#526170]" />
              Kelola Seluruh Anggota
            </button>
          </Link>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Anggota */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[#526170]">Total Anggota</p>
              <p className="text-3xl font-bold text-[#17212B] mt-2">{counts.total}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#F1F5F9] text-[#526170] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-[#DCFCE7] text-[#15803D]">
              +{thisMonthCount} bulan ini
            </span>
          </div>
        </div>

        {/* Menunggu Verifikasi */}
        <div className="bg-white rounded-xl border border-[#FDE68A] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[#526170]">Menunggu Verifikasi</p>
              <p className="text-3xl font-bold text-[#D97706] mt-2">{counts.pending}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-[#718096]">Berkas masuk</span>
            <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] font-semibold text-[11px]">
              Perlu ditinjau
            </span>
          </div>
        </div>

        {/* Anggota Aktif */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[#526170]">Anggota Aktif</p>
              <p className="text-3xl font-bold text-[#15803D] mt-2">{counts.aktif}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-xs text-[#526170]">
            <span className="font-semibold text-[#17212B]">{activeRatio}%</span> aktif
          </p>
        </div>

        {/* Nonaktif */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[#526170]">Nonaktif</p>
              <p className="text-3xl font-bold text-[#C8102E] mt-2">{counts.nonaktif}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#FDF2F4] text-[#C8102E] flex items-center justify-center">
              <UserMinus className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-xs text-[#718096]">Tidak aktif / keluar</p>
        </div>
      </div>

      {/* Bottom Grid: Table + Activity Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Pendaftaran Anggota Terbaru */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#17212B]">Pendaftaran Anggota Terbaru</h2>
              <p className="text-xs text-[#718096] mt-0.5">5 pendaftar terakhir</p>
            </div>
            <Link
              to="/pengurus/anggota"
              className="text-xs font-semibold text-[#C8102E] hover:underline flex items-center gap-1"
            >
              Lihat Semua →
            </Link>
          </div>

          {recentMembers.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#718096]">
              Belum ada pendaftaran anggota terbaru. Data akan tampil otomatis setelah ada pendaftar atau seed diisi.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-[#718096] uppercase tracking-wider bg-[#F8FAFC]">
                    <th className="py-3 px-6">Nama Anggota</th>
                    <th className="py-3 px-4">No. Anggota</th>
                    <th className="py-3 px-4">Tanggal Daftar</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {recentMembers.map((mem) => (
                    <tr key={mem.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-6 font-medium text-[#17212B]">
                        {mem.profile?.nama || 'Anggota'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#526170]">
                        {mem.nomor_anggota}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#526170]">
                        {formatIndonesianDate(mem.tanggal_daftar)}
                      </td>
                      <td className="py-3.5 px-4">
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
                      <td className="py-3.5 px-6 text-right">
                        <Link
                          to={`/pengurus/anggota/${mem.id}`}
                          className={`inline-flex items-center justify-center px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                            mem.status === 'pending'
                              ? 'bg-[#C8102E] text-white hover:bg-[#A50D26]'
                              : 'border border-[#E2E8F0] text-[#526170] hover:bg-[#F1F5F9]'
                          }`}
                        >
                          {mem.status === 'pending' ? 'Tinjau' : 'Detail'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Aktivitas & Pertumbuhan */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#17212B]">Aktivitas & Pertumbuhan</h2>
                <p className="text-xs text-[#718096]">6 bulan terakhir ({rangeLabel})</p>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FDF2F4] text-[#C8102E]">
                Real-time
              </span>
            </div>

            {/* Bar Chart */}
            <div className="h-40 flex items-end justify-between gap-2 pt-4 pb-2">
              {monthlyData.map((b, idx) => {
                const heightPct = b.count > 0 ? Math.max((b.count / maxBar) * 100, 14) : 8;
                const isRecent = idx >= monthlyData.length - 2;
                return (
                  <div key={b.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-semibold text-[#526170]">{b.count}</span>
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        idx === monthlyData.length - 1
                          ? 'bg-[#C8102E]'
                          : isRecent
                          ? 'bg-[#DC4B64]'
                          : 'bg-[#FCE7EA]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[11px] text-[#718096]">{b.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[#E2E8F0] space-y-2.5 text-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
              Ringkasan Status Koperasi
            </p>
            <div className="flex items-center justify-between">
              <span className="text-[#526170]">Rasio Keaktifan</span>
              <span className="font-bold text-[#17212B]">{activeRatio}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#526170]">Permohonan Layanan Baru</span>
              <span className="font-bold text-[#C8102E]">{pendingRequestsCount} Pengajuan</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#526170]">Pembukuan Terakhir</span>
              <span className="font-semibold text-[#17212B]">
                Hari ini, {now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
