# Perpustakaan Skaweb

Platform perpustakaan digital, video tutorial pemrograman, komunitas, dan bookmark buku — siap deploy di **Vercel** dengan backend **Supabase** (Postgres, Auth Email & Google, serta Storage).

## Fitur Utama

- **Autentikasi Supabase (`login.html`)**: daftar akun baru (email + username + password), masuk dengan email, serta **Sign in with Google**.
- **Database Buku (`public.books`)**: cari & filter buku, bookmark favorit, serta kelola buku penuh (tambah/edit/hapus + upload cover ke Supabase Storage) khusus di **Panel Admin (`admin.html`)**.
- **Panel Admin & Database Viewer (`admin.html`)**: CRUD semua buku, statistik jumlah buku/user/bookmark, serta viewer tabel database `books`, `profiles`, dan `bookmarks` dengan fitur cari & export **CSV / JSON**.
- **Bookmark / Favorit (`public.bookmarks`)**: simpan & hapus favorit langsung ke cloud, filter **Favorit Saya** di beranda, dan lihat semua bookmark di Profil.
- **Profil & Pengaturan (`profile.html`)**: custom **foto profil** (upload ke bucket `avatars` / hapus foto), edit nama/username/bio, tema **Terang / Gelap**, kurangi animasi, notifikasi email, kategori default beranda, serta ubah/atur password.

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
