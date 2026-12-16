import { supabase, isConfigured } from './supabase';
import { Member, Profile, MemberStatus } from '../types';
import { dataCache } from '../utils/dataCache';

const MOCK_STORAGE_KEY = 'simkopdes_local_store';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (val?: string | null) => Boolean(val && UUID_REGEX.test(val));

function isDemoSessionActive(): boolean {
  const store = getLocalStore();
  const uid = store?.activeSession?.user?.id;
  return Boolean(uid && !isUuid(uid));
}

function getLocalStore() {
  const data = localStorage.getItem(MOCK_STORAGE_KEY);
  if (!data) return { users: [], profiles: [], members: [], savings: [], activeSession: null };
  try {
    return JSON.parse(data);
  } catch {
    return { users: [], profiles: [], members: [], savings: [], activeSession: null };
  }
}

function saveLocalStore(store: unknown) {
  localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(store));
}

export const memberService = {
  /**
   * Get member profile by profile_id
   */
  async getMemberByProfileId(profileId: string, force = false): Promise<Member | null> {
    if (!profileId) return null;

    return dataCache.fetch(`member:profile:${profileId}`, async () => {
      if (isConfigured && isUuid(profileId)) {
        try {
          const { data, error } = await supabase
            .from('members')
            .select('*, profile:profiles(*)')
            .eq('profile_id', profileId)
            .maybeSingle();

          if (error) {
            console.error('Error fetching member:', error);
            return null;
          }
          return data;
        } catch {
          return null;
        }
      }

      const store = getLocalStore();
      const mem = store.members.find((m: any) => m.profile_id === profileId);
      if (!mem) return null;
      const prof = store.profiles.find((p: any) => p.id === profileId);
      return { ...mem, profile: prof };
    }, { force });
  },

  /**
   * Get all members (Protected for Pengurus, AC-025, AC-027)
   */
  async getAllMembers(force = false): Promise<Member[]> {
    return dataCache.fetch('members:all', async () => {
      if (isConfigured && !isDemoSessionActive()) {
        try {
          const { data, error } = await supabase
            .from('members')
            .select('*, profile:profiles(*)')
            .order('tanggal_daftar', { ascending: false });

          if (error) {
            return [];
          }
          return data || [];
        } catch {
          return [];
        }
      }

      const store = getLocalStore();
      return store.members.map((m: any) => {
        const prof = store.profiles.find((p: any) => p.id === m.profile_id);
        return { ...m, profile: prof };
      });
    }, { force });
  },

  /**
   * Update member status by Pengurus (AC-028)
   */
  async updateMemberStatus(memberId: string, status: MemberStatus): Promise<{ success: boolean; error: string | null }> {
    if (isConfigured && isUuid(memberId)) {
      try {
        const { error } = await supabase
          .from('members')
          .update({ status })
          .eq('id', memberId);

        if (error) return { success: false, error: error.message };
        dataCache.invalidate('members:all');
        dataCache.invalidate('member:profile:');
        return { success: true, error: null };
      } catch (err: any) {
        return { success: false, error: err.message || 'Gagal mengubah status anggota.' };
      }
    }

    const store = getLocalStore();
    const memIndex = store.members.findIndex((m: any) => m.id === memberId);
    if (memIndex === -1) {
      return { success: false, error: 'Data anggota tidak ditemukan.' };
    }

    store.members[memIndex].status = status;
    saveLocalStore(store);
    dataCache.invalidate('members:all');
    dataCache.invalidate('member:profile:');
    return { success: true, error: null };
  },

  /**
   * Update member profile and address
   */
  async updateProfile(
    profileId: string,
    data: { nama?: string; no_hp?: string; alamat?: string; memberId?: string }
  ): Promise<{ success: boolean; error: string | null }> {
    const { nama, no_hp, alamat, memberId } = data;

    if (isConfigured && isUuid(profileId)) {
      try {
        if (nama !== undefined || no_hp !== undefined) {
          const profileUpdate: Record<string, any> = { updated_at: new Date().toISOString() };
          if (nama !== undefined) profileUpdate.nama = nama;
          if (no_hp !== undefined) profileUpdate.no_hp = no_hp;

          const { error: profError } = await supabase
            .from('profiles')
            .update(profileUpdate)
            .eq('id', profileId);

          if (profError) return { success: false, error: profError.message };
        }

        if (alamat !== undefined) {
          const query = memberId
            ? supabase.from('members').update({ alamat }).eq('id', memberId)
            : supabase.from('members').update({ alamat }).eq('profile_id', profileId);

          const { error: memError } = await query;
          if (memError) return { success: false, error: memError.message };
        }

        dataCache.invalidate('members:all');
        dataCache.invalidate(`member:profile:${profileId}`);
        return { success: true, error: null };
      } catch (err: any) {
        return { success: false, error: err.message || 'Gagal memperbarui profil.' };
      }
    }

    const store = getLocalStore();
    const profIndex = store.profiles.findIndex((p: any) => p.id === profileId);
    if (profIndex !== -1) {
      store.profiles[profIndex] = {
        ...store.profiles[profIndex],
        ...(nama !== undefined ? { nama } : {}),
        ...(no_hp !== undefined ? { no_hp } : {}),
        updated_at: new Date().toISOString(),
      };
    }

    if (alamat !== undefined) {
      const memIndex = store.members.findIndex((m: any) =>
        memberId ? m.id === memberId : m.profile_id === profileId
      );
      if (memIndex !== -1) {
        store.members[memIndex].alamat = alamat;
      }
      if (store.activeSession?.member) {
        store.activeSession.member.alamat = alamat;
      }
    }

    if (store.activeSession?.profile && profIndex !== -1) {
      store.activeSession.profile = { ...store.profiles[profIndex] };
    }

    saveLocalStore(store);
    dataCache.invalidate('members:all');
    dataCache.invalidate(`member:profile:${profileId}`);
    return { success: true, error: null };
  },

  /**
   * Get a single member by member.id (used in MemberDetailPage)
   */
  async getMemberById(memberId: string, force = false): Promise<Member | null> {
    if (!memberId) return null;
    const all = await this.getAllMembers(force);
    return all.find((m) => m.id === memberId) || null;
  },

  /**
   * Create a new member manually by Pengurus
   */
  async createMemberByAdmin(params: {
    nama: string;
    nik: string;
    no_hp: string;
    alamat: string;
    domisili_desa?: string;
    pekerjaan?: string;
    status?: MemberStatus;
  }): Promise<{ success: boolean; member?: Member; error?: string }> {
    if (!params.nama.trim()) return { success: false, error: 'Nama lengkap wajib diisi.' };
    if (!/^\d{16}$/.test(params.nik)) return { success: false, error: 'NIK harus tepat 16 digit angka.' };
    if (!params.alamat.trim()) return { success: false, error: 'Alamat wajib diisi.' };

    const now = new Date().toISOString();
    const userId = `usr-${Date.now()}`;
    const nomorAnggota = `KDKMP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const newProfile: Profile = {
      id: userId,
      nama: params.nama.trim(),
      no_hp: params.no_hp.trim(),
      role: 'anggota',
      created_at: now,
      updated_at: now,
    };

    const newMember: Member = {
      id: `mem-${Date.now()}`,
      profile_id: userId,
      nomor_anggota: nomorAnggota,
      nik: params.nik.trim(),
      alamat: params.alamat.trim(),
      domisili_desa: params.domisili_desa || 'Desa Mandiri',
      pekerjaan: params.pekerjaan?.trim() || '-',
      status: params.status || 'pending',
      tanggal_daftar: now,
      profile: newProfile,
    };

    const store = getLocalStore();
    store.profiles = store.profiles || [];
    store.members = store.members || [];
    store.profiles.push(newProfile);
    store.members.unshift(newMember);
    saveLocalStore(store);

    dataCache.invalidate('members:all');
    return { success: true, member: newMember };
  },

  /**
   * Get member counts by status (for Pengurus dashboard, AC-026)
   */
  async getMemberCounts(): Promise<{ total: number; pending: number; aktif: number; nonaktif: number }> {
    const members = await this.getAllMembers();
    return {
      total: members.length,
      pending: members.filter(m => m.status === 'pending').length,
      aktif: members.filter(m => m.status === 'aktif').length,
      nonaktif: members.filter(m => m.status === 'nonaktif').length,
    };
  },
};
