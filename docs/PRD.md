# PRD — Landing Page Interaktif UMKM Florist (*Studio Buket Custom*)

> **Status Dokumen:** `DRAFT v1.0` — 22 Desember 2026
> **Objek UMKM:** Kategori **Florist / Buket** (data acuan sementara: **SunnyRose Florist**, Purwokerto Utara — **menunggu konfirmasi resmi partner**; arsitektur dirancang *brand-agnostic* agar mudah ditukar ke florist cadangan jika diperlukan).
> **Tim:** Tim *Zhangg bebas katanya* — SMK Telkom Purwokerto (XI PPLG 2)
> **Ajang:** Lomba VibeCoding Landing Page UMKM — Universitas Islam Indonesia (UII)

---

## 1. Ringkasan Eksekutif & Tujuan Lomba

Membangun **landing page interaktif berbasis frontend** yang menjembatani kesenjangan digital UMKM florist lokal: mengubah pengalaman jualan yang sebelumnya terbatas pada media sosial, tautan *link-in-bio*, dan katalog PDF Google Drive menjadi **etalase brand profesional dengan Studio Buket *custom* bergaya *avatar customizer***.

### Pemetaan terhadap Bobot Penilaian UII

| Aspek Penilaian | Bobot | Strategi Produk |
|---|---|---|
| Kesesuaian Tema & Ide | **15%** | Studi kasus *digital gap* nyata UMKM florist: IG rapi tapi belum punya website resmi & katalog masih PDF GDrive. |
| Fungsionalitas | **25%** | Filter katalog cepat, Quiz pencari buket 4 langkah, preview 3D & foto asli inline, **Studio Buket drag-and-drop → PNG + draf WA**, serta panduan pesan. |
| UI/UX Design | **15%** | Arah visual editorial hangat (*anti-slop*), tipografi berkarakter, navigasi jelas, responsif Desktop & HP, bebas modal yang mengganggu. |
| Kreativitas & Inovasi | **25%** | Hero mawar 3D prosedural + kupu-kupu, Quiz cat air, tur buket 3D, dan **Avatar-Style Bouquet Customizer** dengan kategori item lengkap. |
| Implementasi VibeCoding | **20%** | Workflow terstruktur (`AGENTS.md`, `PRD.md`, `ARCHITECTURE.md`, `VIBECODING_LOG.md`), iterasi teknis tercatat di Git, dan validasi manusia pada data/lisensi. |

---

## 2. Studi Kasus: Masalah Nyata vs Solusi Landing Page

| Masalah Nyata UMKM Florist (*Before*) | Dampak ke Pembeli & Pemilik | Solusi di Landing Page (*After*) |
|---|---|---|
| **1. Digital Branding Gap** | Usaha offline & Instagram sudah berjalan rapi, tetapi belum memiliki website resmi sendiri (hanya *link-in-bio*). Kredibilitas brand belum maksimal di luar medsos. | Landing page editorial khusus florist dengan cerita visual, navigasi terpusat, lokasi, dan tautan resmi. |
| **2. Katalog PDF di Google Drive** | File berat di HP, tidak bisa difilter, pembeli harus *zoom-in*, *screenshot*, lalu pindah ke WhatsApp untuk bertanya ulang. | **Katalog Web Interaktif** + **Filter Cepat** + **Quiz 4 Langkah** + preview 3D dan tombol **Lihat Foto Asli** langsung di halaman tanpa download PDF. |
| **3. Friksi *Custom Bouquet*** | Pembeli kesulitan menjelaskan bayangan susunan buket custom lewat teks chat; admin harus menebak warna, isi, dan jenis wrapping berulang kali. | **Studio Buket (*Avatar-Style Customizer*)**: susun wadah/kertas, bunga, snack, aksesoris, atau uang secara drag-and-drop → **Unduh PNG referensi** + **draf pesan WhatsApp terstruktur**. |
| **4. Pertanyaan Berulang di Chat** | Admin kewalahan menjawab pertanyaan yang sama (cara pesan, perawatan bunga, biaya kartu/revisi, batas jam kirim). | Bagian **Panduan Pemesanan** interaktif (accordion) sebelum pelanggan menghubungi WhatsApp. |

---

## 3. Ruang Lingkup Fitur (Frontend-Only)

### A. *Must-Have* (Wajib di Versi Lomba)

