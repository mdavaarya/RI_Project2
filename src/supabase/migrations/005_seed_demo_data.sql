-- ==============================================================================
-- SIMKOPDES - Seed Data & Schema Extension v1.2.0
-- Jalankan di Supabase Dashboard > SQL Editor > New query > Run
-- ==============================================================================

-- Pastikan ekstensi pgcrypto tersedia untuk hashing password auth.users
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 1. Pastikan kolom tambahan pada tabel members tersedia
ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS domisili_desa TEXT DEFAULT 'Desa Sukamaju',
  ADD COLUMN IF NOT EXISTS pekerjaan TEXT DEFAULT 'Petani / Wiraswasta',
  ADD COLUMN IF NOT EXISTS ktp_verified BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS ktp_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS face_match_score NUMERIC(5,2) DEFAULT 98.5;

-- 2. Pastikan tabel shopping_transactions tersedia
CREATE TABLE IF NOT EXISTS public.shopping_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    no_struk TEXT UNIQUE NOT NULL,
    member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
    nama_anggota TEXT NOT NULL,
    nomor_anggota TEXT NOT NULL,
    tanggal TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    item_kategori TEXT NOT NULL,
    total_belanja NUMERIC(14,2) NOT NULL CHECK (total_belanja > 0),
    poin_shu INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'selesai' CHECK (status IN ('selesai', 'diproses', 'dibatalkan')),
    catatan TEXT
);

ALTER TABLE public.shopping_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view own shopping transactions" ON public.shopping_transactions;
CREATE POLICY "Members can view own shopping transactions"
ON public.shopping_transactions FOR SELECT
USING (
    member_id IN (SELECT id FROM public.members WHERE profile_id = auth.uid())
    OR public.is_pengurus()
);

DROP POLICY IF EXISTS "Only pengurus can manage shopping transactions" ON public.shopping_transactions;
CREATE POLICY "Only pengurus can manage shopping transactions"
ON public.shopping_transactions FOR ALL
USING (public.is_pengurus())
WITH CHECK (public.is_pengurus());

-- 3. Seed Auth Users, Profiles, Members, Savings, Shopping, Requests, & Helpdesk
DO $$
DECLARE
  v_admin_uid UUID := '11111111-1111-1111-1111-111111111101';
  v_budi_uid  UUID := '11111111-1111-1111-1111-111111111102';
  v_siti_uid  UUID := '11111111-1111-1111-1111-111111111103';
  v_dewi_uid  UUID := '11111111-1111-1111-1111-111111111104';
  v_ahmad_uid UUID := '11111111-1111-1111-1111-111111111105';
  v_rina_uid  UUID := '11111111-1111-1111-1111-111111111106';

  v_budi_mem  UUID := '22222222-2222-2222-2222-222222222202';
  v_siti_mem  UUID := '22222222-2222-2222-2222-222222222203';
  v_dewi_mem  UUID := '22222222-2222-2222-2222-222222222204';
  v_ahmad_mem UUID := '22222222-2222-2222-2222-222222222205';
  v_rina_mem  UUID := '22222222-2222-2222-2222-222222222206';

  v_tkt_1     UUID := '33333333-3333-3333-3333-333333333301';
  v_tkt_2     UUID := '33333333-3333-3333-3333-333333333302';
  v_pw_hash   TEXT := extensions.crypt('password123', extensions.gen_salt('bf'));
