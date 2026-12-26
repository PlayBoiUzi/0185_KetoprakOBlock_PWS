# Dokumen Desain Sistem — Ketoprak O-Block REST API

> Dokumen ini disiapkan sebagai bahan pengumpulan **Link Google Docs** (ERD & Use Case Diagram) untuk Project Akhir Pengembangan Web Service (PWS).  
> Anda dapat menyalin isi dokumen ini ke Google Docs dan menyisipkan gambar diagram dari `docs/erd-diagram.svg` (atau versi PNG-nya) dan `docs/usecase-diagram.svg`.

---

## 1. Deskripsi Singkat Sistem

**Ketoprak O-Block REST API** adalah layanan backend berbasis **Node.js, Express.js, PostgreSQL, dan Sequelize ORM** untuk mengelola operasional warung Ketoprak O-Block secara digital. Sistem menyediakan autentikasi berbasis **JWT (Access Token & Refresh Token)**, otorisasi berbasis role (**Pemilik, Pelayan, Pelanggan**), 5 fitur utama dengan **CRUDS lengkap (Create, Read, Update, Delete, Search)**, fitur **Upload Gambar Menu (Multer)**, dokumentasi interaktif **Swagger/OpenAPI 3.0.3**, serta deployment cloud pada **Vercel + Supabase PostgreSQL**.

---

## 2. Entity Relationship Diagram (ERD)