1. **Editorial Hero & Brand Storytelling**
   * Mawar 3D prosedural yang bereaksi terhadap pointer/angin + kupu-kupu dalam 1 konteks WebGL.
   * Fallback gambar & dukungan `prefers-reduced-motion`.
   * CTA utama menuju Quiz Rekomendasi & Katalog.
2. **Interactive Bouquet Finder Quiz (4 Langkah)**
   * Membantu pembeli yang bingung memilih melalui 4 pertanyaan singkat (penerima, momen, jenis isi, nuansa warna).
   * Menampilkan rekomendasi yang langsung mengurutkan ulang katalog.
3. **Katalog Interaktif + Filter Cepat** *(Pengganti PDF GDrive)*
   * **Filter Cepat:** tombol kategori *Semua / Bunga Segar / Buket Camilan / Artifisial*.
   * Showcase interaktif (rotasi 3D `.glb` + navigasi daftar & thumbnail).
   * Toggle **Foto Asli Inline** berbingkai (tanpa popup modal) lengkap dengan harga acuan & tombol WhatsApp per produk.
4. **Studio Buket (*Avatar-Style Customizer*) — Fitur Unggulan**
   User dapat merakit buket seperti menyusun karakter avatar: memilih komponen berdasarkan **kelompok kategori** dan **varian warna**, lalu **drag-and-drop bebas** di kanvas buket (geser ke kiri/tengah/kanan, ubah ukuran, putar, atur urutan lapisan, hapus, undo/redo):
   * **Cover / Wadah & Kertas Wrapping:** pilihan jenis kertas (Cellophane Matte, Kraft, List Emas, Satin/Holo) beserta variasi warna.
   * **Isi Buket Dikelompokkan per Kategori:**
     * **Bunga:** pilihan jenis bunga & variasi warna (mis. mawar merah, mawar putih, aster pink, hortensia biru, gerbera, dll.).
     * **Jajan / Snack:** aneka snack populer, cokelat, permen, dan camilan umum untuk buket.
     * **Aksesoris / Benda:** gelang, boneka mini, atau benda pendukung umum yang biasa dipasang di buket.
     * **Uang (*Money Bouquet*):** pilihan pecahan **Rp5.000, Rp20.000, Rp50.000, Rp100.000** *(menggunakan ilustrasi grafis demo yang jelas berlabel simulasi/referensi agar aman secara aturan & tidak menyerupai uang asli)*.
   * **Pita (*Ribbon*):** pilihan model pita, bahan (Satin, Gingham, Organza), dan variasi warna.
   * **Kartu Ucapan:** input teks ucapan (maks. 160 karakter).
   * **Output Frontend:**
     * **Unduh PNG** hasil susunan custom sebagai referensi visual untuk pengrajin.
     * **Kirim Draf WhatsApp** otomatis berisi ringkasan rapi (inspirasi, daftar isi & jumlah, kertas, pita, isi ucapan) — pembeli tinggal melampirkan file PNG di chat admin.
5. **Panduan Pemesanan & Kontak Resmi**
   * Accordion informasi (cara pesan, perawatan bunga segar, rincian biaya kartu/revisi, pengiriman/pengambilan, ketentuan hampers).
   * Tautan kontak resmi (WhatsApp Admin, Google Maps, Linktree/Instagram).
   * **Footer / Catatan Kredit Ringkas:** informasi hak cipta font/library, catatan aset ilustrasi AI & simulasi demo, serta keterangan objek UMKM.

### B. *Nice-to-Have* (Opsional Ringan — Tetap Frontend-Only)

* **Pilihan Patokan Budget (Opsional):** dropdown rentang budget (mis. `< Rp50.000`, `Rp50.000–Rp100.000`, `Rp100.000–Rp200.000`, `> Rp200.000`) di Studio/Quiz yang hanya disisipkan ke teks draf WhatsApp sebagai referensi awal admin — **bukan** kalkulator harga final mengikat.
* **Info Workshop Merangkai Bunga:** hanya ditambahkan jika partner florist final benar-benar menyelenggarakan dan mengonfirmasi detailnya.

### C. *Out of Scope* (Di Luar Cakupan Landing Page Frontend)

* Sistem booking tanggal/slot kalender real-time & validasi kuota antrean.
* Cek stok otomatis berbasis database.
* Keranjang belanja dengan payment gateway / checkout otomatis.
* Login pengguna atau dashboard admin.

