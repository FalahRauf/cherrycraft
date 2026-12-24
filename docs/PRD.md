# PRD — Landing Page Interaktif UMKM Florist (*Studio Buket Custom*)

> **Status Dokumen:** `v2.1 (Tahap 4 — Jasmine Bouquet + Studio Bunchy-Inspired)` — 24 Desember 2026
> **Objek UMKM** Jasmine Bouquet, Purwokerto. [TERVERIFIKASI oleh pengguna] Instagram @jasmine_bouquett serta dua pin Google Maps, Unsoed dan UMP.
> **Pilih cabang** membuka peta satelit Esri dari beranda dan Kontak. Pilihan tersimpan lokal dan masuk draf WhatsApp. Gerakan perspektif 2,65 detik dinonaktifkan bila pengguna memilih pengurangan gerak.
> **[MENUNGGU KONFIRMASI]** Foto, harga, ketentuan, jam dan kontak. Nomor sementara bersumber dari https://id.scribd.com/document/1026546716/Money-Bouquet-2. Semua penyebutan SunnyRose di bawah merupakan riwayat prototipe.
> **Tim:** Tim *Zhangg bebas katanya* — SMK Telkom Purwokerto (XI PPLG 2)
> **Ajang:** Lomba VibeCoding Landing Page UMKM — Universitas Islam Indonesia (UII)

---

## 1. Ringkasan Eksekutif & Tujuan Lomba

Membangun **landing page interaktif berbasis frontend** yang menjembatani kesenjangan digital UMKM florist lokal: mengubah pengalaman jualan yang sebelumnya terbatas pada media sosial, tautan *link-in-bio*, dan katalog PDF Google Drive menjadi **etalase brand profesional dengan Studio Buket *custom* bergaya *avatar customizer***.

### Pemetaan terhadap Bobot Penilaian UII

| Aspek Penilaian | Bobot | Strategi Produk |
|---|---|---|
| Kesesuaian Tema & Ide | **15%** | Studi kasus *digital gap* nyata UMKM florist: IG rapi tapi belum punya website resmi & katalog masih PDF GDrive. |
| Fungsionalitas | **25%** | Filter katalog cepat (kategori, budget, Same-Day), Wishlist & Bandingkan 2 buket, Quiz 4 langkah sinkron dinamis, preview 3D & foto asli inline, **Studio Buket avatar-style → Order Blueprint PNG + QR `?racik=` + draf WA**, Info Toko WIB, Tips Perawatan, dan Asisten Lokal. |
| UI/UX Design | **15%** | Arah visual editorial hangat (*anti-slop*), tipografi berkarakter, navigasi jelas, transisi halus, responsif Desktop & HP, bebas modal yang mengganggu. |
| Kreativitas & Inovasi | **25%** | Hero mawar 3D prosedural + kupu-kupu, Quiz cat air, tur buket 3D, **peta cabang Unsoed/UMP (Street View + transisi satelit Esri)**, **Studio Buket *Auto-Arrangement* bergaya Bunchy (14 sprite foto studio + *phyllotaxis* + *tap-to-remove*)**, **Auto Color-Match foto outfit/kebaya lokal**, **Order Blueprint Ticket PNG + QR binary v3**, toggle latar wisuda, dan Asisten Florist lokal tanpa API key. |
| Implementasi VibeCoding | **20%** | Workflow terstruktur (`AGENTS.md`, `PRD.md`, `ARCHITECTURE.md`, `VIBECODING_LOG.md`), orkestrasi subagent paralel dengan kepemilikan file terpisah, iterasi tercatat di Git, dan validasi manusia pada data/lisensi. |

---

## 2. Studi Kasus: Masalah Nyata vs Solusi Landing Page