BEGIN
  -- A. Insert ke auth.users (password semua akun seed: password123)
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
  ) VALUES
    (v_admin_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@simkopdes.id', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"nama":"Bapak Hartono (Pengurus Koperasi)"}', NOW(), NOW(), '', '', '', ''),
    (v_budi_uid,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'anggota@simkopdes.id', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"nama":"Budi Santoso"}', NOW(), NOW(), '', '', '', ''),
    (v_siti_uid,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'siti.aminah@simkopdes.id', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"nama":"Siti Aminah"}', NOW(), NOW(), '', '', '', ''),
    (v_dewi_uid,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'dewi.lestari@simkopdes.id', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"nama":"Dewi Lestari"}', NOW(), NOW(), '', '', '', ''),
    (v_ahmad_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ahmad.fauzi@simkopdes.id', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"nama":"Ahmad Fauzi"}', NOW(), NOW(), '', '', '', ''),
    (v_rina_uid,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rina.kusuma@simkopdes.id', v_pw_hash, NOW(), '{"provider":"email","providers":["email"]}', '{"nama":"Rina Kusuma"}', NOW(), NOW(), '', '', '', '')
  ON CONFLICT (id) DO NOTHING;

  -- B. Upsert public.profiles
  INSERT INTO public.profiles (id, role, nama, no_hp) VALUES
    (v_admin_uid, 'pengurus', 'Bapak Hartono (Pengurus Koperasi)', '081122334455'),
    (v_budi_uid,  'anggota',  'Budi Santoso', '081234567890'),
    (v_siti_uid,  'anggota',  'Siti Aminah',  '081298765432'),
    (v_dewi_uid,  'anggota',  'Dewi Lestari', '081355667788'),
    (v_ahmad_uid, 'anggota',  'Ahmad Fauzi',  '081544332211'),
    (v_rina_uid,  'anggota',  'Rina Kusuma',  '081766554433')
  ON CONFLICT (id) DO UPDATE SET
    role = EXCLUDED.role,
    nama = EXCLUDED.nama,
    no_hp = EXCLUDED.no_hp;

  -- C. Insert public.members
  INSERT INTO public.members (id, profile_id, nomor_anggota, nik, alamat, domisili_desa, pekerjaan, ktp_verified, ktp_verified_at, face_match_score, status, tanggal_daftar) VALUES
    (v_budi_mem,  v_budi_uid,  'KDKMP-2024-147', '3201142005900001', 'Jl. Merdeka No. 12, RT 02/RW 01, Desa Mandiri', 'Desa Sukamaju', 'Petani / Wiraswasta', TRUE, NOW() - INTERVAL '30 days', 98.5, 'aktif',    NOW() - INTERVAL '30 days'),
    (v_siti_mem,  v_siti_uid,  'KDKMP-2024-148', '3201142005900002', 'Dusun Sukamaju RT 03/RW 02, Desa Sukamaju', 'Desa Sukamaju', 'Pedagang Sembako', FALSE, NULL, 96.2, 'pending',  NOW() - INTERVAL '1 day'),
    (v_dewi_mem,  v_dewi_uid,  'KDKMP-2024-146', '3201142005900003', 'Jl. Melati No. 8, Desa Sukamakmur', 'Desa Sukamakmur', 'Ibu Rumah Tangga', FALSE, NULL, 97.1, 'pending',  NOW() - INTERVAL '2 days'),
    (v_ahmad_mem, v_ahmad_uid, 'KDKMP-2024-145', '3201142005900004', 'Dusun Karanganyar RT 01/RW 04', 'Desa Karanganyar', 'Peternak', TRUE, NOW() - INTERVAL '45 days', 99.0, 'aktif',    NOW() - INTERVAL '45 days'),
    (v_rina_mem,  v_rina_uid,  'KDKMP-2024-144', '3201142005900005', 'Jl. Kenanga No. 5, Desa Wanasari', 'Desa Wanasari', 'Penjahit', TRUE, NOW() - INTERVAL '60 days', 95.8, 'nonaktif', NOW() - INTERVAL '60 days')
  ON CONFLICT (profile_id) DO NOTHING;

  -- D. Insert public.savings (Simpanan Budi Santoso)
  INSERT INTO public.savings (member_id, jenis, nominal, tanggal_transaksi, keterangan) VALUES
    (v_budi_mem, 'pokok',    100000,  NOW() - INTERVAL '30 days', 'Simpanan awal keanggotaan'),
    (v_budi_mem, 'wajib',    50000,   NOW() - INTERVAL '25 days', 'Setoran Simpanan Wajib bulan lalu'),
    (v_budi_mem, 'sukarela', 1250000, NOW() - INTERVAL '10 days', 'Setoran tunai di kasir'),
    (v_budi_mem, 'wajib',    550000,  NOW() - INTERVAL '3 days',  'Akumulasi iuran simpanan wajib')
  ON CONFLICT DO NOTHING;

  -- E. Insert public.shopping_transactions
  INSERT INTO public.shopping_transactions (no_struk, member_id, nama_anggota, nomor_anggota, tanggal, item_kategori, total_belanja, poin_shu, status, catatan) VALUES
    ('STR-20240514-001', v_budi_mem,  'Budi Santoso', 'KDKMP-2024-147', NOW() - INTERVAL '1 day',  'Sembako & Kebutuhan Pokok', 245000, 24, 'selesai', 'Beras Premium 5kg, Minyak Goreng 2L, Gula Pasir 1kg'),
    ('STR-20240510-014', v_budi_mem,  'Budi Santoso', 'KDKMP-2024-147', NOW() - INTERVAL '4 days', 'Pupuk & Sarana Pertanian',  480000, 48, 'diproses', 'Pupuk NPK 2 karung'),
    ('STR-20240502-008', v_budi_mem,  'Budi Santoso', 'KDKMP-2024-147', NOW() - INTERVAL '12 days','Kebutuhan Rumah Tangga',     185000, 18, 'selesai', 'Perlengkapan kebersihan rumah'),
    ('STR-20240514-002', v_siti_mem,  'Siti Aminah',  'KDKMP-2024-148', NOW() - INTERVAL '1 day',  'Produk Pertanian & Pupuk',  380000, 38, 'diproses', 'Benih padi unggul'),
    ('STR-20240513-089', v_ahmad_mem, 'Ahmad Fauzi',  'KDKMP-2024-145', NOW() - INTERVAL '2 days', 'Alat Tulis & Perlengkapan', 95500,  9,  'selesai', 'Alat tulis kantor'),
    ('STR-20240512-064', v_dewi_mem,  'Dewi Lestari', 'KDKMP-2024-146', NOW() - INTERVAL '3 days', 'Kebutuhan Rumah Tangga',     150000, 15, 'dibatalkan', 'Dibatalkan atas permintaan anggota')
  ON CONFLICT (no_struk) DO NOTHING;

  -- F. Insert public.domisili_transfer_requests & account_deletion_requests
  INSERT INTO public.domisili_transfer_requests (member_id, nama_anggota, nomor_anggota, desa_asal, desa_tujuan, alasan, status, tanggal_pengajuan) VALUES
    (v_budi_mem,  'Budi Santoso', 'KDKMP-2024-147', 'Desa Sukamaju',   'Desa Sukamakmur', 'Pindah tempat tinggal sementara mengikuti pekerjaan', 'menunggu',  NOW() - INTERVAL '2 days'),
    (v_ahmad_mem, 'Ahmad Fauzi',  'KDKMP-2024-145', 'Desa Mekarjaya',  'Desa Karanganyar', 'Menetap bersama keluarga di Karanganyar',            'disetujui', NOW() - INTERVAL '10 days')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.account_deletion_requests (member_id, nama_anggota, nomor_anggota, alasan, status, tanggal_pengajuan) VALUES
    (v_rina_mem, 'Rina Kusuma', 'KDKMP-2024-144', 'Pindah keluar daerah / tidak aktif berdomisili di desa', 'menunggu', NOW() - INTERVAL '1 day')
  ON CONFLICT DO NOTHING;

  -- G. Insert public.helpdesk_tickets & helpdesk_messages
  INSERT INTO public.helpdesk_tickets (id, member_id, nama_pengadu, nomor_anggota, judul, kategori, status, tanggal_buat, updated_at) VALUES
    (v_tkt_1, v_budi_mem,  'Budi Santoso', 'KDKMP-2024-147', 'Konfirmasi pencatatan setoran simpanan sukarela', 'Simpanan', 'ditangani', NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 hour'),
    (v_tkt_2, v_ahmad_mem, 'Ahmad Fauzi',  'KDKMP-2024-145', 'Pertanyaan pencairan poin SHU tahunan',            'Layanan',  'selesai',   NOW() - INTERVAL '5 days', NOW() - INTERVAL '3 days')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.helpdesk_messages (ticket_id, sender_role, sender_name, message, tanggal_kirim) VALUES
    (v_tkt_1, 'anggota',  'Budi Santoso', 'Selamat pagi Pak Hartono, saya sudah melakukan transfer simpanan sukarela namun statusnya masih menunggu konfirmasi.', NOW() - INTERVAL '2 days'),
    (v_tkt_1, 'pengurus', 'Bapak Hartono (Pengurus Koperasi)', 'Selamat pagi Pak Budi. Terima kasih sudah menghubungi kami. Mohon informasikan jam transfer agar kami cek di mutasi rekening koperasi.', NOW() - INTERVAL '1 day'),
    (v_tkt_2, 'anggota',  'Ahmad Fauzi', 'Pak, kapan pembagian poin SHU tahunan dilaksanakan?', NOW() - INTERVAL '5 days'),
    (v_tkt_2, 'pengurus', 'Bapak Hartono (Pengurus Koperasi)', 'Pembagian SHU dilaksanakan setelah Rapat Anggota Tahunan (RAT) di akhir tahun buku ya Pak.', NOW() - INTERVAL '3 days')
  ON CONFLICT DO NOTHING;
END $$;