### Diagram ERD (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ PESANAN : "membuat (1:N)"
    PESANAN ||--|{ PESANAN_ITEM : "memiliki (1:N)"
    KATEGORI ||--o{ PRODUK : "mengelompokkan (1:N)"
    PRODUK ||--o{ PESANAN_ITEM : "dipesan dalam (1:N)"
    PRODUK }o--o{ TOPPING : "memiliki opsi (M:N via produk_topping)"

    USERS {
        int id PK
        varchar nama
        varchar email UK
        varchar password
        enum role "pemilik | pelayan | pelanggan"
        boolean aktif
        text refresh_token
        timestamp createdAt
        timestamp updatedAt
    }

    KATEGORI {
        int id PK
        varchar nama UK
        text deskripsi
        timestamp createdAt
        timestamp updatedAt
    }

    PRODUK {
        int id PK
        varchar nama
        int harga
        text deskripsi
        boolean kustomisasi
        boolean tersedia
        text gambar_url
        int kategori_id FK
        timestamp createdAt
        timestamp updatedAt
    }

    TOPPING {
        int id PK
        varchar nama UK
        int harga_tambahan
        boolean tersedia
        timestamp createdAt
        timestamp updatedAt
    }

    PRODUK_TOPPING {
        int produk_id PK,FK
        int topping_id PK,FK
    }

    PESANAN {
        int id PK
        varchar kode UK
        varchar nama_pelanggan
        varchar meja
        enum tipe "makan_di_tempat | bungkus"
        int total
        enum status "baru | diproses | siap | selesai"
        text catatan
        int user_id FK
        timestamp createdAt
        timestamp updatedAt
    }

    PESANAN_ITEM {
        int id PK
        int pesanan_id FK
        int produk_id FK
        int qty
        int level_pedas
        boolean tanpa_bawang
        int harga_satuan
        int subtotal
        timestamp createdAt
        timestamp updatedAt
    }
```

### Rincian Entitas dan Relasi

| No | Entitas / Tabel | Primary Key | Foreign Key | Keterangan Relasi |
|---|---|---|---|---|
| 1 | `users` | `id` | — | **1:N** ke `pesanan` (satu pengguna dapat membuat banyak pesanan). |
| 2 | `kategori` | `id` | — | **1:N** ke `produk` (satu kategori berisi banyak produk menu). |
| 3 | `produk` | `id` | `kategori_id` -> `kategori.id` | **N:1** ke `kategori`, **M:N** ke `topping` via `produk_topping`, **1:N** ke `pesanan_item`. |
| 4 | `topping` | `id` | — | **M:N** ke `produk` melalui tabel junction `produk_topping`. |
| 5 | `pesanan` | `id` | `user_id` -> `users.id` | **N:1** ke `users`, **1:N** ke `pesanan_item` (cascade delete). |
| 6 | `pesanan_item` | `id` | `pesanan_id` -> `pesanan.id`, `produk_id` -> `produk.id` | Menyimpan detail tiap baris menu dalam pesanan beserta level pedas & catatan bawang. |

---

## 3. Use Case Diagram

### Aktor Sistem

1. **Pelanggan**: Pengguna umum yang melakukan registrasi/login, melihat & mencari menu ketoprak/kategori/topping, membuat pesanan baru, serta melihat/mengubah/membatalkan pesanannya sendiri selama status masih `baru`.
2. **Pelayan**: Staf dapur/kasir yang melihat antrean seluruh pesanan, memperbarui status pesanan (`baru` -> `diproses` -> `siap` -> `selesai`), serta memantau ringkasan omzet dan porsi harian.
3. **Pemilik**: Administrator utama dengan hak akses penuh atas seluruh fitur: CRUDS Kategori, CRUDS Topping, CRUDS Produk + Upload Gambar, Manajemen Pesanan & Ringkasan Harian, serta CRUDS Manajemen Pengguna & Role.

### Diagram Use Case (Mermaid)

```mermaid
flowchart LR
    Pelanggan([Pelanggan])
    Pelayan([Pelayan])
    Pemilik([Pemilik])

    subgraph Sistem["Sistem Backend REST API Ketoprak O-Block"]
        UC1(["UC-01: Register, Login, Refresh Token & Logout"])
        UC2(["UC-02: Lihat & Cari Kategori, Produk, Topping"])
        UC3(["UC-03: Buat, Lihat, Ubah & Batalkan Pesanan"])
        UC4(["UC-04: Kelola Antrean & Update Status Pesanan"])
        UC5(["UC-05: Lihat Ringkasan Omzet & Porsi Harian"])
        UC6(["UC-06: CRUDS Kategori & Topping"])
        UC7(["UC-07: CRUDS Produk & Upload Gambar"])
        UC8(["UC-08: CRUDS Pengguna & Role"])
    end

    Pelanggan --- UC1
    Pelanggan --- UC2
    Pelanggan --- UC3

    Pelayan --- UC1
    Pelayan --- UC2
    Pelayan --- UC4
    Pelayan --- UC5

    Pemilik --- UC1
    Pemilik --- UC2
    Pemilik --- UC4
    Pemilik --- UC5
    Pemilik --- UC6
    Pemilik --- UC7
    Pemilik --- UC8
```

### Spesifikasi Use Case

| Kode | Nama Use Case | Aktor | Endpoint Utama |
|---|---|---|---|
| UC-01 | Autentikasi (Register, Login, Refresh, Logout, Profil) | Pelanggan, Pelayan, Pemilik | `POST /api/auth/register`, `/login`, `/refresh`, `/logout`, `GET /me` |
| UC-02 | Lihat & Cari Menu, Kategori, dan Topping | Pelanggan, Pelayan, Pemilik | `GET /api/kategori`, `GET /api/produk?search=`, `GET /api/topping` |
| UC-03 | Buat, Pantau, Ubah, & Batalkan Pesanan Pribadi | Pelanggan | `POST /api/pesanan`, `GET/PUT/DELETE /api/pesanan/:id` |
| UC-04 | Kelola Antrean Dapur & Update Status Pesanan | Pelayan, Pemilik | `GET /api/pesanan?status=`, `PUT /api/pesanan/:id` |
| UC-05 | Lihat Laporan Ringkasan Omzet & Porsi Harian | Pelayan, Pemilik | `GET /api/pesanan/ringkasan` |
| UC-06 | Kelola CRUDS Kategori & Topping | Pemilik | `GET/POST/PUT/DELETE /api/kategori`, `/api/topping` |
| UC-07 | Kelola CRUDS Produk & Upload Gambar Menu | Pemilik | `GET/POST/PUT/DELETE /api/produk`, `POST /api/produk/:id/gambar` |
| UC-08 | Kelola CRUDS Pengguna & Hak Akses Role | Pemilik | `GET/POST/PUT/DELETE /api/users` |
