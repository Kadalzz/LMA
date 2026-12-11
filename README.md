# LMA Learning Management System

Aplikasi LMS untuk PT. Lancarjaya Mandiri Abadi, dibangun dengan **Next.js 15 (App Router) + Supabase + Tailwind CSS v4**.

## Tech stack

| Bagian | Teknologi |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS v4, lucide-react |
| Backend | Supabase (PostgreSQL, Auth, Storage, Row Level Security, database functions & triggers) |
| PDF sertifikat | pdf-lib |
| Deploy | Vercel (frontend) + Supabase Cloud |

## Fitur

**Learner**

| Modul | Fitur |
|---|---|
| Dashboard | Ringkasan statistik, progress, learning path, jadwal, kalender mini, pengumuman |
| My Learning | Tab status, favorit, pencarian & filter, aktivitas mendatang, rekomendasi course |
| Courses | Katalog, filter kategori/level/instruktur, detail course, enroll, viewer lesson (video/YouTube, PDF, teks, file), tandai selesai |
| Learning Path | Daftar path, level Basic → Intermediate → Advanced (level berikutnya terkunci sampai level sebelumnya selesai), milestone |
| Live Session | Daftar sesi, register/batal, join (absensi otomatis), rekaman |
| Assignments | Status To Do / In Progress / Submitted / Graded / Overdue, upload file, simpan draft, kirim, nilai & feedback |
| Quizzes | Timer, autosave jawaban, submit otomatis saat waktu habis, penilaian di server, review jawaban, retake |
| Certificates | Terbit otomatis saat course selesai, download PDF, halaman verifikasi publik `/verify/<nomor>` |
| Discussion | Pertanyaan/diskusi/resource/feedback, balasan, tandai selesai, bookmark, tag & topik populer |
| Calendar | Tampilan bulan & daftar, filter jenis event, event pribadi (tambah/ubah/hapus) |
| Resources | Kategori, filter, download (jumlah download tercatat) |
| Help & Support | Artikel bantuan, FAQ, kontak, tiket support |
| Lainnya | Notifikasi (lonceng & halaman), profil (foto, password), pencarian global |

**Admin / Instructor**

| Modul | Akses | Fitur |
|---|---|---|
| User Management | Admin | Tambah user (password atau undangan email), ubah role, aktif/nonaktif, reset password, hapus, import & export CSV |
| Course Management | Admin, Instructor | CRUD course, modul & lesson (upload materi), assignment & penilaian, quiz & bank soal, enroll learner, kategori, learning path, live session & absensi, resources |
| Reports & Analytics | Admin, Instructor | KPI, tren enrollment/penyelesaian, completion rate, per kategori & departemen, sertifikat, aktivitas 30 hari, export CSV |
| Settings | Admin | Profil organisasi, preferensi, maintenance mode, default course/role, notifikasi email, pengumuman, warna brand, export & backup data |

Status loading, error koneksi/server, dan halaman tidak ditemukan sudah tersedia di semua halaman.

## Menjalankan di lokal

1. **Install dependency**
   ```bash
   npm install
   ```
2. **Buat project Supabase** di https://supabase.com, lalu buka **SQL Editor** dan jalankan berurutan:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_announcement_category.sql`
   3. `supabase/migrations/0003_learning_features.sql`
   4. `supabase/migrations/0004_course_flow.sql`
   5. `supabase/seed.sql` (data contoh)
3. **Environment variable**: salin `.env.example` menjadi `.env.local`, isi dari *Project Settings → API*:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` — dibutuhkan untuk menambah, mengimpor, dan menghapus user. **Jangan pernah** dipakai di kode client atau di-commit.
4. **Pengaturan Auth** di Supabase Dashboard:
   - *Authentication → URL Configuration → Redirect URLs*: tambahkan `http://localhost:3000/auth/callback` (dan URL production nanti).
   - *Authentication → Providers → Email → Email OTP Expiration*: `1800` detik (link reset berlaku 30 menit).
