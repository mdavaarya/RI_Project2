import { supabase, isConfigured } from './supabase';
import { ShoppingTransaction, ShoppingStatus } from '../types';
import { dataCache } from '../utils/dataCache';

const SHOPPING_KEY = 'simkopdes_shopping_transactions';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isDemoSessionActive(): boolean {
  try {
    const raw = localStorage.getItem('simkopdes_local_store');
    if (!raw) return false;
    const store = JSON.parse(raw);
    const uid = store?.activeSession?.user?.id;
    return Boolean(uid && !UUID_REGEX.test(uid));
  } catch {
    return false;
  }
}

function getLocalShopping(): ShoppingTransaction[] {
  const raw = localStorage.getItem(SHOPPING_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveLocalShopping(items: ShoppingTransaction[]): void {
  localStorage.setItem(SHOPPING_KEY, JSON.stringify(items));
}

export const shoppingService = {
  /**
   * Get all shopping transactions
   */
  async getAllTransactions(force = false): Promise<ShoppingTransaction[]> {
    return dataCache.fetch(
      'shopping:all',
      async () => {
        if (isConfigured && !isDemoSessionActive()) {
          try {
            const { data, error } = await supabase
              .from('shopping_transactions')
              .select('*')
              .order('tanggal', { ascending: false });

            if (!error && data) {
              return data as ShoppingTransaction[];
            }
          } catch {
            // Fall back to local store
          }
        }
        return getLocalShopping();
      },
      { force }
    );
  },

  /**
   * Get shopping transactions for a specific member
   */
  async getTransactionsByMemberId(memberId: string, force = false): Promise<ShoppingTransaction[]> {
    if (!memberId) return [];
    const all = await this.getAllTransactions(force);
    return all.filter((tx) => tx.member_id === memberId);
  },

  /**
   * Record a new shopping transaction
   */
  async createTransaction(params: {
    member_id: string;
    nama_anggota: string;
    nomor_anggota: string;
    item_kategori: string;
    total_belanja: number;
    status?: ShoppingStatus;
    catatan?: string;
  }): Promise<{ success: boolean; data?: ShoppingTransaction; error?: string }> {
    if (!params.item_kategori.trim()) {
      return { success: false, error: 'Item/kategori belanja wajib diisi.' };
    }
    if (params.total_belanja <= 0) {
      return { success: false, error: 'Total belanja harus lebih dari 0.' };
    }

    const now = new Date();
    const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const randPart = String(Math.floor(100 + Math.random() * 900));
    const noStruk = `STR-${datePart}-${randPart}`;
    const poinShu = Math.floor(params.total_belanja / 10000);

    if (isConfigured && !isDemoSessionActive()) {
      try {
        const { data, error } = await supabase
          .from('shopping_transactions')
          .insert({
            no_struk: noStruk,
            member_id: params.member_id,
            nama_anggota: params.nama_anggota,
            nomor_anggota: params.nomor_anggota,
            tanggal: now.toISOString(),
            item_kategori: params.item_kategori.trim(),
            total_belanja: params.total_belanja,
            poin_shu: poinShu,
            status: params.status || 'selesai',
            catatan: params.catatan?.trim() || null,
          })
          .select()
          .single();

        if (!error && data) {
          dataCache.invalidate('shopping:all');
          return { success: true, data: data as ShoppingTransaction };
        }
      } catch {
        // Fall through to local store
      }
    }

    const newTx: ShoppingTransaction = {
      id: `shp-${Date.now()}`,
      no_struk: noStruk,
      member_id: params.member_id,
      nama_anggota: params.nama_anggota,
      nomor_anggota: params.nomor_anggota,
      tanggal: now.toISOString(),
      item_kategori: params.item_kategori.trim(),
      total_belanja: params.total_belanja,
      poin_shu: poinShu,
      status: params.status || 'selesai',
      catatan: params.catatan?.trim() || undefined,
    };

    const items = getLocalShopping();
    items.unshift(newTx);
    saveLocalShopping(items);
    dataCache.invalidate('shopping:all');

    return { success: true, data: newTx };
  },
};
