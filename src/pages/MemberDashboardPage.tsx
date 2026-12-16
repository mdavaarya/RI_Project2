import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { savingsService } from '../services/savingsService';
import { shoppingService } from '../services/shoppingService';
import { helpdeskService } from '../services/helpdeskService';
import { SavingsSummary, SavingsTransaction, ShoppingTransaction, HelpdeskTicket } from '../types';
import { dataCache } from '../utils/dataCache';
import { formatRupiah, formatIndonesianDate } from '../utils/formatters';
import { LoadingState } from '../components/access/LoadingState';
import {
  Wallet,
  PiggyBank,
  ShieldCheck,
  Calendar,
  ShoppingBag,
  Star,
  ArrowDown,
  MessageSquare,
} from 'lucide-react';

export function MemberDashboardPage() {
  const { profile, member } = useAuth();
  const cachedSummary = member?.id ? dataCache.get<SavingsSummary>(`savings:summary:${member.id}`) : undefined;
  const cachedSavings = member?.id ? dataCache.get<SavingsTransaction[]>(`savings:member:${member.id}`) : undefined;
  const cachedShopping = dataCache.get<ShoppingTransaction[]>('shopping:all');
  const cachedTickets = member?.id ? dataCache.get<HelpdeskTicket[]>(`helpdesk:tickets:${member.id}`) : undefined;
  const hasCache = Boolean(member?.id && cachedSummary && cachedSavings && cachedTickets);

  const [savingsSummary, setSavingsSummary] = useState<SavingsSummary>(
    cachedSummary || { total: 0, pokok: 0, wajib: 0, sukarela: 0, transactionCount: 0 }
  );
  const [recentSavings, setRecentSavings] = useState<SavingsTransaction[]>(
    cachedSavings ? cachedSavings.slice(0, 3) : []
  );
  const [shoppingList, setShoppingList] = useState<ShoppingTransaction[]>(
    cachedShopping && member?.id ? cachedShopping.filter((s) => s.member_id === member.id) : []
  );
  const [tickets, setTickets] = useState<HelpdeskTicket[]>(cachedTickets ? cachedTickets.slice(0, 2) : []);
  const [loading, setLoading] = useState(!hasCache);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (member?.id) {
        const alreadyCached =
          dataCache.get(`savings:summary:${member.id}`) &&
          dataCache.get(`savings:member:${member.id}`) &&
          dataCache.get(`helpdesk:tickets:${member.id}`);
        if (!alreadyCached) {
          setLoading(true);
        }
        try {
          const [summary, txs, shp, tkts] = await Promise.all([
            savingsService.getSavingsSummary(member.id),
            savingsService.getSavingsByMemberId(member.id),
            shoppingService.getTransactionsByMemberId(member.id),
            helpdeskService.getTickets(member.id),
          ]);
          if (isMounted) {
            setSavingsSummary(summary);
            setRecentSavings(txs.slice(0, 3));
            setShoppingList(shp);
            setTickets(tkts.slice(0, 2));
          }
        } catch (err) {
          console.error('Error loading member dashboard:', err);
        } finally {
          if (isMounted) setLoading(false);
        }
      } else {
        setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [member?.id]);

  if (loading) {
    return <LoadingState message="Memuat ringkasan keanggotaan dan simpanan..." />;
  }

  const totalBelanja = shoppingList
    .filter((s) => s.status !== 'dibatalkan')
    .reduce((acc, cur) => acc + (Number(cur.total_belanja) || 0), 0);
  const totalPoinShu = shoppingList.reduce((acc, cur) => acc + (Number(cur.poin_shu) || 0), 0);
  const latestTicket = tickets[0] || null;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl px-6 py-5 lg:px-7 lg:py-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#C8102E]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold tracking-wide uppercase border border-white/30 bg-white/10 text-white">
              Portal Anggota Koperasi
            </span>
            {member && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0369A1]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0369A1]" />
                {member.status === 'aktif'
                  ? 'Aktif'
                  : member.status === 'pending'
                  ? 'Menunggu'
                  : 'Nonaktif'}
              </span>
            )}
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white">
            Selamat Datang, {profile?.nama || 'Anggota Koperasi'}
          </h1>
          <p className="text-sm text-white/85">
            Nomor Anggota: <span className="font-mono font-semibold">{member?.nomor_anggota || '-'}</span> • Tanggal Bergabung:{' '}
            {member?.tanggal_daftar ? formatIndonesianDate(member.tanggal_daftar) : '-'}
          </p>
        </div>

        <Link to="/profil" className="shrink-0">
          <button
            type="button"
            className="px-4 py-2.5 rounded-xl bg-white text-[#1F2937] font-semibold text-sm shadow-sm hover:bg-[#FDEAEC] hover:text-[#C8102E] transition-colors"
          >
            Lihat Profil
          </button>
        </Link>
      </section>

      {/* Ringkasan Simpanan & Belanja */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1F2937]">Ringkasan Simpanan & Belanja</h2>
          <Link
            to="/simpanan"
            className="text-xs font-semibold text-[#C8102E] hover:text-[#8F0E21] transition-colors"
          >
            Lihat Riwayat Lengkap →
          </Link>
        </div>

        {/* 4 Savings Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <p className="text-xs font-medium text-[#6B7280]">Total Saldo Simpanan</p>
              <div className="w-8 h-8 rounded-lg bg-[#FDEAEC] text-[#C8102E] flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#1F2937] mt-2">{formatRupiah(savingsSummary.total)}</p>
            <p className="text-xs text-[#6B7280] mt-2">{savingsSummary.transactionCount} transaksi tercatat</p>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <p className="text-xs font-medium text-[#6B7280]">Simpanan Pokok</p>
              <div className="w-8 h-8 rounded-lg bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#1F2937] mt-2">{formatRupiah(savingsSummary.pokok)}</p>
            <p className="text-xs font-semibold text-[#0369A1] mt-2">
              {savingsSummary.pokok > 0 ? 'Lunas' : 'Belum ada setoran'}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <p className="text-xs font-medium text-[#6B7280]">Simpanan Wajib</p>
              <div className="w-8 h-8 rounded-lg bg-gray-100 text-[#6B7280] flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#1F2937] mt-2">{formatRupiah(savingsSummary.wajib)}</p>
            <p className="text-xs text-[#6B7280] mt-2">Iuran rutin bulanan</p>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <p className="text-xs font-medium text-[#6B7280]">Simpanan Sukarela</p>
              <div className="w-8 h-8 rounded-lg bg-gray-100 text-[#6B7280] flex items-center justify-center">
                <PiggyBank className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-[#1F2937] mt-2">{formatRupiah(savingsSummary.sukarela)}</p>
            <p className="text-xs text-[#6B7280] mt-2">Dapat disetor sewaktu-waktu</p>
          </div>
        </div>

        {/* 2 Shopping & SHU Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#6B7280]">Total Belanja Bulan Ini</p>
              <p className="text-2xl font-bold text-[#1F2937] mt-1.5">{formatRupiah(totalBelanja)}</p>
              <p className="text-xs text-[#6B7280] mt-1.5">{shoppingList.length} transaksi</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FDEAEC] text-[#C8102E] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#6B7280]">Poin SHU Diperoleh</p>
              <p className="text-2xl font-bold text-[#1F2937] mt-1.5">{totalPoinShu} Poin</p>
              <Link
                to="/belanja"
                className="inline-block text-xs font-semibold text-[#C8102E] hover:underline mt-1.5"
              >
                Lihat Riwayat Belanja →
              </Link>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FDEAEC] text-[#C8102E] flex items-center justify-center shrink-0">
              <Star className="w-5 h-5" />
            </div>
          </div>
        </div>
      </section>

      {/* Bottom 2-Column Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Aktivitas Simpanan Terbaru */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#1F2937]">Aktivitas Simpanan Terbaru</h2>
            <Link to="/simpanan" className="text-xs font-semibold text-[#C8102E] hover:underline">
              Semua Transaksi
            </Link>
          </div>

          {recentSavings.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#6B7280]">
              Belum ada aktivitas simpanan yang tercatat.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {recentSavings.map((tx) => (
                <div key={tx.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#FDEAEC] text-[#C8102E] flex items-center justify-center shrink-0">
                      <ArrowDown className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1F2937] truncate">
                        {tx.keterangan || `Setoran Simpanan ${tx.jenis}`}
                      </p>
                      <p className="text-xs text-[#6B7280]">{formatIndonesianDate(tx.tanggal_transaksi)}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#1F2937]">{formatRupiah(tx.nominal)}</p>
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E0F2FE] text-[#0369A1] mt-0.5">
                      Terverifikasi
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Layanan Bantuan & Riwayat Pengaduan */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#E5E7EB] p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[#1F2937]">Layanan Bantuan & Riwayat Pengaduan</h2>
          <p className="text-xs text-[#6B7280] leading-relaxed">
            Butuh bantuan terkait simpanan, transaksi belanja, atau informasi keanggotaan? Hubungi pengurus koperasi melalui ruang chat.
          </p>

          {latestTicket ? (
            <div className="p-4 rounded-xl bg-gray-50 border border-[#E5E7EB] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-[#6B7280] uppercase">
                  TIKET #{latestTicket.id}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FDEAEC] text-[#C8102E]">
                  {latestTicket.status === 'menunggu'
                    ? 'Menunggu'
                    : latestTicket.status === 'ditangani'
                    ? 'Ditangani'
                    : 'Selesai'}
                </span>
              </div>
              <p className="text-sm font-bold text-[#1F2937]">{latestTicket.judul}</p>
              <p className="text-[11px] text-[#6B7280]">
                Diperbarui: {formatIndonesianDate(latestTicket.updated_at)} • Admin Koperasi
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-gray-50 border border-[#E5E7EB] text-xs text-[#6B7280] text-center">
              Belum ada pengaduan aktif.
            </div>
          )}

          <Link to="/bantuan/chat" className="block">
            <button
              type="button"
              className="w-full py-2.5 px-4 rounded-xl border border-[#E5E7EB] bg-white hover:bg-gray-50 text-sm font-semibold text-[#1F2937] flex items-center justify-center gap-2 transition-colors"
            >
              <MessageSquare className="w-4 h-4 text-[#6B7280]" />
              Buka Ruang Chat
            </button>
          </Link>
        </div>
      </section>
    </div>
  );
}