| Masalah Nyata UMKM Florist (*Before*) | Dampak ke Pembeli & Pemilik | Solusi di Landing Page (*After*) |
|---|---|---|
| **1. Digital Branding Gap** | Usaha offline & Instagram sudah berjalan rapi, tetapi belum memiliki website resmi sendiri (hanya *link-in-bio*). Kredibilitas brand belum maksimal di luar medsos. | Landing page editorial khusus florist dengan cerita visual, navigasi terpusat, status jam operasional WIB, lokasi, dan tautan resmi. |
| **2. Katalog PDF di Google Drive** | File berat di HP, tidak bisa difilter, pembeli harus *zoom-in*, *screenshot*, lalu pindah ke WhatsApp untuk bertanya ulang. | **Katalog Web Interaktif** + **Filter Cepat** (kategori, budget, Same-Day) + **Wishlist & Bandingkan 2 Buket** + **Quiz 4 Langkah** + preview 3D & **Foto Asli Inline** tanpa download PDF. |
| **3. Friksi *Custom Bouquet*** | Pembeli kesulitan menjelaskan bayangan susunan buket custom lewat teks chat; admin harus menebak warna, isi, dan jenis wrapping berulang kali. | **Studio Buket (*Avatar-Style Customizer*)**: susun wadah, kertas, bunga, snack, aksesoris, atau uang secara drag-and-drop → **Order Blueprint Ticket PNG + QR Code link racikan (`?racik=`)** + **draf pesan WhatsApp terstruktur**. |
| **4. Pertanyaan Berulang di Chat** | Admin kewalahan menjawab pertanyaan yang sama (cara pesan, perawatan bunga, pembayaran, batas jam kirim). | Bagian **Panduan Pemesanan** interaktif (accordion), **Tips Perawatan 4 Kategori**, **Info Pembayaran Resmi**, dan **Asisten Florist Lokal** sebelum pelanggan menghubungi WhatsApp. |

---

## 3. Ruang Lingkup Fitur (Frontend-Only — Status Tahap 3)

### A. *Must-Have* (Sudah Diimplementasikan di Kode)

1. **Editorial Hero & Brand Storytelling**
   * Mawar 3D prosedural (39 kelopak reaktif angin/kursor) + rig kupu-kupu enamel dalam **1 konteks WebGL tunggal** (`.dawn canvas`).
   * Pembuka tipografi `SUNNY ROSE`, fallback statis, serta dukungan `prefers-reduced-motion`.
2. **Interactive Bouquet Finder Quiz (4 Langkah)**
   * 4 pertanyaan singkat (penerima, momen, jenis isi, nuansa warna) di atas adegan cat air 3D.
   * Perhitungan rekomendasi **sinkron dinamis** ke `STORE.catalog[i].quizProfile` di `src/data/store.js`, lalu langsung mengurutkan ulang daftar katalog.
3. **Katalog Interaktif Zig-Zag 5 Buket + Filter Cepat** *(Pengganti PDF GDrive)*
   * **5 Buket Bunga Pilihan (berakhir di Mawar Putih; item camilan dihapus dari katalog utama):** `Rosé Artifisial`, `Krem Emas`, `Aster Merah Muda`, `Hortensia Biru`, dan `Mawar Putih`. (Buket camilan tetap tersedia sebagai template simulasi di Studio Buket.)
   * **Layout Zig-Zag Vertikal:** seluruh 5 baris tampil berurutan dari atas ke bawah — **Baris 1 (buket kiri · teks kanan) → Baris 2 (teks kiri · buket kanan) → Baris 3 (kiri) → Baris 4 (kanan) → Baris 5 (kiri)** — dengan satu model 3D `.glb` *lazy-load* yang melayang diagonal mengikuti scroll, berputar `360°` penuh (*front-facing* di tiap baris), dan menampilkan animasi *Whirl-Bloom* + semburan kelopak bunga Canvas 2D (`petal-burst.js`) saat berganti buket.
   * **Filter Kategori:** *Semua / Bunga Segar / Artifisial / Uang / Bloombox / Gift Box* (kategori tanpa item di katalog acuan menampilkan *empty state* yang mengarah ke template Studio).
   * **Filter Rentang Budget:** *Semua Budget / `< Rp60rb` / `Rp60rb–100rb` / `> Rp100rb`*.
   * **Toggle `Same-Day`:** terikat flag `STORE.features.showSameDayFilter` dan berstatus **`[MENUNGGU KONFIRMASI]`** (`sameDayConfirmed: false`) agar tidak diklaim final sebelum dikonfirmasi toko.
   * **Kartu Penjelasan & Harga + Aksi:** kartu editorial berbingkai menampilkan estimasi harga, jenis, spesifikasi singkat, deskripsi, tombol **Rangkai versi ini ↗** (sinkron eksplisit ke preset Studio Buket terkait), **Foto referensi ↗** berbingkai inline, serta **Wishlist `♡` & Bandingkan 2 Buket**.