---

## 4. Status Data UMKM (Pemisahan Fakta vs Menunggu Konfirmasi)

> Data di bawah sementara mengacu pada **SunnyRose Florist** sebagai referensi desain awal. Tidak boleh diklaim final sebelum ada izin resmi pemilik.

| Elemen Data | Nilai Acuan Saat Ini | Status | Catatan Tindak Lanjut |
|---|---|---|---|
| Nama Brand | SunnyRose Florist | `[MENUNGGU KONFIRMASI]` | Follow up Admin Marketing (`089525043004`) untuk izin kolaborasi lomba. |
| Nomor WhatsApp Order | `0823 1334 4190` (dari Linktree) | `[MENUNGGU KONFIRMASI]` | Pastikan nomor aktif & boleh dipasang di landing page. |
| Alamat / Lokasi | Karang Bawang, Grendeng, Purwokerto Utara (`H6VX+953`) | `[TERVERIFIKASI PUBLIK]` | Cek ulang tautan Maps & jam operasional terbaru. |
| Daftar Produk & Harga (7 item) | Rp35.000 – Rp200.000 (PDF GDrive hal. 9, 19, 21) | `[MENUNGGU KONFIRMASI]` | Verifikasi apakah harga di PDF masih *up-to-date*. |
| Foto Produk Asli (`sunny-0..6.jpg`) | 7 foto katalog berstiker SunnyRose | `[MENUNGGU KONFIRMASI]` | Wajib izin penggunaan tertulis/chat dari pemilik sebelum tayang/submit. |
| Ketentuan Pesan, Tarif Revisi & Hampers | Dari 2 brosur & PDF hal. 3 | `[MENUNGGU KONFIRMASI]` | Periode hampers di brosur tidak mencantumkan tahun; konfirmasi periode aktif. |
| Foto Hero (`morning.webp`) & Model 3D | Ilustrasi AI & visualisasi demo 3D | `[TERVERIFIKASI DEMO]` | Wajib diberi label transparan sebagai visualisasi/ilustrasi demo. |
| Status & Skala UMKM | Indikasi toko lokal Purwokerto Utara | `[MENUNGGU KONFIRMASI]` | Validasi kepemilikan mandiri saat wawancara pemilik. |

---

## 5. Keterkaitan dengan Video Showcase (3–5 Menit, 1080p 30fps)

| Act Video | Materi dari Web Ini | Target Bobot Juri |
|---|---|---|
| **Act 2 — Masalah (Before)** | Perbandingan alur *IG → Linktree → PDF GDrive (zoom + screenshot)* vs landing page langsung. | Tema & Ide (15%) |
| **Act 3 — Overview (After)** | Hero mawar 3D + kupu-kupu, tipografi `SUNNY ROSE`, transisi *diamond reveal* & 3 band Kontak. | UI/UX (15%) |
| **Act 4 — Live Demo (Desktop & HP)** | Filter cepat katalog, Quiz 4 langkah, rotasi 3D + Foto Asli, dan **highlight utama: Studio Buket Avatar-Style → Unduh PNG → Draf WA**. | Fungsionalitas (25%) & Inovasi (25%) |
| **Act 5 — Proses VibeCoding** | Rangkuman `AGENTS.md`, `PRD.md`, dan `VIBECODING_LOG.md` + bukti commit perbaikan teknis & validasi manusia. | VibeCoding (20%) |

---

## 6. Kriteria Selesai (*Definition of Done*)

* [ ] Izin resmi & verifikasi data partner florist terdokumentasi (chat/surat singkat).
* [ ] Semua fitur *Must-Have* berjalan tanpa error console di Chrome/Edge Desktop & Mobile.
* [ ] Studio Buket memiliki pengelompokan kategori **Cover/Kertas, Bunga, Jajan/Snack, Aksesoris/Benda, Uang (ilustrasi), Pita, dan Kartu Ucapan** dengan *drag-and-drop* mulus + export PNG + draf WA rapi.
* [ ] Audit lisensi/orisinalitas selesai (bebas kode referensi pihak ketiga tanpa izin; kredit & lisensi lengkap).
* [ ] Struktur folder rapi, tidak ada CSS bertumpuk `!important` yang tidak perlu, dan bebas *dead code*.
* [ ] Deployed ke Vercel dan sudah direkam untuk video showcase 3–5 menit.
