# Panduan Deploy SIM Akreditasi ke Supabase + Cloudflare Pages

Aplikasi ini telah dimigrasikan ke arsitektur **Static SPA (React + Vite)** di **Cloudflare Pages** yang terhubung langsung ke **Supabase** (`@supabase/supabase-js` + Auth + PostgreSQL + RLS + Private Storage).

## 1. Persiapan Proyek Supabase

1. Buat proyek baru di [Supabase Dashboard](https://supabase.com/dashboard).
2. Buka **SQL Editor** → **New query**, lalu jalankan isi file:
   - `supabase/migrations/0001_initial_schema.sql`
     *(Membuat 8 tabel, indeks, fungsi RBAC, kebijakan Row-Level Security, trigger imutabilitas audit log & kunci dokumen Tervalidasi, serta private bucket `akreditasi-docs`.)*
3. *(Opsional, disarankan)* Jalankan isi file:
   - `supabase/seed_lam_infokom_21.sql`
     *(Mengisi instrumen resmi IAPS 2.1 LAM INFOKOM: 9 kriteria dan 32 kebutuhan dokumen berstatus `Belum Tersedia`, tanpa dokumen contoh.)*

## 2. Buat Akun Super Admin Pertama

1. Buka **Authentication** → **Users** → **Add user** → **Create new user**.
2. Masukkan email dan kata sandi (misalnya `admintif@kampus.ac.id`), centang **Auto Confirm User**.
3. Login pertama kali menggunakan email & kata sandi tersebut di aplikasi, lalu pada **SQL Editor** jalankan query berikut untuk menetapkan peran `Super Admin` (ganti email sesuai akun Anda):

```sql
UPDATE public.users
SET role = 'Super Admin',
    display_name = 'Admin Prodi TI',
    initials = 'AP',
    status = 'Aktif'
WHERE email = 'admintif@kampus.ac.id';
```

*(Opsional)* Jika ingin mengaktifkan login Google OAuth, buka **Authentication** → **Providers** → **Google** di Supabase dan daftarkan URL callback Cloudflare Pages Anda.

## 3. Deploy ke Cloudflare Pages

1. Push repositori `Sourcecode` ke GitHub.
2. Buka **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Pilih repositori dan atur konfigurasi build berikut:
   - **Framework preset:** `Vite` (atau `None`)
   - **Root directory:** *(kosongkan jika root repo adalah `Sourcecode`, atau isi `Sourcecode` jika monorepo)*
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Masuk ke **Settings** → **Environment variables** (Production & Preview), lalu tambahkan:
   - `VITE_SUPABASE_URL` = URL proyek Supabase Anda (dari **Project Settings → API**)
   - `VITE_SUPABASE_ANON_KEY` = `anon` / `publishable` key Supabase Anda
5. Klik **Save and Deploy**. File `public/_redirects` (`/* /index.html 200`) sudah disiapkan agar seluruh rute React Router tetap berfungsi saat halaman di-refresh.
