# Florist Landing Page · Studio Buket Interaktif

Landing page interaktif berbasis *frontend-only* untuk studi kasus **UMKM Florist / Buket** (data acuan sementara: **SunnyRose Florist**, Purwokerto Utara — menunggu konfirmasi resmi partner). Karya dikembangkan oleh **Tim Zhangg bebas katanya** (SMK Telkom Purwokerto, XI PPLG 2) untuk **Lomba VibeCoding Landing Page UMKM — Universitas Islam Indonesia (UII)**.

> Panduan AI & alur kerja tim: lihat [AGENTS.md](AGENTS.md), [docs/PRD.md](docs/PRD.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), dan [docs/VIBECODING_LOG.md](docs/VIBECODING_LOG.md).

## Fitur Utama

* **Opening 3D Mawar & Kupu-kupu** dalam 1 konteks WebGL dengan *reduced-motion* fallback.
* **Quiz Rekomendasi 4 Langkah** (*Temukan buketmu*) dengan latar cat air 3D.
* **Tur Katalog Buket 3D (.glb) + Foto Asli Inline** — pengganti katalog PDF Google Drive (tanpa popup modal).
* **Studio Buket Interaktif** (*drag-and-drop*, kertas, pita, kartu ucapan, **Unduh PNG**, dan **draf WhatsApp terstruktur**).
* **Panduan Pemesanan & Kontak Resmi** (aturan pesan, perawatan, tarif tambahan, lokasi Maps, Linktree, WhatsApp).

## Menjalankan Secara Lokal

> **Penting:** Pemuatan model 3D (`.glb`) dan chunk `.min.js` **wajib** melalui server HTTP lokal (bukan membuka `index.html` langsung via `file://`).

```bash
npm ci               # install dependency
npm run build        # build bundle.js, chunk *.min.js, dan styles.css
npm run publish      # salin hasil produksi ke folder dist/
npx serve dist       # jalankan server HTTP lokal
```

## Struktur Proyek

```text
cherrycraft/
├── AGENTS.md           # Aturan main AI & tim (baca sebelum edit)
├── docs/               # PRD, ARCHITECTURE, dan VIBECODING_LOG
├── scripts/            # build.cjs, publish.cjs, wind-light.cjs
├── src/
│   ├── data/store.js   # Single source of truth data toko & katalog
│   ├── js/             # Modul JS aplikasi, 3D, Studio, Quiz, motion
│   └── styles/         # 8 lapisan CSS terurut -> digabung ke styles.css
├── assets/             # Font + file lisensi, GLB, foto katalog, tekstur
├── index.html          # Entry HTML (memuat styles.css & bundle.js)
└── dist/               # Output build produksi untuk deploy Vercel
```

## Sumber Data & Status Verifikasi

* Profil acuan: [Linktree SunnyRose](https://linktr.ee/sunnyrose.florist), [Google Maps](https://share.google/j2diwQa1Up3wHyavK), katalog PDF Google Drive (hal. 9, 19, 21).
* Data harga, izin foto katalog, nomor WhatsApp order, dan aturan hampers sedang menunggu konfirmasi resmi pemilik sebelum publikasi final. Lihat tabel lengkap di [docs/PRD.md](docs/PRD.md).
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
| `src/js/type-garden.js` | Adaptasi efek tipografi botanikal (*Type Garden* — Akshat Agarwal); cek lisensi akhir sebelum submit |

Untuk hosting, gunakan Vercel (sudah dikonfigurasi di `vercel.json`) agar kompresi Brotli/gzip aktif otomatis.