5. **Buat akun admin pertama**: tidak ada halaman register (akun dibuat oleh Admin HR). Buat lewat *Authentication → Users → Add user* (centang *Auto Confirm User*), lalu di SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'email-anda@contoh.com';
   ```
   Setelah itu user lain bisa dibuat dari menu **User Management**.
6. Jalankan:
   ```bash
   npm run dev
   ```
   Buka http://localhost:3000.

## Deploy ke Vercel

1. Push repository ke GitHub, lalu import di Vercel.
2. Isi environment variable yang sama dengan `.env.local` di *Project Settings → Environment Variables*.
3. Tambahkan `https://<domain-vercel>/auth/callback` ke Redirect URLs Supabase.

## Desain (Figma)

UI mengikuti file Figma **LMA** (`iPgzp0PwUPeh2Ls8nNA7ka`).

- Design token (warna, font Inter) ada di `src/app/globals.css`, namanya mengikuti variable Figma (`color/primary` → `primary`, `color/text` → `ink`, `color/text-muted` → `muted`, `color/border` → `line`, `color/bg` → `canvas`).
- Ikon & logo diunduh dari Figma ke `public/figma/`. Pakai komponen `<Icon>` / `<MaskIcon>` dari `src/components/ui/Icon.tsx`.
- Warna brand bisa diubah dari **Settings → Appearance** tanpa mengubah kode.

## Struktur folder

```
src/
├── app/
│   ├── (auth)/            login, lupa password, reset password
│   ├── (app)/             semua halaman setelah login (sidebar + topbar)
│   │   ├── dashboard/ my-learning/ courses/ learning-path/ live-session/
│   │   ├── assignments/ quizzes/ certificates/ discussion/ calendar/
│   │   ├── resources/ help/ profile/ notifications/ search/
│   │   └── admin/         users, courses, learning-paths, live-sessions, resources, reports, settings
│   ├── auth/              callback & signout
│   └── verify/[no]/       verifikasi sertifikat publik
├── components/            ui, layout, learner, course, discussion, admin, charts
└── lib/
    ├── data/              query per modul
    ├── supabase/          client (browser), server, admin (service role), middleware
    ├── auth.ts            getCurrentUser, requireUser, requireRole
    ├── settings.ts        pengaturan aplikasi
    └── storage.ts         upload & signed URL
supabase/
├── migrations/            skema, RLS, storage, function & trigger
└── seed.sql               data contoh
docs/ERD.md                diagram database
```

## Role & akses

| Role | Akses |
|---|---|
| `learner` | Semua menu learner (default untuk akun baru) |
| `instructor` | + Course Management, Reports & Analytics |
| `admin` | + User Management, Settings |

Aturan ini ditegakkan di dua tempat: di server (`requireRole`) **dan** di database (RLS), jadi tetap aman walau ada yang memanggil API Supabase langsung. Kunci jawaban quiz tidak pernah dikirim ke browser; penilaian dilakukan oleh function `submit_quiz` di database.

## Logika otomatis di database

| Kejadian | Hasil |
|---|---|
| Lesson ditandai selesai / batal | Progress & status enrollment dihitung ulang |
| Lesson ditambah/diubah/dihapus | Durasi course dihitung ulang |
| Enrollment mencapai 100% | Sertifikat terbit (jika diaktifkan di Settings) dengan skor = rata-rata nilai quiz terbaik |
| Assignment dinilai, sertifikat terbit, diskusi dibalas, pengumuman baru, status tiket berubah | Notifikasi ke user terkait |

## Git workflow

- `main` → kode production (di-deploy ke Vercel)
- `develop` → integrasi fitur
- `feature/<nama-modul>` → satu branch per fitur, merge ke `develop` lewat Pull Request

## Roadmap

| Bulan | Fokus | Status |
|---|---|---|
| 1 | Setup, auth, layout, dashboard, ERD | Selesai |
| 2 | My Learning, Courses, Learning Path, Course Detail | Selesai |
| 3 | Live Session, Assignments, Quizzes, Certificates | Selesai |
| 4 | Discussion, Calendar, Resources, Help & Support, Notifikasi | Selesai |
| 5 | User/Course Management, Reports & Analytics, Settings | Selesai |
| 6 | Integrasi, testing, optimasi, deployment, dokumentasi | Testing dengan Supabase asli & deploy |
