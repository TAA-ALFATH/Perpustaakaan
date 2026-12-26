# Perpustakaan Skaweb

Platform perpustakaan digital, video tutorial pemrograman, komunitas, dan bookmark buku — siap deploy di **Vercel** dengan backend **Supabase** (Postgres, Auth Email & Google, serta Storage).

## Fitur Utama

- **Autentikasi Supabase (`login.html`)**: daftar akun baru (email + username + password), masuk dengan email, serta **Sign in with Google**.
- **Folder Kategori & Preview PDF Drive (`index.html`)**: buku dikelompokkan dalam folder kategori (`public.book_categories`), pencarian, filter favorit, dan preview PDF Google Drive langsung di dalam halaman.
- **Panel Admin Lengkap (`admin.html`)**:
  - **Kelola Buku & Google Drive**: CRUD buku + upload PDF langsung ke Google Drive per folder kategori + tombol **Sync dari Drive**.
  - **Folder Kategori**: kelola folder kategori buku.
  - **Video YouTube**: tambah/edit/hapus link YouTube (tampil live di `tutorials.html` dengan tombol bookmark).
  - **Komunitas**: kelola daftar komunitas (tampil live di `more.html`).
  - **Database Viewer**: lihat seluruh tabel (`books`, `book_categories`, `videos`, `communities`, `profiles`, `bookmarks`, `video_bookmarks`) + export **CSV / JSON**.
- **Bookmark Buku & Video (`profile.html`)**: filter `Semua` / `Buku` / `Video`, custom foto profil, tema **Terang / Gelap**, kurangi animasi, notifikasi email, kategori default beranda, serta ubah/atur password.

## Mengaktifkan Verifikasi Kode 6 Angka & CAPTCHA saat Daftar Email

1. **Email OTP 6 Angka** (Supabase Dashboard → **Authentication → Providers → Email**):
   - Aktifkan **Confirm email**.
   - Buka **Authentication → Email Templates → Confirm signup**, ubah isi template agar menampilkan kode **`{{ .Token }}`**:
     ```html
     <h2>Kode Verifikasi Perpustakaan Skaweb</h2>
     <p>Masukkan kode 6 angka berikut untuk memverifikasi email Anda:</p>
     <h1 style="letter-spacing:6px;">{{ .Token }}</h1>
     ```
2. **CAPTCHA Protection** (Supabase Auth mendukung **Cloudflare Turnstile** atau **hCaptcha** — bukan reCAPTCHA langsung):
   - Buat widget gratis di [Cloudflare Turnstile](https://dash.cloudflare.com/) (rekomendasi, tanpa puzzle gambar) atau [hCaptcha](https://www.hcaptcha.com/).
   - Masukkan **Sitekey publik** ke `CAPTCHA_CONFIG.siteKey` di [supabase-config.js](supabase-config.js).
   - Masukkan **Secret Key** di **Supabase Dashboard → Authentication → Bot and Abuse Protection → Enable CAPTCHA protection** → **Save**.

## Mengaktifkan Auto-Sync & Upload Google Drive

Edge Function `google-drive` sudah ter-deploy di Supabase. Untuk mengaktifkannya, tambahkan 4 **Secrets** di **Supabase Dashboard → Edge Functions → Secrets**:

- `GOOGLE_DRIVE_CLIENT_ID` — OAuth Client ID akun Google khusus perpus
- `GOOGLE_DRIVE_CLIENT_SECRET` — OAuth Client Secret pasangan dari Client ID di atas
- `GOOGLE_DRIVE_REFRESH_TOKEN` — Refresh token akun Google khusus perpus (scope `https://www.googleapis.com/auth/drive.file` atau `drive`)
- `GOOGLE_DRIVE_ROOT_FOLDER_ID` — ID folder induk `Perpustakaan` di Google Drive (bagian akhir URL folder Drive)

## Menjadikan Akun Sebagai Admin

Setelah mendaftar/login minimal sekali, buka **Supabase Dashboard → SQL Editor**, lalu jalankan:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'email_kamu@gmail.com';
```

Kemudian **Keluar** lalu login kembali agar token akses diperbarui. Link **Admin** otomatis muncul di navbar dan halaman `admin.html` bisa diakses penuh.

## Deploy ke Vercel

1. Push repository ini ke GitHub.
2. Buka [Vercel](https://vercel.com) → **New Project** → pilih repository `Perpustaakaan`.
3. Tidak perlu build command khusus (sudah termasuk [vercel.json](vercel.json)). Klik **Deploy**.

## Mengaktifkan Sign in with Google di Supabase

1. Buka [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → buat **OAuth 2.0 Client ID** (*Web application*).
2. Tambahkan **Authorized redirect URI** dari Supabase Dashboard (**Authentication → Providers → Google**), formatnya:
   `https://gkamtftpzqmctgazotyd.supabase.co/auth/v1/callback`
3. Di **Supabase Dashboard → Authentication → Providers → Google**: aktifkan Google dan masukkan *Client ID* & *Client Secret*.
4. Di **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL**: URL Vercel kamu (mis. `https://nama-project.vercel.app`)
   - **Redirect URLs**: tambahkan `https://nama-project.vercel.app/**` (dan `http://localhost:3000/**` bila uji lokal).

## Struktur Database & Storage (Supabase)

- Project ref: `gkamtftpzqmctgazotyd` (region `ap-southeast-1` / Singapore)
- Tabel (`public`, semua dilindungi **RLS**): `profiles`, `books`, `bookmarks`
- Trigger internal (`private.handle_new_user`): otomatis membuat baris `profiles` setiap ada user baru (Email atau Google)
- Storage bucket (public read, write khusus pemilik folder): `avatars`, `book-covers`
- Konfigurasi publik frontend: [supabase-config.js](supabase-config.js) (hanya memakai *publishable key*, **tidak pernah** menaruh `service_role` key di browser).
