-- ==============================================================================
-- SIMKOPDES - Seed Data Lengkap (50+ Anggota & Data Variatif Multi-Bulan)
-- Jalankan di Supabase Dashboard > SQL Editor > New query > Run
-- Password default untuk semua akun seed: password123
-- ==============================================================================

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

-- 3. Generate 1 Pengurus + 51 Anggota (Total 52 Akun) beserta seluruh data fitur variatif
DO $$
DECLARE
  v_admin_uid UUID := '11111111-1111-1111-1111-111111110000';
  v_pw_hash   TEXT := extensions.crypt('password123', extensions.gen_salt('bf'));

  v_names TEXT[] := ARRAY[
    'Budi Santoso', 'Siti Aminah', 'Dewi Lestari', 'Ahmad Fauzi', 'Rina Kusuma',
    'Hendra Wijaya', 'Sri Wahyuni', 'Agus Pratama', 'Nurul Hidayah', 'Bambang Susilo',
    'Kartini Putri', 'Joko Widodo', 'Agus Setiawan', 'Eko Prasetyo', 'Fitriani Rahma',
    'Dian Permata', 'Rizky Ramadhan', 'Indah Cahyani', 'Wahyu Hidayat', 'Lestari Ningsih',
    'Slamet Riyadi', 'Yulianti Astuti', 'Fajar Nugroho', 'Ratna Sari', 'Taufik Hidayat',
    'Maya Puspita', 'Andi Saputra', 'Sari Wulandari', 'Arif Rahman', 'Nadia Putri',
    'Bayu Segara', 'Kurniawati Dewi', 'Teguh Santoso', 'Anisa Fitria', 'Reza Pahlevi',
    'Putri Handayani', 'Dedi Kurniawan', 'Wulan Dari', 'Hadi Susanto', 'Melati Kusuma',
    'Irfan Hakim', 'Rini Anggraini', 'Bagus Pratama', 'Sinta Maharani', 'Yusuf Mansur',
    'Tina Agustina', 'Galih Permana', 'Desi Ratnasari', 'Lukman Hakim', 'Citra Kirana',
    'Hasan Basri'
  ];

  v_desas TEXT[] := ARRAY[
    'Desa Sukamaju', 'Desa Sukamakmur', 'Desa Karanganyar',
    'Desa Wanasari', 'Desa Mekarjaya', 'Desa Tanjungwangi'
  ];

  v_jobs TEXT[] := ARRAY[
    'Petani / Wiraswasta', 'Pedagang Sembako', 'Peternak', 'Pengrajin Bambu',
    'Ibu Rumah Tangga', 'Guru Honorer', 'Penjahit', 'Montir Bengkel', 'Nelayan'
  ];

  v_items TEXT[] := ARRAY[
    'Sembako & Kebutuhan Pokok', 'Pupuk & Sarana Pertanian', 'Kebutuhan Rumah Tangga',
    'Alat Tulis & Perlengkapan', 'Pakan Ternak & Perikanan', 'Beras & Minyak Goreng',
    'Produk UMKM Desa', 'Bibit Tanaman Unggul'
  ];

  v_tkt_categories TEXT[] := ARRAY['Akun', 'Simpanan', 'Domisili', 'Layanan', 'Lainnya'];
  v_tkt_titles TEXT[] := ARRAY[
    'Konfirmasi pencatatan setoran simpanan sukarela',
    'Kendala verifikasi KTP saat pembaruan data',
    'Pertanyaan pencairan poin SHU tahunan',
    'Perubahan nomor HP terdaftar pada profil',
    'Permintaan cetak ulang bukti simpanan pokok',
    'Konsultasi syarat pindah domisili antar unit desa',
    'Kendala akses riwayat transaksi belanja bulan lalu',
    'Pertanyaan jadwal rapat anggota tahunan (RAT)',
    'Laporan selisih nominal pada struk belanja',
    'Bantuan aktivasi akun anggota baru'
  ];

  i INT;
  v_uid UUID;
  v_existing_uid UUID;
  v_mem_id UUID;
  v_email TEXT;
  v_nama TEXT;
  v_no_ang TEXT;
  v_nik TEXT;
  v_hp TEXT;
  v_desa TEXT;
  v_job TEXT;
  v_status TEXT;
  v_ktp_ok BOOLEAN;
  v_reg_date TIMESTAMPTZ;
  v_days_ago INT;
  v_tkt_id UUID;
  v_tkt_status TEXT;
  v_shop_status TEXT;
  v_shop_amt NUMERIC;
  v_struk TEXT;
