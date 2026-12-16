import React, { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { savingsService } from '../services/savingsService';
import { SavingsTransaction } from '../types';
import { dataCache } from '../utils/dataCache';
import { formatRupiah, formatIndonesianDate } from '../utils/formatters';
import { LoadingState } from '../components/access/LoadingState';
import { Pagination } from '../components/ui/Pagination';
import { Wallet } from 'lucide-react';

export function SavingsHistoryPage() {
  const { member } = useAuth();
  const cachedSavings = member?.id ? dataCache.get<SavingsTransaction[]>(`savings:member:${member.id}`) : undefined;
  const [transactions, setTransactions] = useState<SavingsTransaction[]>(cachedSavings || []);
  const [loading, setLoading] = useState(!cachedSavings && Boolean(member?.id));
  const [filterType, setFilterType] = useState<'all' | 'pokok' | 'wajib' | 'sukarela'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [filterType]);

  useEffect(() => {
    let isMounted = true;
    async function loadSavings() {
      if (member?.id) {
        if (!dataCache.get(`savings:member:${member.id}`)) {
          setLoading(true);
        }
        try {
          const data = await savingsService.getSavingsByMemberId(member.id);
          if (isMounted) setTransactions(data);
        } catch (err) {
          console.error('Error loading savings history:', err);
        } finally {
          if (isMounted) setLoading(false);
        }
      } else {
        setLoading(false);
      }
    }
    loadSavings();
    return () => {
      isMounted = false;
    };
  }, [member?.id]);

  if (loading) {
    return <LoadingState message="Memuat riwayat transaksi simpanan..." />;
  }

  const filteredTransactions = transactions.filter((tx) => {
    if (filterType === 'all') return true;
    return tx.jenis === filterType;
  });

  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const totalFiltered = filteredTransactions.reduce((acc, curr) => acc + (Number(curr.nominal) || 0), 0);

  const filterLabel =
    filterType === 'all'
      ? 'Semua Jenis'
      : filterType === 'pokok'
      ? 'Simpanan Pokok'
      : filterType === 'wajib'
      ? 'Simpanan Wajib'
      : 'Simpanan Sukarela';

  return (
    <div className="space-y-6">
      {/* Header & Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2937]">Riwayat Simpanan</h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Catatan transaksi simpanan resmi untuk Nomor Anggota{' '}
            <span className="font-mono font-semibold text-[#1F2937]">{member?.nomor_anggota || '-'}</span>
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 bg-white p-1 rounded-full border border-[#E5E7EB] shadow-xs">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'pokok', label: 'Pokok' },
            { id: 'wajib', label: 'Wajib' },
            { id: 'sukarela', label: 'Sukarela' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id as any)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                filterType === tab.id
                  ? 'bg-[#C8102E] text-white'
                  : 'text-[#6B7280] hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Total Simpanan Highlight Card */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] border-l-4 border-l-[#C8102E] p-5 shadow-xs flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-[#FDEAEC] text-[#C8102E] flex items-center justify-center shrink-0">
          <Wallet className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs font-medium text-[#6B7280]">Total Simpanan ({filterLabel})</p>
          <p className="text-2xl font-bold text-[#1F2937] mt-0.5">{formatRupiah(totalFiltered)}</p>
        </div>
      </div>

      {/* Daftar Transaksi Table */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E7EB]">
          <h2 className="text-sm font-bold text-[#1F2937]">
            Daftar Transaksi ({filteredTransactions.length} transaksi ditemukan)
          </h2>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#6B7280]">
            Belum ada catatan transaksi simpanan untuk filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider bg-gray-50/70">
                  <th className="py-3.5 px-6">No. Referensi</th>
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4">Jenis Simpanan</th>
                  <th className="py-3.5 px-4">Nominal</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {paginatedTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-4 px-6 font-mono text-xs font-semibold text-[#1F2937]">
                      {tx.id.toUpperCase()}
                    </td>
                    <td className="py-4 px-4 text-xs text-[#6B7280]">
                      {formatIndonesianDate(tx.tanggal_transaksi)}
                    </td>
                    <td className="py-4 px-4 font-medium text-[#1F2937] capitalize">
                      Simpanan {tx.jenis}
                    </td>
                    <td className="py-4 px-4 font-bold text-[#1F2937]">{formatRupiah(tx.nominal)}</td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0369A1]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0369A1]" />
                        {tx.jenis === 'pokok' ? 'Lunas' : 'Terverifikasi'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-xs text-[#6B7280]">{tx.keterangan || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              currentPage={currentPage}
              totalItems={filteredTransactions.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
