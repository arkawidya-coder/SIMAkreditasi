-- ============================================================================
-- Seed Instrumen Resmi IAPS 2.1 LAM INFOKOM (Sarjana Teknik Informatika)
-- ============================================================================
-- Jalankan setelah 0001_initial_schema.sql (opsional jika ingin langsung terisi,
-- atau gunakan tombol "Muat Instrumen" di dalam aplikasi).
-- Seluruh kebutuhan dokumen berstatus awal 'Belum Tersedia' (0 dokumen contoh).
-- ============================================================================

INSERT INTO public.instruments (id, code, name, year, status, description, owner_uid)
VALUES (
  'INST-IAPS-21',
  'IAPS-2.1',
  'Instrumen Akreditasi Program Studi LAM INFOKOM 2.1 (Sarjana Teknik Informatika)',
  '2026',
  'Aktif',
  'Lampiran 4 Peraturan LAM INFOKOM Nomor 11/PERLAM/MA/LAM-INFOKOM/X/2025 (S1-LED, S1-LKPS, Matriks Penilaian & Suplemen Bidang Ilmu Komputer/Teknik Informatika, serta PerBAN-PT No. 39/2025).',
  'system-seed'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.criteria (id, instrument_id, code, name, order_num, owner_uid)
VALUES
  ('CRT-A',  'INST-IAPS-21', 'A',   'Kondisi Eksternal (Bobot 1% / 4 dari 400)', 1, 'system-seed'),
  ('CRT-B',  'INST-IAPS-21', 'B',   'Profil UPPS & Identitas Pengusul (Bobot 1% / 4 dari 400)', 2, 'system-seed'),
  ('CRT-C1', 'INST-IAPS-21', 'C.1', 'Budaya Mutu (Bobot 10% / 40 dari 400)', 3, 'system-seed'),
  ('CRT-C2', 'INST-IAPS-21', 'C.2', 'Relevansi Pendidikan (Bobot 30% / 120 dari 400)', 4, 'system-seed'),
  ('CRT-C3', 'INST-IAPS-21', 'C.3', 'Relevansi Penelitian (Bobot 18% / 72 dari 400)', 5, 'system-seed'),
  ('CRT-C4', 'INST-IAPS-21', 'C.4', 'Relevansi Pengabdian kepada Masyarakat (Bobot 15% / 60 dari 400)', 6, 'system-seed'),
  ('CRT-C5', 'INST-IAPS-21', 'C.5', 'Akuntabilitas (Bobot 10% / 40 dari 400)', 7, 'system-seed'),
  ('CRT-C6', 'INST-IAPS-21', 'C.6', 'Diferensiasi Misi (Bobot 10% / 40 dari 400)', 8, 'system-seed'),
  ('CRT-D',  'INST-IAPS-21', 'D',   'Suplemen Prodi Teknik Informatika (Bobot 5% / 20 dari 400)', 9, 'system-seed')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.requirements (
  id, instrument_id, criterion_id, criterion_code, indicator_code, indicator_title,
  title, mandatory, period, pic_name, status, owner_uid
)
VALUES
  ('REQ-A-01',  'INST-IAPS-21', 'CRT-A',  'A',   'A',       'Analisis Lingkungan Makro, Mikro, Peluang dan Ancaman UPPS/PS', 'Dokumen Analisis Kondisi Eksternal & Data Sekunder (BPS/DUDIKA)', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-B-01',  'INST-IAPS-21', 'CRT-B',  'B',   'B.1',     'Legalitas Pendirian Perguruan Tinggi dan Pembukaan Program Studi', 'Salinan SK Pendirian PT, SK Pembukaan PS, & SK Akreditasi PS Terbaru', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-B-02',  'INST-IAPS-21', 'CRT-B',  'B',   'B.2',     'Profil Unit Pengelola Program Studi (UPPS) & Analisis Internal', 'Dokumen Profil UPPS, Struktur Organisasi, & Ringkasan Kinerja Unggulan', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C1-01', 'INST-IAPS-21', 'CRT-C1', 'C.1', '1.1.A',   'Penetapan: Kebijakan, Standar, Indikator & SOP Tata Kelola Internal (Akademik, Keuangan, SDM)', 'Dokumen Kebijakan, Standar, & SOP Tata Kelola UPPS/PT (Siklus PPEPP)', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C1-02', 'INST-IAPS-21', 'CRT-C1', 'C.1', '1.1.B',   'Penetapan: Kebijakan, Standar & Indikator Fungsi SPMI dengan SDM Kompeten', 'Dokumen Kebijakan SPMI, Manual Mutu, & SK Pengelola/Auditor SPMI', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C1-03', 'INST-IAPS-21', 'CRT-C1', 'C.1', '1.2.A',   'Pelaksanaan: Efektivitas Tata Kelola Internal & Data LKPS (Tabel 1.A.1–1.A.5)', 'Laporan Tahunan Pimpinan, Rekap Dana, EWMP DTPR, & Kualifikasi Tendik (LKPS 1.A)', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C1-04', 'INST-IAPS-21', 'CRT-C1', 'C.1', '1.2.B',   'Pelaksanaan: Berfungsinya SPMI & Bukti Auditor Mutu Internal (Tabel 1.B)', 'Sertifikat Auditor Mutu Internal (AMI) & Laporan Pelaksanaan Audit/Monev (LKPS 1.B)', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C1-05', 'INST-IAPS-21', 'CRT-C1', 'C.1', '1.3.A-B', 'Evaluasi: Keberkalaan Evaluasi Tata Kelola, SPMI & Survei Kepuasan', 'Laporan Hasil Evaluasi Berkala & Survei Kepuasan Dosen/Tendik/Mahasiswa', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C1-06', 'INST-IAPS-21', 'CRT-C1', 'C.1', '1.4-1.5', 'Pengendalian & Peningkatan: Tindak Lanjut RTM & Optimalisasi Standar Budaya Mutu', 'Notulen Rapat Tinjauan Manajemen (RTM), RTL, & Dokumen Peningkatan Standar', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C2-01', 'INST-IAPS-21', 'CRT-C2', 'C.2', '2.1.A',   'Penetapan: Kebijakan Sarpras Pendidikan, DTPR, Pembiayaan, & PMB Perluasan Akses', 'Pedoman PMB (Afirmasi/Kebutuhan Khusus), Kebijakan DTPR & Pembiayaan Pendidikan', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C2-02', 'INST-IAPS-21', 'CRT-C2', 'C.2', '2.1.B',   'Penetapan: Kurikulum Outcome-Based Education (OBE) KKNI Level 6 & Stakeholder', 'Dokumen Kurikulum OBE (PL, CPL, CPMK) & Berita Acara Masukan Stakeholder', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C2-03', 'INST-IAPS-21', 'CRT-C2', 'C.2', '2.1.C',   'Penetapan: Fleksibilitas Pembelajaran (Luring/Daring/Hibrida, CBL, PBL, Micro-credential, RPL)', 'Pedoman Pembelajaran Fleksibel, RPL, Suasana Akademik, & Penilaian Beban Belajar', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C2-04', 'INST-IAPS-21', 'CRT-C2', 'C.2', '2.1.D',   'Penetapan: Kebijakan Prestasi Mahasiswa, Kompetensi & Rekognisi Lulusan oleh DUDIKA', 'Kebijakan Pembinaan Prestasi Mahasiswa & Tracer Study Lulusan', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C2-05', 'INST-IAPS-21', 'CRT-C2', 'C.2', '2.2.A',   'Pelaksanaan: Data Mahasiswa Baru, Keragaman Asal & Kondisi Mahasiswa (LKPS 2.A.1–2.A.3)', 'Rekap Data Daya Tampung, PMB Reguler/RPL, Keragaman Asal & Kelulusan (LKPS 2.A)', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C2-06', 'INST-IAPS-21', 'CRT-C2', 'C.2', '2.2.B-C', 'Pelaksanaan: Pemetaan Kurikulum OBE & Fleksibilitas Pembelajaran (LKPS 2.B.1–2.B.3, 2.C)', 'Tabel Isi Pembelajaran, Peta CPL-CPMK, & Bukti Micro-credential/RPL/CBL/PBL', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C2-07', 'INST-IAPS-21', 'CRT-C2', 'C.2', '2.2.D',   'Pelaksanaan: Masa Tunggu, Kesesuaian Bidang Kerja, Kepuasan Pengguna & Rekognisi (LKPS 2.B.4–2.B.6, 2.D)', 'Laporan Tracer Study, Survei Kepuasan Pengguna Lulusan, & Bukti Rekognisi DUDIKA', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C2-08', 'INST-IAPS-21', 'CRT-C2', 'C.2', '2.3-2.5', 'Evaluasi, Pengendalian & Peningkatan Relevansi Pendidikan', 'Laporan Monev Pembelajaran, Survei Kepuasan Mahasiswa, RTL, & Pemutakhiran Kurikulum', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C3-01', 'INST-IAPS-21', 'CRT-C3', 'C.3', '3.1.A-C', 'Penetapan: Kebijakan, Peta Jalan Penelitian, Pelibatan Mahasiswa, Hibah, Publikasi & HKI', 'Dokumen Peta Jalan (Roadmap) Penelitian, RIP/Renstra Penelitian, & Pedoman Hibah/HKI', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C3-02', 'INST-IAPS-21', 'CRT-C3', 'C.3', '3.2.A',   'Pelaksanaan: Sarana Prasarana, Hibah Penelitian DTPR & Pengembangan DTPR (LKPS 3.A.1–3.A.3)', 'Daftar Lab/Perangkat Penelitian, Rekap Penelitian & Hibah DTPR, & Pengembangan DTPR', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C3-03', 'INST-IAPS-21', 'CRT-C3', 'C.3', '3.2.B-C', 'Pelaksanaan: Kerjasama Penelitian, Publikasi (IB/I/Sinta) & Perolehan HKI (LKPS 3.C.1–3.C.3)', 'MoU/PKS Kerjasama Penelitian, Rekap Publikasi Ilmiah & Sertifikat HKI Granted DTPR', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C3-04', 'INST-IAPS-21', 'CRT-C3', 'C.3', '3.3-3.5', 'Evaluasi, Pengendalian & Peningkatan Relevansi Penelitian', 'Laporan Monev Penelitian, Survei Kepuasan Layanan Penelitian Dosen, & Tindak Lanjut', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C4-01', 'INST-IAPS-21', 'CRT-C4', 'C.4', '4.1.A-C', 'Penetapan: Kebijakan, Peta Jalan PkM (Layanan Kepakaran), Pelibatan Mahasiswa & DUDIKA', 'Dokumen Peta Jalan (Roadmap) PkM & Pedoman Pelaksanaan PkM/Layanan Kepakaran', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C4-02', 'INST-IAPS-21', 'CRT-C4', 'C.4', '4.2.A-C', 'Pelaksanaan: Sarpras, PkM DTPR, Kerjasama, Diseminasi & HKI PkM (LKPS 4.A.1–4.C.3)', 'Rekap Kegiatan & Hibah PkM DTPR, Kerjasama, Diseminasi L/N/I, & Sertifikat HKI PkM', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C4-03', 'INST-IAPS-21', 'CRT-C4', 'C.4', '4.3-4.5', 'Evaluasi, Pengendalian & Peningkatan Relevansi PkM', 'Laporan Monev PkM, Survei Kepuasan Layanan PkM Dosen, & Tindak Lanjut Keberlanjutan', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C5-01', 'INST-IAPS-21', 'CRT-C5', 'C.5', '5.1-5.2', 'Sistem Tata Kelola Otonom, Transparan, Akuntabel, Sarpras Pendidikan & SDM Profesional (LKPS 5.1–5.2)', 'Bukti Sistem Informasi Tata Kelola (Akademik/Keuangan/SDM/SPMI) & Daftar Sarpras Pendidikan', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C5-02', 'INST-IAPS-21', 'CRT-C5', 'C.5', '5.3-5.5', 'Evaluasi, Pengendalian & Peningkatan Akuntabilitas serta Pengakuan Audit Internal', 'Laporan Audit Mutu Tupoksi, Survei Kepuasan Tata Kelola, & Tindak Lanjut Perbaikan', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C6-01', 'INST-IAPS-21', 'CRT-C6', 'C.6', '6.1-6.2', 'Kesesuaian VMTS PT, UPPS & Visi Keilmuan PS serta Renstra Ciri Khas Keilmuan (LKPS Tabel 6)', 'Dokumen VMTS, Renstra UPPS/PS, & Bukti Implementasi Ciri Khas Keilmuan Teknik Informatika', 'Wajib', '2026', 'Dr. Budi Santoso, M.Kom.', 'Belum Tersedia', 'system-seed'),
  ('REQ-C6-02', 'INST-IAPS-21', 'CRT-C6', 'C.6', '6.3-6.5', 'Evaluasi Pemahaman VMTS, Pengakuan Masyarakat/DUDIKA & Optimalisasi Diferensiasi Misi', 'Laporan Survei Pemahaman VMTS (Dosen/Mhs/Tendik) & Bukti Rekognisi DUDIKA', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-D-01',  'INST-IAPS-21', 'CRT-D',  'D',   'D.1',     'Mata Kuliah Inti/Khas Ilmu Komputer (Algoritma, Teori, GPL, Arsitektur, OS, Jaringan, Paralel)', 'Daftar Mata Kuliah Inti Teknik Informatika & Kumpulan RPS Mata Kuliah Inti', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-D-02',  'INST-IAPS-21', 'CRT-D',  'D',   'D.2',     'Mata Kuliah Domain Spesifik & Lingkungan Pengembangan Perangkat Lunak (ACM/IEEE-CS 2023 & CC 2020)', 'Dokumen Pemetaan Kurikulum terhadap ACM/IEEE-CS 2023 dan CC 2020', 'Wajib', '2026', 'Siti Aminah, M.Cs.', 'Belum Tersedia', 'system-seed'),
  ('REQ-D-03',  'INST-IAPS-21', 'CRT-D',  'D',   'D.3',     'Mata Kuliah Matematika Relevan (Kalkulus, Mat. Diskrit, Aljabar Linier, Numerik, Statistika)', 'Daftar Mata Kuliah Matematika Ilmu Komputer & Kumpulan RPS Terkait', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-D-04',  'INST-IAPS-21', 'CRT-D',  'D',   'D.4',     'Proyek Utama (Capstone Project) yang Menghasilkan Perangkat Lunak', 'Pedoman Pelaksanaan Capstone Project, Rancangan Kurikulum & Laporan Proyek Utama', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed'),
  ('REQ-D-05',  'INST-IAPS-21', 'CRT-D',  'D',   'D.5',     'Pengembangan Bidang Infokom yang Digunakan di Masyarakat (Hilirisasi Produk TIK)', 'Bukti Implementasi/Hilirisasi Produk Perangkat Lunak/TIK di Masyarakat & Industri', 'Wajib', '2026', 'Ahmad Fauzi, M.T.', 'Belum Tersedia', 'system-seed')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.workspace_meta (key, seeded, seeded_by)
VALUES ('seed_status', TRUE, 'system-seed')
ON CONFLICT (key) DO UPDATE SET seeded = TRUE;