4. **Studio Buket (*Bunchy-Inspired Auto-Arrangement Customizer*) — Fitur Unggulan**
   User merangkai buket seintuitif memilih bunga asli lewat **3 tampilan *bottom-bar*** (`Isi Buket`, `Wadah & Pita`, `Ucapan`), lalu engine otomatis menyusun buket dengan *golden-angle phyllotaxis*, *color dispersion*, *circle packing*, *auto-greenery*, dan fisika pegas (**maks. 30 tangkai/isi**, *tap-to-remove* langsung di kanvas + toast `Urungkan` 6 detik, tombol *Undo/Redo* 45 riwayat, tombol *Shuffle* `seed`, serta ringkasan `#stem-sheet` dari pill `#count`):
   * **3 Wadah:** *Buket Tangan*, *Bloombox Tabung*, dan *Gift Box*.
   * **Cover & Kertas Wrapping:** 4 jenis kertas (*Cellophane Matte*, *Kraft*, *List Emas*, *Satin / Holo*) dengan variasi warna masing-masing.
   * **18 Bentuk Dasar (`0..17`) + 14 Sprite Foto Studio `.webp` + *Color Tinting* (Tanpa Merek Dagang Asli):**
     * **Populer (15 *quick-pick* 1 ketuk):** kartu lingkaran foto bergaya Bunchy (*grid* 4 kolom di Desktop, *horizontal swipe strip* 1 baris di Mobile).
     * **Bunga (8 sprite foto studio):** Mawar, Aster, Hortensia, Gerbera, Anyelir, Matahari, Ranunculus, Tulip.
     * **Daun (3 sprite foto studio + toggle `Daun Otomatis`):** Eucalyptus, Baby's Breath, Pakis Hijau.
     * **Jajan / Snack (4 generik bebas merek):** Cokelat Bar, Snack Pouch, Biskuit Box, Permen Loli + kolom catatan merek pilihan.
     * **Aksesoris (2):** Boneka Mini, Topper Aksen.
     * **Uang (1):** Kipas Uang dengan pecahan **Rp5.000, Rp20.000, Rp50.000, Rp100.000** *(berlabel jelas `ILUSTRASI` & `CONTOH`, bukan uang asli)*.
   * **Kompositor Softbox Canvas 2D (8 Pass):** bayangan dinding/kontak → wadah belakang → tangkai Bezier → daun/filler → *backing foliage* (*cavity AO* + *throat fade*) → *inter-bloom AO* → *unified bloom dome lighting* → wadah depan, pita, & kartu ucapan mini.
   * **5 Template Cepat + `Kejutkan ✨`:** *Bunga* (default 14 tangkai kertas krem & pita sage), *Snack*, *Money*, *Mix*, *Kosong* (serta preset *Bloombox*, *Gift Box*, dan 7 preset katalog).
   * **Pita (*Ribbon*):** 3 model (*Klasik*, *Ganda*, *Minimalis*) × 3 bahan (*Satin*, *Gingham*, *Organza*) × 8 warna.
   * **Kartu Ucapan:** input teks (maks. 160 karakter) yang ikut tampil sebagai kartu mini di kanvas, Blueprint PNG (`JB-XXXX` + nama cabang terpilih), dan draf WA.
   * **Ketahanan & Umpan Balik:** *auto-save* draf otomatis ke `localStorage` (`sr_studio_draft_v3`, dengan fallback baca `v2`) dan indikator **`"Memuat…"`** pada tombol unduh sebelum chunk/sprite siap.
