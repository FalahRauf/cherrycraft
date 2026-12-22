# AGENTS.md — Panduan Kerja AI & Tim (Lomba VibeCoding UMKM UII)

File ini adalah **sumber kebenaran aturan proyek** agar setiap anggota tim (**Tim Zhangg bebas katanya**, SMK Telkom Purwokerto XI PPLG 2: Falah Rauf Alvaro Waradana, Heikmatiar Rabbaniy / Arbany, Aufa Abdurrahman) dan setiap AI coding agent bekerja dengan konteks yang sama, rapi, dan patuh pada ketentuan lomba.

## 1. Urutan Baca Wajib Sebelum Mengubah Kode

Sebelum mengedit, membuat fitur, atau melakukan refactor, AI **wajib** membaca dokumen berikut secara berurutan:

1. `docs/PRD.md` — Studi kasus UMKM, daftar fitur (*Must-Have / Nice-to-Have / Out of Scope*), dan status verifikasi data toko.
2. `docs/ARCHITECTURE.md` — Peta file saat ini, daftar *technical debt*, audit lisensi, dan target struktur folder.
3. `docs/VIBECODING_LOG.md` — Catatan iterasi AI & validasi manusia (digunakan untuk penilaian **Implementasi VibeCoding 20%** dan materi video showcase).

## 2. Konteks Proyek & Bobot Penilaian Lomba

* **Ajang:** Lomba Pengembangan Landing Page UMKM berbasis Vibe Coding — Universitas Islam Indonesia (UII).
* **Kategori UMKM:** Florist / Buket *(objek final sedang menunggu konfirmasi pemilik; saat ini memakai **SunnyRose Florist** sebagai data acuan sementara)*.
* **Bobot Penilaian Resmi:**
  * Kesesuaian Tema & Ide: **15%**
  * Fungsionalitas: **25%**
  * UI/UX Design: **15%**
  * Kreativitas & Inovasi: **25%**
  * Implementasi VibeCoding: **20%**

## 3. Aturan Wajib (*Hard Guardrails*)

1. **Frontend-Only (Tanpa Backend):**
   Jangan membangun backend, database, autentikasi, payment gateway, atau pengecekan stok/slot kalender real-time. Seluruh alur transaksi berakhir di **Unduh PNG referensi visual** + **draf pesan WhatsApp terstruktur** (`https://wa.me/...`).
2. **Prinsip *Brand-Agnostic* (Data Terpusat):**
   Karena objek florist final masih menunggu konfirmasi, **jangan menyebarkan data spesifik toko** (nama brand, nomor WhatsApp, alamat, daftar produk, harga, aturan toko) secara *hardcode* di banyak file. Pada Tahap 2, pusatkan seluruh data tersebut di satu file konfigurasi (`src/data/store.js`) agar mudah diverifikasi atau ditukar ke florist cadangan tanpa membongkar desain/fitur.
3. **Dilarang Mengarang Data UMKM:**
   Pisahkan dengan tegas label **`[TERVERIFIKASI]`** dan **`[MENUNGGU KONFIRMASI]`**. Jangan mengarang harga, promo, testimoni pelanggan, tahun berdiri, stok, maupun klaim legalitas (NIB/Halal/dll.).
4. **Kepatuhan Hak Cipta & Orisinalitas (Ketentuan Lomba #5):**
   * Dilarang menyalin atau mendekonstruksi kode situs pihak ketiga tanpa lisensi yang kompatibel.
   * Dilarang mengaku sebagai pembuat karya/aset pihak ketiga.
   * Jika memakai library atau font berlisensi terbuka (`three`, `lenis`, `gsap`, `Fraunces`, `Cormorant Garamond`, `DM Sans`, `Pinyon Script`), pertahankan file lisensinya di `assets/`.
   * Modul warisan yang memiliki catatan referensi pihak ketiga wajib diaudit/ditulis ulang bersih pada Tahap 2 (lihat `docs/ARCHITECTURE.md`).
5. **Kebersihan CSS & Kode:**
   * **Dilarang** menambah file CSS baru hanya untuk menimpa file lama dengan `!important`.
   * Ubah langsung file CSS/JS sumber yang relevan; hapus kode mati (*dead code*) dan selector usang, jangan dibiarkan menumpuk.
6. **Performa, Aksesibilitas & Pengujian:**
   * Pertahankan dukungan `prefers-reduced-motion: reduce`.
   * Jaga maksimal **1 konteks WebGL aktif per viewport** (context lazy-loading untuk model 3D buket sudah diterapkan).
   * Pastikan semua fitur interaktif berjalan mulus di **Desktop** dan **Mobile** (terutama interaksi sentuh *drag-and-drop* Studio Buket).
   * **Wajib** menguji aplikasi melalui server HTTP lokal (bukan `file://`), karena pemuatan `.glb` dan chunk `.min.js` membutuhkan HTTP.

## 4. Perintah Build & Preview

```bash
npm ci               # install dependency (gsap, lenis, three, esbuild)
npm run build        # menjalankan node build.cjs -> menghasilkan bundle.js & *.min.js
node publish.cjs     # menyalin output produksi ke folder dist/
npx serve .          # preview lokal root via HTTP (atau: npx serve dist)
```

> Catatan: Saat mengubah `app.js`, `studio.js`, `journey.js`, `petal-touch.js`, `flight.js`, atau aset yang di-bundle, **selalu jalankan `npm run build`** sebelum menguji hasil akhir.

## 5. Alur Kerja Wajib Setelah Setiap Iterasi

Setiap kali menyelesaikan 1 fitur, perbaikan bug, atau refactor bermakna:

1. Uji fungsi secara langsung di browser (Desktop & Mobile) via HTTP server.
2. Tambahkan 1 entri baru di `docs/VIBECODING_LOG.md` dengan format: **Tanggal | PIC | Masalah/Target | Strategi AI/Prompt | Hasil | Validasi & Koreksi Manusia**.
3. Gunakan pesan commit Git yang jelas dan deskriptif (1 commit = 1 perubahan terukur).
4. Jika mengubah perilaku fitur atau cakupan data, perbarui `docs/PRD.md` agar tidak pernah usang.
