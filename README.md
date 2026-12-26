# Ketoprak O-Block REST API — Project Akhir Pengembangan Web Service (PWS)

Backend REST API untuk manajemen warung **Ketoprak O-Block** yang diadaptasi dari proyek PAW Ketoprak O-Block menjadi arsitektur backend REST API modular berbasis **Node.js, Express.js, PostgreSQL, Sequelize ORM, JWT Authentication (Access + Refresh Token), RBAC, Multer, Swagger/OpenAPI 3.0.3**, dan siap di-deploy ke **Vercel + Supabase**.

---

## Ringkasan Pemenuhan Requirement Final Project

| Aspek | Implementasi pada Project Ini |
|---|---|
| **Authentication** | Register, Login, Password Hashing (`bcrypt`), JWT **Access Token** & **Refresh Token** (`/api/auth/refresh`, `/api/auth/logout`, `/api/auth/me`) |
| **Authorization (RBAC)** | 3 Role: `pemilik`, `pelayan`, dan `pelanggan` via `middleware/authMiddleware.js` |
| **Database & Relasi** | 6 entitas utama PostgreSQL + Sequelize: `User`, `Kategori`, `Produk`, `Topping` (+ junction `produk_topping` M:N), `Pesanan`, `PesananItem` |
| **5+ Fitur CRUDS Lengkap** | CRUDS (`Create, Read, Update, Delete, Search`) pada **Kategori**, **Topping**, **Produk**, **Pesanan**, dan **Users** |
| **File Upload (Opsional)** | Upload gambar produk via **Multer** (`POST /api/produk/:id/gambar`), mendukung Supabase Storage / lokal / fallback aman Vercel |
| **API Documentation** | **Swagger UI** (`/api-docs`) dan **OpenAPI 3.0.3** (`/openapi.json`) dengan autentikasi Bearer Token |
| **Deployment** | Konfigurasi `vercel.json` + lazy DB init + `POSTGRES_URL` SSL untuk **Supabase PostgreSQL** |
| **Automated Test** | Smoke test (`npm test`) memverifikasi 33 endpoint OpenAPI parity, JWT 401, RBAC 403, dan validasi 400 |

---

## Struktur Proyek

```text
├── config/
│   ├── config.js               # Konfigurasi PostgreSQL lokal & Supabase production
│   ├── db.js                   # Autentikasi DB, sync model, dan auto-seed
│   └── seed.js                 # Seeder otomatis akun, kategori, produk, dan topping
├── controllers/
│   ├── authController.js       # Register, login, refresh token, logout, profil
│   ├── kategoriController.js   # CRUDS Kategori
│   ├── toppingController.js    # CRUDS Topping
│   ├── produkController.js     # CRUDS Produk + upload gambar
│   ├── pesananController.js    # CRUDS Pesanan + transaksi + ringkasan harian
│   └── userController.js       # CRUDS Manajemen Pengguna (khusus pemilik)
├── docs/
│   ├── openapi.json            # Spesifikasi OpenAPI 3.0.3 (33 operasi)
│   ├── swagger.js              # Route /api-docs & /openapi.json (Swagger UI CDN)
│   ├── ERD_dan_UseCase.md      # Dokumen ERD & Use Case siap salin ke Google Docs
│   ├── erd-diagram.svg         # Gambar diagram ERD
│   └── usecase-diagram.svg     # Gambar diagram Use Case
├── middleware/
│   ├── authMiddleware.js       # Verifikasi JWT Bearer & otorisasi role (RBAC)
│   ├── errorHandler.js         # Centralized error handling & HTTP status code
│   ├── uploadMiddleware.js     # Multer memory storage + Supabase/local storage
│   └── validateId.js           # Validasi parameter :id bilangan bulat positif
├── models/
│   ├── index.js                # Loader Sequelize + SSL Supabase + dialectModule pg
│   ├── user.js                 # Model User (1:N Pesanan)
│   ├── kategori.js             # Model Kategori (1:N Produk)
│   ├── produk.js               # Model Produk (N:1 Kategori, M:N Topping)
│   ├── topping.js              # Model Topping (M:N Produk)
│   ├── pesanan.js              # Model Pesanan (N:1 User, 1:N PesananItem)
│   └── pesananItem.js          # Model PesananItem
├── routes/
│   ├── api.js                  # Aggregator semua route /api + /health
│   ├── authRoutes.js
│   ├── kategoriRoutes.js
│   ├── toppingRoutes.js
│   ├── produkRoutes.js
│   ├── pesananRoutes.js
│   └── userRoutes.js
├── tests/
│   └── api.test.js             # Automated smoke test (node --test)
├── index.js                    # Entry point Express (diekspor untuk Vercel)
├── vercel.json                 # Konfigurasi routing Vercel serverless
├── .env.example                # Template environment variable
└── package.json
```

---

## Menjalankan di Lokal

1. Pastikan **Node.js 18+** dan **PostgreSQL** sudah terpasang.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu sesuaikan kredensial PostgreSQL lokal & secret JWT:
   ```bash
   cp .env.example .env
   ```
4. Buat database kosong `ketoprak_oblock_pws` di PostgreSQL.
5. Jalankan server:
   ```bash
   npm start
   # atau mode auto-reload:
   npm run dev
   ```
6. Buka dokumentasi Swagger UI di browser:
   - Swagger UI: `http://localhost:3000/api-docs`
   - OpenAPI JSON: `http://localhost:3000/openapi.json`
   - Health Check: `http://localhost:3000/api/health`

### Akun Awal (Auto-Seed)

Saat database pertama kali terhubung dan masih kosong, server otomatis membuat 3 akun uji dan data menu Ketoprak O-Block:

| Role | Email | Password Default |
|---|---|---|
| `pemilik` | `pemilik@ketoprakoblock.com` | `pemilik123` |
| `pelayan` | `pelayan@ketoprakoblock.com` | `pelayan123` |
| `pelanggan` | `pelanggan@ketoprakoblock.com` | `pelanggan123` |

---

## Pengujian Melalui Swagger UI

1. Buka `/api-docs` pada browser.
2. Jalankan `POST /auth/login` menggunakan akun `pemilik@ketoprakoblock.com` / `pemilik123`.
3. Salin nilai `access_token` dari response.
4. Klik tombol **Authorize** di kanan atas Swagger UI, tempel `access_token` (tanpa kata `Bearer `), klik **Authorize**, lalu **Close**.
5. Uji seluruh endpoint CRUDS (`GET`, `GET ?search=...`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`), upload gambar `POST /produk/{id}/gambar`, serta rotasi token `POST /auth/refresh`.

### Menjalankan Automated Smoke Test

```bash
npm test
```

---

## Daftar Endpoint API (`/api`)

| Modul | Method | Endpoint | Akses Role | Keterangan |
|---|---|---|---|---|
| **System** | `GET` | `/api/health` | Publik | Cek status server API |
| **Auth** | `POST` | `/api/auth/register` | Publik | Registrasi akun pelanggan |
| **Auth** | `POST` | `/api/auth/login` | Publik | Login -> `access_token` & `refresh_token` |
| **Auth** | `POST` | `/api/auth/refresh` | Publik | Tukar `refresh_token` -> token baru |
| **Auth** | `POST` | `/api/auth/logout` | Semua Login | Cabut `refresh_token` di DB |
| **Auth** | `GET` | `/api/auth/me` | Semua Login | Profil pengguna aktif |
| **Kategori** | `GET` | `/api/kategori?search=` | Semua Login | List & search kategori |
| **Kategori** | `GET` | `/api/kategori/:id` | Semua Login | Detail kategori + produk |
| **Kategori** | `POST/PUT/DELETE` | `/api/kategori` | `pemilik` | Tambah, ubah, hapus kategori |
| **Topping** | `GET` | `/api/topping?search=&tersedia=` | Semua Login | List & search topping |
| **Topping** | `GET` | `/api/topping/:id` | Semua Login | Detail topping |
| **Topping** | `POST/PUT/DELETE` | `/api/topping` | `pemilik` | Tambah, ubah, hapus topping |
| **Produk** | `GET` | `/api/produk?search=&kategori_id=&tersedia=` | Semua Login | List, filter, & search produk |
| **Produk** | `GET` | `/api/produk/:id` | Semua Login | Detail produk + kategori & topping |
| **Produk** | `POST/PUT/DELETE` | `/api/produk` | `pemilik` | Tambah, ubah, hapus produk |
| **Produk** | `POST` | `/api/produk/:id/gambar` | `pemilik` | Upload gambar produk (Multer) |
| **Pesanan** | `GET` | `/api/pesanan?search=&status=&tipe=` | Semua Login | List & search pesanan (pelanggan hanya miliknya) |
| **Pesanan** | `GET` | `/api/pesanan/ringkasan` | `pemilik`, `pelayan` | Ringkasan omzet & porsi harian |
| **Pesanan** | `GET/POST/PUT/DELETE` | `/api/pesanan` | RBAC | Buat, detail, ubah status/detail, hapus pesanan |
| **Users** | `GET/POST/PUT/DELETE` | `/api/users` | `pemilik` | CRUDS pengguna & manajemen role |

---

## Deployment ke Vercel & Supabase

1. Buat database PostgreSQL baru di **Supabase** dan salin Connection String (Transaction / Session Pooler).
2. Hubungkan repository GitHub (`4NIMBelakang_KetoprakOBlock_PWS`) ke **Vercel** (Import Project).
3. Tambahkan **Environment Variables** di Vercel Project Settings:
   - `NODE_ENV` = `production`
   - `POSTGRES_URL` = `<Connection String Supabase PostgreSQL>`
   - `JWT_SECRET` = `<random string kuat minimal 32 karakter>`
   - `JWT_EXPIRES` = `1h`
   - `JWT_REFRESH_SECRET` = `<random string kuat berbeda>`
   - `JWT_REFRESH_EXPIRES` = `7d`
4. Klik **Deploy**. Setelah selesai, akses:
   - `https://<domain-anda>.vercel.app/api-docs`
   - `https://<domain-anda>.vercel.app/api/health`

---

## Log Progress Pengembangan (Bertahap)

- **Tahap 1 — Inisialisasi & Konfigurasi**: Setup project Node.js, environment template, dan koneksi PostgreSQL/Sequelize (lokal + Supabase SSL).
- **Tahap 2 — Pemodelan Database Relasional**: Implementasi 6 model Sequelize (`User`, `Kategori`, `Produk`, `Topping`, `Pesanan`, `PesananItem`) beserta relasi 1:N, M:N (`produk_topping`), dan auto-seeder data Ketoprak O-Block.
- **Tahap 3 — Middleware Keamanan & Utility**: Implementasi JWT authentication, role-based authorization (`pemilik`, `pelayan`, `pelanggan`), validasi ID, upload Multer, dan centralized error handler.
- **Tahap 4 — Autentikasi & 5 Fitur CRUDS**: Implementasi endpoint Auth (Access + Refresh Token) dan CRUDS lengkap untuk Kategori, Topping, Produk (+ upload gambar), Pesanan (+ transaksi & ringkasan harian), dan Users.
- **Tahap 5 — Dokumentasi OpenAPI, Testing, & Deployment**: Penyusunan OpenAPI 3.0.3 (33 operasi), Swagger UI, konfigurasi `vercel.json`, automated smoke test, serta diagram ERD & Use Case untuk Google Docs.