5. **Panduan Pemesanan, Info Toko Real-Time WIB & Kredit**
   * **Status Buka/Tutup Real-Time WIB** (`Asia/Jakarta`, diperbarui tiap 60 detik) pada band kontak — disertai label `(estimasi)` karena jam operasional belum diverifikasi pemilik.
   * **Tips Perawatan 4 Kategori:** *Bunga Segar*, *Bunga Artifisial*, *Buket Camilan*, *Buket Uang*.
   * **Info Pembayaran Resmi** tanpa tombol bayar langsung (konfirmasi admin via WA lebih dulu, transfer/e-wallet/QRIS resmi dikirim admin, aturan DP/batal).
   * **Accordion Panduan (01–05)**, tautan resmi (WhatsApp, Google Maps, Linktree), dan **Colophon Kredit** di bagian bawah band kontak (library, font, disclaimer ilustrasi demo & status data UMKM).

### B. Inovasi Unggulan & UX Tambahan (Opsi A — Sudah Diimplementasikan di Kode)

1. **Auto Color-Match Foto Outfit / Kebaya (100% Lokal):** analisis warna dominan foto menggunakan Canvas API di browser (*k-means* + jarak warna persepsi *redmean*, nol unggah ke server) untuk menyarankan kombinasi kertas, pita, dan bunga yang serasi.
2. **Order Blueprint Ticket PNG (`1100 × 1780`) + QR Code Link Racikan (`?racik=`) & Salin Link:** ekspor tiket referensi visual lengkap (kode draf `JB-XXXX`, tanggal, pratinjau buket berlatar krem bersih, ringkasan isi/kertas/pita/ucapan, cabang terpilih `Unsoed`/`UMP`, dan QR ISO/IEC 18004 mandiri dengan encoding **binary v3** kompak `7B header + 4B/item` termasuk `seed` & `autoGreenery` sehingga muat hingga **30 isi** dalam kapasitas QR Version 10-L / 271 byte; kompatibel mundur dengan `v2`/`v1`) + tombol *Salin Link* untuk membuka ulang racikan yang sama via deep-link `?racik=`.
3. **Toggle Latar Pratinjau Wisuda:** *Studio Krem* / *Toga Hitam* / *Outdoor Terang* untuk membantu pembeli membayangkan kontras buket saat difoto (tidak memengaruhi latar krem pada Blueprint PNG ekspor).
4. **Indikator Skala Ukuran:** badge proporsi otomatis **Petite – Compact – Medium – Grand** berdasarkan bobot visual & skala tiap isi.
5. **Generator Ide Kartu Ucapan:** rekomendasi kalimat berdasarkan penerima (*Sahabat*, *Pasangan*, *Keluarga*, *Dosen*) dan nada (*Tulus*, *Lucu*, *Sopan*).
6. **4 Palet *"Serasikan Warna"*:** satu klik untuk menyetel *Soft Pastel*, *Warm Earth*, *Monokrom*, atau *Ceria* ke kertas, pita, dan aksen bunga.
7. **Arti Bunga & Makna Warna:** keterangan makna singkat tiap bentuk/palet saat dipilih di Studio.
8. **Wishlist & Bandingkan 2 Buket:** simpan favorit lokal (`sr_wishlist_v1`) dan *drawer* perbandingan berdampingan untuk maksimal 2 item katalog.
9. **Opsi Draf WhatsApp Terstruktur:** centang *Kado Kejutan (tanpa nota harga)*, pilihan pengambilan (*Ambil di Toko* / *Kirim Kurir / Ojol*), dan **Patokan Budget** opsional (hanya patokan awal admin, bukan kalkulator harga final).
10. **Asisten Florist Lokal:** panel bantu 100% *rule-based* (`src/js/assistant.js`, nol API key, nol panggilan jaringan) dengan *quick chips* (*Wisuda*, *Ulang Tahun*, *Budget < Rp100rb*, *Money Bouquet*, *Jam Buka & Lokasi*, *Cara Pesan*) yang dapat memfilter katalog, menerapkan template/palet Studio, atau melompat ke bagian terkait.

