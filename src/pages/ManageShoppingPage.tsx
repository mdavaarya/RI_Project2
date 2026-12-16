import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { shoppingService } from '../services/shoppingService';
import { ShoppingTransaction } from '../types';
import { dataCache } from '../utils/dataCache';
import { LoadingState } from '../components/access/LoadingState';
import { formatIndonesianDate, formatRupiah } from '../utils/formatters';
import { Pagination } from '../components/ui/Pagination';
import { Search, X } from 'lucide-react';

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}

export function ManageShoppingPage() {
  const { profile } = useAuth();
  const cachedShopping = dataCache.get<ShoppingTransaction[]>('shopping:all');
  const [transactions, setTransactions] = useState<ShoppingTransaction[]>(cachedShopping || []);
  const [loading, setLoading] = useState(!cachedShopping);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'selesai' | 'diproses' | 'dibatalkan'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [selectedTx, setSelectedTx] = useState<ShoppingTransaction | null>(null);

  if (profile && profile.role !== 'pengurus') {
    return <Navigate to="/dashboard" replace />;
  }

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (!dataCache.get('shopping:all')) {
        setLoading(true);
      }
      try {
        const data = await shoppingService.getAllTransactions();
        if (isMounted) setTransactions(data);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  if (loading) {
    return <LoadingState message="Memuat transaksi belanja anggota..." />;
  }

  const totalOmzet = transactions
    .filter((t) => t.status !== 'dibatalkan')
    .reduce((acc, cur) => acc + (Number(cur.total_belanja) || 0), 0);
  const totalTx = transactions.length;
  const avgSpend = totalTx > 0 ? Math.round(totalOmzet / totalTx) : 0;

  const q = searchTerm.toLowerCase();
  const filtered = transactions.filter((tx) => {
    const matchStatus = statusFilter === 'all' || tx.status === statusFilter;
    const matchSearch =
      !q ||
      tx.nama_anggota.toLowerCase().includes(q) ||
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
        <h1 className="text-2xl font-bold text-[#17212B]">Transaksi Belanja Anggota</h1>
        <p className="text-sm text-[#526170] mt-1">
          Rekapitulasi transaksi belanja dan perolehan poin SHU anggota.
        </p>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Total Omzet Bulan Ini
          </p>
          <p className="text-2xl font-bold text-[#17212B] mt-2">{formatRupiah(totalOmzet)}</p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Total Transaksi
          </p>
          <p className="text-2xl font-bold text-[#17212B] mt-2">{totalTx} Transaksi</p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
            Rata-Rata Belanja
          </p>
          <p className="text-2xl font-bold text-[#17212B] mt-2">{formatRupiah(avgSpend)}</p>
        </div>
      </div>

      {/* Toolbar Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama anggota atau no. struk..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C8102E]"
          />
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1 rounded-lg border border-[#E2E8F0]">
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
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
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

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#718096]">
            Belum ada transaksi belanja anggota yang tercatat. Data akan tampil setelah seed atau transaksi diisi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold text-[#718096] uppercase tracking-wider bg-[#F8FAFC]">
                  <th className="py-3.5 px-6">No. Struk</th>
                  <th className="py-3.5 px-4">Anggota</th>
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4">Item/Kategori</th>
                  <th className="py-3.5 px-4">Total Belanja</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {paginated.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-4 px-6 font-mono text-xs font-semibold text-[#17212B]">
                      {tx.no_struk}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#FCE7EA] text-[#C8102E] text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(tx.nama_anggota)}
                        </div>
                        <span className="font-medium text-[#17212B]">{tx.nama_anggota}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#526170]">
                      {formatIndonesianDate(tx.tanggal)}
                    </td>
                    <td className="py-4 px-4 text-sm text-[#526170]">{tx.item_kategori}</td>
                    <td className="py-4 px-4 font-semibold text-[#17212B]">
                      {formatRupiah(tx.total_belanja)}
                    </td>
                    <td className="py-4 px-4">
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
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTx(tx)}
                        className="px-3.5 py-1 rounded-md border border-[#E2E8F0] text-xs font-semibold text-[#526170] hover:bg-[#F1F5F9]"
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

      {/* Transaction Detail Modal */}
      {selectedTx && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#17212B]">Detail Transaksi Belanja</h3>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="p-1 text-[#718096] hover:text-[#17212B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#718096]">No. Struk</span>
                <span className="font-mono font-semibold">{selectedTx.no_struk}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Anggota</span>
                <span className="font-semibold text-[#17212B]">
                  {selectedTx.nama_anggota} ({selectedTx.nomor_anggota})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Tanggal</span>
                <span>{formatIndonesianDate(selectedTx.tanggal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Item / Kategori</span>
                <span className="font-medium">{selectedTx.item_kategori}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Total Belanja</span>
                <span className="font-bold text-[#17212B]">{formatRupiah(selectedTx.total_belanja)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#718096]">Poin SHU Diperoleh</span>
                <span className="font-bold text-[#C8102E]">+{selectedTx.poin_shu} Poin</span>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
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
