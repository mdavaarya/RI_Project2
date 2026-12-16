import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { shoppingService } from '../services/shoppingService';
import { ShoppingTransaction } from '../types';
import { dataCache } from '../utils/dataCache';
import { LoadingState } from '../components/access/LoadingState';
import { formatIndonesianDate, formatRupiah } from '../utils/formatters';
import { Pagination } from '../components/ui/Pagination';
import { Search, Wallet, Receipt, Star, Printer, X } from 'lucide-react';

export function MemberShoppingPage() {
  const { profile, member } = useAuth();
  const cachedShopping = dataCache.get<ShoppingTransaction[]>('shopping:all');
  const [transactions, setTransactions] = useState<ShoppingTransaction[]>(
    cachedShopping && member?.id ? cachedShopping.filter((s) => s.member_id === member.id) : []
  );
  const [loading, setLoading] = useState(!cachedShopping && Boolean(member?.id));
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'selesai' | 'diproses' | 'dibatalkan'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [selectedReceipt, setSelectedReceipt] = useState<ShoppingTransaction | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      if (member?.id) {
        if (!dataCache.get('shopping:all')) {
          setLoading(true);
        }
        try {
          const data = await shoppingService.getTransactionsByMemberId(member.id);
          if (isMounted) setTransactions(data);
        } finally {
          if (isMounted) setLoading(false);
        }
      } else {
        setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [member?.id]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  if (loading) {
    return <LoadingState message="Memuat riwayat belanja anggota..." />;
  }

  const totalBelanja = transactions
    .filter((t) => t.status !== 'dibatalkan')
    .reduce((acc, cur) => acc + (Number(cur.total_belanja) || 0), 0);
  const totalPoin = transactions.reduce((acc, cur) => acc + (Number(cur.poin_shu) || 0), 0);

  const q = searchTerm.toLowerCase();
  const filtered = transactions.filter((tx) => {
    const matchStatus = statusFilter === 'all' || tx.status === statusFilter;
    const matchSearch =
      !q ||
      tx.no_struk.toLowerCase().includes(q) ||
      tx.item_kategori.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const paginated = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2937]">Riwayat Belanja Anggota</h1>
        <p className="text-sm text-[#6B7280] mt-1">
          Rekapitulasi transaksi belanja dan perolehan poin SHU Anda di Koperasi KDKMP.
        </p>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Total Belanja
            </p>
            <p className="text-2xl font-bold text-[#1F2937] mt-2">{formatRupiah(totalBelanja)}</p>
          </div>
          <Wallet className="w-5 h-5 text-[#6B7280]" />
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Jumlah Transaksi
            </p>
            <p className="text-2xl font-bold text-[#1F2937] mt-2">{transactions.length} Transaksi</p>
          </div>
          <Receipt className="w-5 h-5 text-[#6B7280]" />
        </div>

        <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
              Poin SHU Diperoleh
            </p>
            <p className="text-2xl font-bold text-[#C8102E] mt-2">{totalPoin} Poin</p>
          </div>
          <div className="w-7 h-7 rounded-full bg-[#FDEAEC] text-[#C8102E] flex items-center justify-center">
            <Star className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari no. struk atau item..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1 rounded-full border border-[#E5E7EB]">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'selesai', label: 'Selesai' },
            { id: 'diproses', label: 'Diproses' },
            { id: 'dibatalkan', label: 'Dibatalkan' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#C8102E] text-white'
                  : 'text-[#6B7280] hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1F2937]">Daftar Transaksi Belanja</h2>
          <span className="text-xs text-[#6B7280]">Menampilkan {filtered.length} transaksi</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#6B7280]">
            Belum ada transaksi belanja yang tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider bg-gray-50/70">
                  <th className="py-3.5 px-6">No. Struk</th>
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4">Item / Kategori</th>
                  <th className="py-3.5 px-4">Total Belanja</th>
                  <th className="py-3.5 px-4">Poin SHU</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {paginated.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-4 px-6 font-mono text-xs font-semibold text-[#1F2937]">
                      {tx.no_struk}
                    </td>
                    <td className="py-4 px-4 text-xs text-[#6B7280]">
                      {formatIndonesianDate(tx.tanggal)}
                    </td>
                    <td className="py-4 px-4 text-sm text-[#1F2937]">{tx.item_kategori}</td>
                    <td className="py-4 px-4 font-bold text-[#1F2937]">
                      {formatRupiah(tx.total_belanja)}
                    </td>
                    <td className="py-4 px-4 text-xs font-semibold text-[#C8102E]">
                      +{tx.poin_shu} Poin
                    </td>
                    <td className="py-4 px-4">
                      {tx.status === 'selesai' && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0369A1]">
                          Selesai
                        </span>
                      )}
                      {tx.status === 'diproses' && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FDEAEC] text-[#C8102E]">
                          Diproses
                        </span>
                      )}
                      {tx.status === 'dibatalkan' && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700">
                          Dibatalkan
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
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
              currentPage={currentPage}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>

      {/* Modal 4.1: Detail Struk Belanja */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">Detail Struk Belanja</h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  <span className="font-mono">{selectedReceipt.no_struk}</span> •{' '}
                  {formatIndonesianDate(selectedReceipt.tanggal)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="p-1 text-[#6B7280] hover:text-[#1F2937]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-gray-50 border border-[#E5E7EB] p-4 space-y-2 text-xs mb-5">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Nama Anggota</span>
                <span className="font-bold text-[#1F2937]">
                  {profile?.nama || selectedReceipt.nama_anggota} ({member?.nomor_anggota || selectedReceipt.nomor_anggota})
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#6B7280]">Status</span>
                <span className="px-2 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 capitalize">
                  {selectedReceipt.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Metode Pembayaran</span>
                <span className="font-medium text-[#1F2937]">Tunai / Kasir Koperasi</span>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Daftar Item Belanja
              </p>

              <div className="divide-y divide-[#E5E7EB] text-sm border-t border-b border-[#E5E7EB]">
                <div className="py-3 flex justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1F2937]">{selectedReceipt.item_kategori}</p>
                    {selectedReceipt.catatan && (
                      <p className="text-xs text-[#6B7280] mt-0.5">{selectedReceipt.catatan}</p>
                    )}
                  </div>
                  <span className="font-semibold text-[#1F2937]">
                    {formatRupiah(selectedReceipt.total_belanja)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-sm pt-1">
                <div className="flex justify-between text-xs text-[#6B7280]">
                  <span>Subtotal</span>
                  <span>{formatRupiah(selectedReceipt.total_belanja)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#6B7280]">Poin SHU Diperoleh</span>
                  <span className="font-semibold text-[#C8102E]">+{selectedReceipt.poin_shu} Poin</span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#1F2937] pt-1">
                  <span>Total Bayar</span>
                  <span>{formatRupiah(selectedReceipt.total_belanja)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#1F2937] hover:bg-gray-50"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#8F0E21]"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / Unduh Struk
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