### C. *Out of Scope* (Tetap Di Luar Cakupan Frontend-Only)

* Backend, database, login pengguna, atau dashboard admin.
* Sistem booking tanggal/slot kalender real-time & cek kuota/stok otomatis berbasis server.
* Payment gateway / checkout otomatis / QRIS dinamis.
* Customizer 3D real-time di dalam editor Studio (editor tetap 2D *avatar-style* agar ringan di mobile; 3D hanya untuk showcase katalog `.glb` & hero).
* Penggunaan logo/kemasan merek snack asli maupun scan/foto uang asli.
* Pemanggilan API key AI eksternal di sisi klien.

---

## 4. Status Data UMKM (Pemisahan Fakta vs Menunggu Konfirmasi)

> Data di bawah sementara mengacu pada **SunnyRose Florist** sebagai referensi desain awal. Tidak boleh diklaim final sebelum ada izin resmi pemilik.

| Elemen Data | Nilai Acuan Saat Ini | Status | Catatan Tindak Lanjut |
|---|---|---|---|
| Nama Brand | SunnyRose Florist | `[MENUNGGU KONFIRMASI]` | Follow up Admin Marketing (`089525043004`) untuk izin kolaborasi lomba. |
| Nomor WhatsApp Order | `0823 1334 4190` (dari Linktree) | `[MENUNGGU KONFIRMASI]` | Pastikan nomor aktif & boleh dipasang di landing page. |
| Alamat / Lokasi | Karang Bawang, Grendeng, Purwokerto Utara (`H6VX+953`) | `[TERVERIFIKASI PUBLIK]` | Cek ulang tautan Maps & jam operasional terbaru. |
| Jam Operasional & Same-Day | Estimasi `09:00–17:00 WIB`, batas `16:30 WIB` (`hours.verified: false`, `sameDayConfirmed: false`) | `[MENUNGGU KONFIRMASI]` | Konfirmasi jam buka, hari libur, dan ketersediaan layanan Same-Day. |
| Daftar Produk & Harga (5 item bunga) | Rp70.000 – Rp200.000 (camilan dihapus dari katalog utama; hanya di Studio) | `[MENUNGGU KONFIRMASI]` | Verifikasi apakah harga di PDF masih *up-to-date*. |
| Foto Produk Asli (`sunny-0,1,2,5,6.jpg`) | 5 foto katalog bunga aktif | `[MENUNGGU KONFIRMASI]` | Wajib izin penggunaan tertulis/chat dari pemilik sebelum tayang/submit. |
| Ketentuan Pesan, Tarif Revisi, Pembayaran & Hampers | Dari 2 brosur & PDF hal. 3 | `[MENUNGGU KONFIRMASI]` | Konfirmasi periode hampers aktif & rincian rekening/QRIS resmi (tidak ditaruh di web sebelum izin). |
| Foto Hero (`morning.webp`) & Model 3D | Ilustrasi AI & visualisasi demo 3D | `[TERVERIFIKASI DEMO]` | Wajib diberi label transparan sebagai visualisasi/ilustrasi demo (sudah dicantumkan di colophon). |
| Aset Snack & Uang di Studio | Ilustrasi vektor generik bebas merek & berlabel `ILUSTRASI` / `CONTOH` | `[TERVERIFIKASI DEMO]` | Aman untuk simulasi visual custom bouquet. |
| Status & Skala UMKM | Indikasi toko lokal Purwokerto Utara | `[MENUNGGU KONFIRMASI]` | Validasi kepemilikan mandiri saat wawancara pemilik. |