BEGIN
  -- A. Admin / Pengurus Utama (aman jika email sudah ada di auth.users)
  SELECT id INTO v_existing_uid FROM auth.users WHERE email = 'admin@simkopdes.id' LIMIT 1;
  IF v_existing_uid IS NOT NULL THEN
    v_admin_uid := v_existing_uid;
  ELSE
    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
    ) VALUES (
      v_admin_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'admin@simkopdes.id', v_pw_hash, NOW(),
      '{"provider":"email","providers":["email"]}', '{"nama":"Bapak Hartono (Pengurus Koperasi)"}',
      NOW() - INTERVAL '180 days', NOW(), '', '', '', ''
    ) ON CONFLICT (id) DO NOTHING;
  END IF;

  INSERT INTO public.profiles (id, role, nama, no_hp)
  VALUES (v_admin_uid, 'pengurus', 'Bapak Hartono (Pengurus Koperasi)', '081122334455')
  ON CONFLICT (id) DO UPDATE SET role = 'pengurus', nama = EXCLUDED.nama, no_hp = EXCLUDED.no_hp;

  -- B. Loop 51 Anggota dengan tanggal variatif 6 bulan terakhir (0 s/d 175 hari lalu)
  FOR i IN 1..array_length(v_names, 1) LOOP
    v_uid    := ('11111111-1111-1111-1111-' || LPAD(i::TEXT, 12, '0'))::UUID;
    v_mem_id := ('22222222-2222-2222-2222-' || LPAD(i::TEXT, 12, '0'))::UUID;
    v_nama   := v_names[i];
    v_email  := CASE WHEN i = 1 THEN 'anggota@simkopdes.id' ELSE 'anggota' || LPAD(i::TEXT, 2, '0') || '@simkopdes.id' END;
    v_no_ang := 'KDKMP-2024-' || (100 + i)::TEXT;
    v_nik    := '320114200590' || LPAD(i::TEXT, 4, '0');
    v_hp     := '0812' || LPAD((34560000 + i * 137)::TEXT, 8, '0');
    v_desa   := v_desas[1 + (i % array_length(v_desas, 1))];
    v_job    := v_jobs[1 + (i % array_length(v_jobs, 1))];

    -- Variasi status: ~38 aktif, ~8 pending, ~5 nonaktif
    IF i IN (2, 3, 11, 18, 25, 33, 41, 49) THEN
      v_status := 'pending';
      v_ktp_ok := FALSE;
    ELSIF i IN (5, 19, 29, 39, 47) THEN
      v_status := 'nonaktif';
      v_ktp_ok := TRUE;
    ELSE
      v_status := 'aktif';
      v_ktp_ok := TRUE;
    END IF;

    -- Sebar tanggal pendaftaran variatif di 6 bulan terakhir (bulan ini s/d 5 bulan lalu)
    v_days_ago := CASE
      WHEN i <= 12 THEN (i % 15)                       -- Bulan ini (12 anggota)
      WHEN i <= 24 THEN 30 + ((i * 2) % 25)            -- 1 bulan lalu (12 anggota)
      WHEN i <= 32 THEN 60 + ((i * 3) % 25)            -- 2 bulan lalu (8 anggota)
      WHEN i <= 40 THEN 90 + ((i * 5) % 25)            -- 3 bulan lalu (8 anggota)
      WHEN i <= 46 THEN 120 + ((i * 7) % 25)           -- 4 bulan lalu (6 anggota)
      ELSE 150 + ((i * 3) % 25)                        -- 5 bulan lalu (5 anggota)
    END;
    v_reg_date := NOW() - (v_days_ago || ' days')::INTERVAL;

    SELECT id INTO v_existing_uid FROM auth.users WHERE email = v_email LIMIT 1;
    IF v_existing_uid IS NOT NULL THEN
      v_uid := v_existing_uid;
    ELSE
      INSERT INTO auth.users (
        id, instance_id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change
      ) VALUES (
        v_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        v_email, v_pw_hash, v_reg_date,
        '{"provider":"email","providers":["email"]}', jsonb_build_object('nama', v_nama),
        v_reg_date, v_reg_date, '', '', '', ''
      ) ON CONFLICT (id) DO NOTHING;
    END IF;

    INSERT INTO public.profiles (id, role, nama, no_hp, created_at, updated_at)
    VALUES (v_uid, 'anggota', v_nama, v_hp, v_reg_date, v_reg_date)
    ON CONFLICT (id) DO UPDATE SET nama = EXCLUDED.nama, no_hp = EXCLUDED.no_hp;

    INSERT INTO public.members (
      id, profile_id, nomor_anggota, nik, alamat, domisili_desa, pekerjaan,
      ktp_verified, ktp_verified_at, face_match_score, status, tanggal_daftar
    ) VALUES (
      v_mem_id, v_uid, v_no_ang, v_nik,
      'Jl. Merdeka No. ' || (i * 3)::TEXT || ', RT 0' || ((i % 4) + 1)::TEXT || '/RW 0' || ((i % 3) + 1)::TEXT || ', ' || v_desa,
      v_desa, v_job, v_ktp_ok,
      CASE WHEN v_ktp_ok THEN v_reg_date + INTERVAL '1 day' ELSE NULL END,
      ROUND((95.0 + (i % 5) * 0.9)::NUMERIC, 1),
      v_status, v_reg_date
    ) ON CONFLICT (profile_id) DO NOTHING;

    -- C. Simpanan variatif untuk anggota aktif (tersebar di beberapa bulan)
    IF v_status = 'aktif' THEN
      INSERT INTO public.savings (member_id, jenis, nominal, tanggal_transaksi, keterangan)
      VALUES
        (v_mem_id, 'pokok', 100000, v_reg_date, 'Simpanan awal keanggotaan'),
        (v_mem_id, 'wajib', 50000 + ((i % 4) * 50000), v_reg_date + INTERVAL '15 days', 'Iuran simpanan wajib rutin'),
        (v_mem_id, 'sukarela', 150000 + ((i % 6) * 100000), NOW() - (((i * 4) % 45) || ' days')::INTERVAL, 'Setoran simpanan sukarela di kasir')
      ON CONFLICT DO NOTHING;

      -- Tambahan setoran wajib bulan berjalan untuk 15 anggota pertama
      IF i <= 15 THEN
        INSERT INTO public.savings (member_id, jenis, nominal, tanggal_transaksi, keterangan)
        VALUES (v_mem_id, 'wajib', 100000, NOW() - ((i % 10) || ' days')::INTERVAL, 'Setoran simpanan wajib bulan berjalan')
        ON CONFLICT DO NOTHING;
      END IF;
    END IF;

    -- D. Transaksi Belanja variatif (untuk 40 anggota, tersebar di berbagai bulan)
    IF i <= 40 THEN
      v_shop_amt := 75000 + ((i * 37500) % 450000);
      v_shop_status := CASE
        WHEN i % 9 = 0 THEN 'dibatalkan'
        WHEN i % 5 = 0 THEN 'diproses'
        ELSE 'selesai'
      END;
      v_struk := 'STR-2024-' || LPAD(i::TEXT, 4, '0');

      INSERT INTO public.shopping_transactions (
        no_struk, member_id, nama_anggota, nomor_anggota, tanggal, item_kategori, total_belanja, poin_shu, status, catatan
      ) VALUES (
        v_struk, v_mem_id, v_nama, v_no_ang,
        NOW() - (((i * 3) % 120) || ' days')::INTERVAL,
        v_items[1 + (i % array_length(v_items, 1))],
        v_shop_amt,
        FLOOR(v_shop_amt / 10000)::INT,
        v_shop_status,
        'Pembelian unit usaha koperasi ' || v_desa
      ) ON CONFLICT (no_struk) DO NOTHING;

      -- Tambah transaksi ekstra untuk Budi Santoso (anggota utama) agar riwayatnya kaya
      IF i = 1 THEN
        INSERT INTO public.shopping_transactions (no_struk, member_id, nama_anggota, nomor_anggota, tanggal, item_kategori, total_belanja, poin_shu, status, catatan) VALUES
          ('STR-2024-9001', v_mem_id, v_nama, v_no_ang, NOW() - INTERVAL '2 days',  'Sembako & Kebutuhan Pokok', 245000, 24, 'selesai',  'Beras Premium 5kg, Minyak Goreng 2L, Gula Pasir 1kg'),
          ('STR-2024-9002', v_mem_id, v_nama, v_no_ang, NOW() - INTERVAL '14 days', 'Pupuk & Sarana Pertanian',  480000, 48, 'diproses', 'Pupuk NPK 2 karung'),
          ('STR-2024-9003', v_mem_id, v_nama, v_no_ang, NOW() - INTERVAL '35 days', 'Kebutuhan Rumah Tangga',     185000, 18, 'selesai',  'Perlengkapan kebersihan rumah'),
          ('STR-2024-9004', v_mem_id, v_nama, v_no_ang, NOW() - INTERVAL '65 days', 'Beras & Minyak Goreng',     310000, 31, 'selesai',  'Beras 10kg & Minyak Goreng 4L'),
          ('STR-2024-9005', v_mem_id, v_nama, v_no_ang, NOW() - INTERVAL '95 days', 'Alat Tulis & Perlengkapan', 200000, 20, 'selesai',  'Perlengkapan sekolah & ATK')
        ON CONFLICT (no_struk) DO NOTHING;
      END IF;
    END IF;
  END LOOP;

  -- E. Permohonan Pindah Domisili (8 data variatif)
  INSERT INTO public.domisili_transfer_requests (member_id, nama_anggota, nomor_anggota, desa_asal, desa_tujuan, alasan, status, catatan_pengurus, tanggal_pengajuan) VALUES
    ('22222222-2222-2222-2222-000000000001'::UUID, 'Budi Santoso',    'KDKMP-2024-101', 'Desa Sukamaju',    'Desa Sukamakmur',  'Pindah tugas kerja sementara ke desa sebelah',       'menunggu',  NULL, NOW() - INTERVAL '1 day'),
    ('22222222-2222-2222-2222-000000000010'::UUID, 'Bambang Susilo',  'KDKMP-2024-110', 'Desa Wanasari',    'Desa Sukamaju',    'Mengikuti domisili keluarga baru',                   'menunggu',  NULL, NOW() - INTERVAL '2 days'),
    ('22222222-2222-2222-2222-000000000011'::UUID, 'Kartini Putri',   'KDKMP-2024-111', 'Desa Mekarjaya',   'Desa Sukamaju',    'Membuka usaha warung di dekat pasar desa',           'menunggu',  NULL, NOW() - INTERVAL '4 days'),
    ('22222222-2222-2222-2222-000000000004'::UUID, 'Ahmad Fauzi',     'KDKMP-2024-104', 'Desa Mekarjaya',   'Desa Karanganyar', 'Menetap bersama keluarga di Karanganyar',            'disetujui', 'Perpindahan domisili diverifikasi dan disetujui.', NOW() - INTERVAL '18 days'),
    ('22222222-2222-2222-2222-000000000012'::UUID, 'Joko Widodo',     'KDKMP-2024-112', 'Desa Tanjungwangi','Desa Sukamaju',    'Mutasi tempat tinggal sesuai KTP terbaru',           'disetujui', 'Berkas domisili lengkap dan valid.', NOW() - INTERVAL '32 days'),
    ('22222222-2222-2222-2222-000000000015'::UUID, 'Fitriani Rahma',  'KDKMP-2024-115', 'Desa Karanganyar', 'Desa Wanasari',    'Mengelola lahan pertanian keluarga',                 'disetujui', 'Disetujui pada rapat pengurus mingguan.', NOW() - INTERVAL '55 days'),
    ('22222222-2222-2222-2222-000000000020'::UUID, 'Lestari Ningsih', 'KDKMP-2024-120', 'Desa Sukamakmur',  'Desa Tanjungwangi','Belum melampirkan surat keterangan pindah RT/RW',    'ditolak',   'Ditolak: harap unggah surat pengantar RT/RW.', NOW() - INTERVAL '22 days'),
    ('22222222-2222-2222-2222-000000000024'::UUID, 'Ratna Sari',      'KDKMP-2024-124', 'Desa Sukamaju',    'Desa Mekarjaya',   'Ingin pindah unit koperasi',                         'ditolak',   'Masih terdapat transaksi belum selesai.', NOW() - INTERVAL '40 days')
  ON CONFLICT DO NOTHING;

  -- F. Permohonan Penghapusan Akun (5 data variatif)
  INSERT INTO public.account_deletion_requests (member_id, nama_anggota, nomor_anggota, alasan, status, catatan_pengurus, tanggal_pengajuan) VALUES
    ('22222222-2222-2222-2222-000000000013'::UUID, 'Agus Setiawan',  'KDKMP-2024-113', 'Pindah keluar daerah / tidak aktif berdomisili di desa', 'menunggu',  NULL, NOW() - INTERVAL '1 day'),
    ('22222222-2222-2222-2222-000000000027'::UUID, 'Andi Saputra',   'KDKMP-2024-127', 'Mengundurkan diri karena pindah domisili ke luar kota',  'menunggu',  NULL, NOW() - INTERVAL '5 days'),
    ('22222222-2222-2222-2222-000000000005'::UUID, 'Rina Kusuma',    'KDKMP-2024-105', 'Sudah tidak beraktivitas di koperasi desa',              'disetujui', 'Saldo simpanan telah dicairkan dan akun dinonaktifkan.', NOW() - INTERVAL '25 days'),
    ('22222222-2222-2222-2222-000000000019'::UUID, 'Wahyu Hidayat',  'KDKMP-2024-119', 'Penutupan akun atas permintaan pribadi',                 'disetujui', 'Administrasi penutupan selesai.', NOW() - INTERVAL '48 days'),
    ('22222222-2222-2222-2222-000000000031'::UUID, 'Bayu Segara',    'KDKMP-2024-131', 'Ingin mengganti nomor anggota baru',                     'ditolak',   'Tidak perlu hapus akun; cukup ajukan pembaruan profil.', NOW() - INTERVAL '15 days')
  ON CONFLICT DO NOTHING;

  -- G. Tiket Helpdesk & Percakapan Chat (10 tiket multi-bulan)
  FOR i IN 1..10 LOOP
    v_tkt_id := ('33333333-3333-3333-3333-' || LPAD(i::TEXT, 12, '0'))::UUID;
    v_mem_id := ('22222222-2222-2222-2222-' || LPAD(i::TEXT, 12, '0'))::UUID;
    v_tkt_status := CASE
      WHEN i IN (2, 4, 6, 8) THEN 'menunggu'
      WHEN i IN (1, 3, 7)    THEN 'ditangani'
      ELSE 'selesai'
    END;

    INSERT INTO public.helpdesk_tickets (
      id, member_id, nama_pengadu, nomor_anggota, judul, kategori, status, tanggal_buat, updated_at
    ) VALUES (
      v_tkt_id, v_mem_id, v_names[i], 'KDKMP-2024-' || (100 + i)::TEXT,
      v_tkt_titles[i], v_tkt_categories[1 + (i % 5)], v_tkt_status,
      NOW() - ((i * 6) || ' days')::INTERVAL,
      NOW() - ((i * 2) || ' hours')::INTERVAL
    ) ON CONFLICT (id) DO NOTHING;

    -- Pesan awal dari anggota
    INSERT INTO public.helpdesk_messages (ticket_id, sender_role, sender_name, message, tanggal_kirim) VALUES
      (v_tkt_id, 'anggota', v_names[i], 'Selamat pagi Pak Pengurus, saya ingin menanyakan perihal: ' || v_tkt_titles[i] || '. Mohon arahannya.', NOW() - ((i * 6) || ' days')::INTERVAL),
      (v_tkt_id, 'system_bot', 'Asisten Layanan SIMKOPDES', 'Halo ' || v_names[i] || ', laporan Anda telah tercatat di sistem Helpdesk SIMKOPDES. Pengurus akan segera merespons.', NOW() - ((i * 6) || ' days')::INTERVAL + INTERVAL '1 minute')
    ON CONFLICT DO NOTHING;

    -- Balasan pengurus untuk tiket yang sudah ditangani atau selesai
    IF v_tkt_status IN ('ditangani', 'selesai') THEN
      INSERT INTO public.helpdesk_messages (ticket_id, sender_role, sender_name, message, tanggal_kirim) VALUES
        (v_tkt_id, 'pengurus', 'Bapak Hartono (Pengurus Koperasi)', 'Terima kasih sudah menghubungi Helpdesk. Data Anda sedang kami verifikasi dan segera kami perbarui.', NOW() - ((i * 2) || ' hours')::INTERVAL)
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;

  -- H. Placeholder Loans (beberapa data contoh)
  INSERT INTO public.loans (member_id, jumlah_pengajuan, status, tanggal_pengajuan) VALUES
    ('22222222-2222-2222-2222-000000000001'::UUID, 2500000, 'lunas',     NOW() - INTERVAL '90 days'),
    ('22222222-2222-2222-2222-000000000004'::UUID, 5000000, 'disetujui', NOW() - INTERVAL '30 days'),
    ('22222222-2222-2222-2222-000000000006'::UUID, 1500000, 'diajukan',  NOW() - INTERVAL '3 days')
  ON CONFLICT DO NOTHING;
END $$;
