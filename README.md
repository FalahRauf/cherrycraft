# Florist Landing Page · Studio Buket Interaktif

Landing page interaktif berbasis *frontend-only* untuk studi kasus **UMKM Florist / Buket** (data acuan sementara: **SunnyRose Florist**, Purwokerto Utara — menunggu konfirmasi resmi partner). Karya dikembangkan oleh **Tim Zhangg bebas katanya** (SMK Telkom Purwokerto, XI PPLG 2) untuk **Lomba VibeCoding Landing Page UMKM — Universitas Islam Indonesia (UII)**.

> Panduan AI & alur kerja tim: lihat [AGENTS.md](AGENTS.md), [docs/PRD.md](docs/PRD.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), dan [docs/VIBECODING_LOG.md](docs/VIBECODING_LOG.md).

## Fitur Utama

* **Opening 3D Mawar & Kupu-kupu** dalam 1 konteks WebGL tunggal dengan *reduced-motion* fallback.
* **Quiz Rekomendasi 4 Langkah** (*Temukan buketmu*) sinkron dinamis ke `STORE.catalog` dengan latar cat air 3D.
* **Tur Katalog Buket 3D (.glb) + Foto Asli Inline** — dilengkapi **Filter Cepat** (kategori, rentang budget, toggle Same-Day berstatus menunggu konfirmasi), **Wishlist**, dan **Bandingkan 2 Buket**.
* **Studio Buket Custom 2D (*Avatar-Style*)** — 7 tab kategori (*Cover, Bunga, Snack, Aksesoris, Uang, Pita, Ucapan*), 3 wadah (*Buket Tangan, Bloombox Tabung, Gift Box*), 15 bentuk dasar + *color tinting*, urutan 9 lapis otomatis, 5 template cepat, *Undo/Redo*, maks. 16 isi, dan *auto-save* `localStorage`.
* **Inovasi Pendukung Lokal (Tanpa API Key / Tanpa Backend)** — **Auto Color-Match Foto Outfit/Kebaya** (Canvas API lokal), **Order Blueprint Ticket PNG (`1100 × 1780`) + QR Code Link Racikan (`?racik=` binary v2)**, toggle latar pratinjau wisuda, indikator skala (*Petite–Grand*), 4 palet *Serasikan Warna*, *Greeting Ideas*, makna warna/bunga, dan **Asisten Florist Lokal** (*rule-based*).
* **Panduan Pemesanan & Kontak Resmi** — status buka/tutup real-time WIB (`estimasi`), Tips Perawatan 4 kategori, info pembayaran resmi tanpa tombol bayar langsung, opsi *Kado Kejutan*/pengambilan/patokan budget di draf WhatsApp, lokasi Maps, Linktree, dan colophon kredit.

## Menjalankan Secara Lokal

> **Penting:** Pemuatan model 3D (`.glb`) dan chunk `.min.js` **wajib** melalui server HTTP lokal (bukan membuka `index.html` langsung via `file://`).

```bash
npm ci               # install dependency
npm run build        # build bundle.js, 4 chunk *.min.js, dan styles.css
npm run publish      # salin hasil produksi ke folder dist/
npx serve dist       # jalankan server HTTP lokal
```

## Struktur Proyek

```text
flower/
├── AGENTS.md                 # Aturan main AI & tim (baca sebelum edit)
├── GEMINI.md                 # Konteks kerja proyek untuk Gemini agent
├── docs/                     # PRD (v2.0), ARCHITECTURE, dan VIBECODING_LOG
├── scripts/                  # build.cjs, publish.cjs, wind-light.cjs
├── src/
│   ├── data/
│   │   ├── store.js          # Single source of truth data toko & katalog
│   │   └── studio-catalog.js # Katalog 15 bentuk, palet, template & ucapan Studio
│   ├── js/
│   │   ├── app.js            # Entry utama, filter, wishlist/compare, WIB, 3D tour
│   │   ├── studio.js         # Engine Studio Buket + Order Blueprint PNG
│   │   ├── studio-sprites.js # Renderer sprite/vektor, LRU cache & alpha hit-test
│   │   ├── color-match.js    # Auto Color-Match outfit lokal (Canvas API)
│   │   ├── qr.js             # QR ISO/IEC 18004 mandiri + binary v2 ?racik=
│   │   ├── assistant.js      # Asisten Florist Lokal (rule-based, nol API key)
│   │   └── ...               # journey, petal-touch, flight, split, motion, type-garden, aset
│   └── styles/               # 9 lapisan CSS (01-base.css s.d. 09-stage3.css) -> styles.css
├── assets/                   # Font + file lisensi, 7 GLB, foto katalog, tekstur
├── index.html                # Entry HTML (memuat styles.css & bundle.js)
└── dist/                     # Output build produksi untuk deploy Vercel
```

## Sumber Data & Status Verifikasi

* Profil acuan: [Linktree SunnyRose](https://linktr.ee/sunnyrose.florist), [Google Maps](https://share.google/j2diwQa1Up3wHyavK), katalog PDF Google Drive (hal. 9, 19, 21).
* Data harga, izin foto katalog, nomor WhatsApp order, jam operasional WIB, layanan Same-Day, aturan pembayaran, dan jadwal hampers sedang menunggu konfirmasi resmi pemilik sebelum publikasi final. Lihat tabel lengkap di [docs/PRD.md](docs/PRD.md).
* Seluruh data toko dipusatkan di `src/data/store.js` agar mudah diverifikasi atau diganti ke florist cadangan tanpa mengubah struktur kode.

## Lisensi & Atribusi

| Komponen | Lisensi / Keterangan |
|---|---|
| `three` (`0.170.0`) | MIT License (`assets/three-license.txt`) |
| `lenis` (`1.3.25`) | MIT License (`assets/lenis-license.txt`) |
| `gsap` (`3.15.0`) | Standard GSAP License |
| `Fraunces`, `Cormorant Garamond`, `DM Sans`, `Pinyon Script` | SIL Open Font License 1.1 (`assets/*-license.txt`) |
| `assets/morning.webp` | Ilustrasi fotografis AI |
| Model 3D `.glb` & Studio | Visualisasi demo interaktif; foto di katalog menjadi acuan produk |
| Item Snack & Uang di Studio Buket | Ilustrasi vektor generik bebas merek dagang; uang bertanda jelas **`CONTOH · ILUSTRASI`** (bukan uang asli) |
| `src/js/qr.js` | Encoder QR mandiri ISO/IEC 18004 (nol dependency eksternal) |
| `src/js/type-garden.js` | Adaptasi efek tipografi botanikal (*Type Garden* — Akshat Agarwal); cek lisensi akhir sebelum submit |

Untuk hosting, gunakan Vercel (sudah dikonfigurasi di `vercel.json`) agar kompresi Brotli/gzip aktif otomatis.