---

## 5. Keterkaitan dengan Video Showcase (3–5 Menit, 1080p 30fps)

| Act Video | Materi dari Web Ini | Target Bobot Juri |
|---|---|---|
| **Act 2 — Masalah (Before)** | Perbandingan alur *IG → Linktree → PDF GDrive (zoom + screenshot)* vs landing page langsung. | Tema & Ide (15%) |
| **Act 3 — Overview (After)** | Hero mawar 3D + kupu-kupu, tipografi `SUNNY ROSE`, transisi *diamond reveal*, 3 band Kontak WIB & colophon. | UI/UX (15%) |
| **Act 4 — Live Demo (Desktop & HP)** | Filter cepat katalog + Bandingkan 2 buket, Quiz 4 langkah, rotasi 3D + Foto Asli, **highlight utama: Studio Buket Avatar-Style (Auto Color-Match + template + QR Blueprint PNG + Draf WA)**, serta Asisten Lokal. | Fungsionalitas (25%) & Inovasi (25%) |
| **Act 5 — Proses VibeCoding** | Rangkuman `AGENTS.md`, `PRD.md`, `ARCHITECTURE.md`, dan `VIBECODING_LOG.md` + bukti orkestrasi subagent paralel & perbaikan bug teknis nyata. | VibeCoding (20%) |

---

## 6. Kriteria Selesai (*Definition of Done*)

* [ ] Izin resmi & verifikasi data partner florist terdokumentasi (chat/surat singkat).
* [x] Seluruh fitur *Must-Have* dan inovasi Opsi A diimplementasikan *frontend-only* (tanpa backend, tanpa API key) serta data toko terpusat di `src/data/store.js`.
* [x] Studio Buket memiliki 3 tampilan *bottom-bar* (**Isi Buket** 6 kategori *Populer/Bunga/Daun/Snack/Aksesoris/Uang* + `Daun Otomatis`, **Wadah & Pita**, **Ucapan**), 3 wadah, 18 bentuk dasar + 14 sprite foto studio `.webp` + *color tinting*, *auto-arrangement phyllotaxis*, *tap-to-remove*, *Shuffle*, *Undo/Redo*, maks. 30 tangkai/isi, *auto-save* `localStorage` (`sr_studio_draft_v3`), Order Blueprint PNG (`JB-XXXX` + cabang) + QR binary v3 `?racik=`, serta draf WA rapi.
* [x] Pengujian menyeluruh browser (Desktop `1440×900` & Mobile `390×844`) tanpa error console/network untuk integrasi **Jasmine Bouquet** (`branch-map.js` Unsoed/UMP) & Studio Buket Tahap 4.
* [ ] Audit lisensi/orisinalitas akhir selesai (review `type-garden.js`, orisinalitas `journey.js`/`journey-scene.js`, serta izin foto katalog).
* [x] Struktur folder rapi (`src/`, `scripts/`, `docs/`), **10 lapisan CSS** terurut (`01-base.css` s.d. `10-branch-map.css`) tanpa file override baru `!important`, dan build produksi (`npm run build && npm run publish`) berhasil menghasilkan `dist/`.
* [ ] Final deploy ke Vercel setelah verifikasi Tahap 3 dan rekaman video showcase 3–5 menit.

### Pratinjau jalan dan perpindahan cabang
Peta dibuka pada panorama Google Street View dari listing cabang. Pengunjung bisa menggeser pandangan atau beralih ke Satelit. Saat memilih cabang lain, kamera naik dan melintas di atas citra Esri, lalu membuka panorama tujuan. Mode pengurangan gerak melewati penerbangan. Kedua penyedia peta membutuhkan internet.
