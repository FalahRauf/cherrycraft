# ARCHITECTURE.md — Peta Kode, Audit Teknis & Rencana Refactor

Dokumen ini mencatat **kondisi nyata repo saat ini** (per commit `9921949`), daftar utang teknis & audit kepatuhan lisensi, serta **target struktur bersih** yang akan dieksekusi pada Tahap 2.

---

## 1. Peta File Saat Ini (Kondisi Awal — Datar di Root)

| File / Folder | Peran Saat Ini | Catatan Kondisi |
|---|---|---|
| `index.html` | Struktur halaman utama (Hero, Tour, Studio, Aturan, Kontak) | Memuat **8 file CSS** berurutan (`style.css` s.d. `split.css`). |
| `app.js` | Data 7 produk, 3D GLB showcase, Lenis/GSAP scroll choreography, transisi Monument, wiring Type Garden | Data toko masih *hardcode* di sini; ada `bindHeroGarden()` yang sudah tidak cocok dengan markup. |
| `journey.js` | Quiz rekomendasi 4 langkah + ink-mask sprite + Web Audio | Masih ada selector usang `#koleksi` di `.look`. |
| `journey-scene.js` | Adegan 3D *watercolor* untuk Quiz (`loadPart('watercolor')`) | Ada komentar referensi dekompilasi pihak ketiga. |
| `studio.js` | **Studio Buket** (drag-drop 8 item, 4 jenis kertas, 3 model×3 bahan×8 warna pita, ucapan, export PNG, draf WA) | Belum dikelompokkan per kategori **Bunga / Jajan / Aksesoris / Uang**. |
| `petal-touch.js` | Hero mawar 3D prosedural + shader angin + integrasi kupu-kupu (1 WebGL context) | Sudah rapi & responsif (`phoneRatio` adaptif). |
| `flight.js` | Rig kupu-kupu Baku (`BAKU_WINGS`) | Export `flight()` di bawah hanya no-op. |
| `split.js` | Animasi pembuka tipografi `SUNNY ROSE` | Aktif. |
| `type-garden.js` | Efek tipografi botanikal kanvas (belakang/depan teks) | Ada atribusi adaptasi *Type Garden (Akshat Agarwal)*. |
| `dialed-motion.js` | `textTransition`, `wipe`, `installSnap` + kelas `DialedMotion` | Kelas `DialedMotion` (~215 baris) **tidak terpakai**; ada komentar ekstraksi pihak ketiga. |
| `load.js` | Loader lazy chunk `.min.js` | Aktif. |
| `watercolor.js`, `pieces.js`, `model.js`, `fabric.js`, `wind-*.js`, `wings.json` | Generator / data aset inline 3D & canvas | Berukuran besar; di-bundle ke `*.min.js`. |
| `build.cjs` & `publish.cjs` | Build esbuild (`bundle.js` + `*.min.js`) & copy ke `dist/` | Target deploy Vercel (`vercel.json`). |
| `bundle.js`, `*.min.js` | Output hasil build (saat ini ikut di root) | Sebaiknya dipisahkan ke folder output build agar tidak campur dengan source. |
| `assets/` | Font woff2 + file lisensi OFL/MIT, 7 `sunny-*.glb`, 7 `sunny-*.jpg`, thumbnail, `wc/*.webp` | Total `dist`-equivalent ~22,6 MB (perlu perhatian untuk mobile & Brotli/gzip). |

### Status Implementasi Studio Buket Saat Ini vs Target PRD

| Komponen (`docs/PRD.md`) | Status di `studio.js` Saat Ini | Yang Perlu Dikembangkan (Tahap 3) |
|---|---|---|
| Cover / Wadah & Kertas | **Sudah ada** (4 jenis kertas + warna) | Rapikan label/UX pemilih kertas & opsi wadah bila dibutuhkan. |
| Kategori **Bunga** | **Sebagian** (6 bunga campur rata) | Kelompokkan ke tab/sub-kategori **Bunga** + variasi warna (mis. mawar merah/putih, dll.). |
| Kategori **Jajan / Snack** | **Sebagian** (2 item generik: Snack Biru & Mix) | Kelompokkan ke tab **Jajan/Snack** + variasi item (snack, cokelat, permen). |
| Kategori **Aksesoris / Benda** | **Belum ada** | Tambah tab **Aksesoris** (mis. gelang, boneka mini, dekorasi umum). |
| Kategori **Uang** | **Belum ada** | Tambah tab **Uang** (pecahan Rp5rb, Rp20rb, Rp50rb, Rp100rb — **ilustrasi grafis demo**). |
| Pita (Model, Bahan, Warna) | **Sudah ada** (3 model × 3 bahan × 8 warna) | Pertahankan & uji kenyamanan di HP. |
| Drag-and-Drop Bebas | **Sudah ada** (geser, putar 15°, resize, layer depan, hapus, undo/redo, maks 12 item) | Evaluasi batas maks item jika butuh buket padat (opsional) & uji sentuh mobile. |
| Kartu Ucapan | **Sudah ada** (160 karakter) | Pertahankan & pastikan tampil rapi di PNG ekspor. |
| Unduh PNG + Draf WA | **Sudah ada** | Tambahkan ringkasan kategori yang jelas di teks draf WA (+ patokan budget opsional). |

---

## 2. Daftar *Technical Debt*, Bug & Audit Kepatuhan (Untuk Tahap 2)

### A. Bug & Kode Mati (*Dead Code*)
1. `app.js` → `bindHeroGarden()` mencari `.intro-head h1`, padahal template `#intro` di `index.html` sudah memakai `<h1 class="split-name">`.
2. `journey.js` → `.look.onclick` masih mengarah ke `a[href="#koleksi"]` yang sudah dihapus (saat ini ditahan interceptor di `app.js`).
3. `dialed-motion.js` → kelas `DialedMotion` (~215 baris) tidak pernah diimpor/dipakai.
4. `flight.js` → export `flight()` hanya no-op.
5. `README.md` → menulis *"Buka index.html di Chrome atau Edge"*, padahal `.glb` & lazy chunk **wajib** dibuka lewat HTTP server (CORS).

### B. Penumpukan CSS
* 8 file CSS dimuat berurutan (`style.css`, `studio.css`, `atelier.css`, `journey.css`, `sunny.css`, `maison.css`, `redesign.css`, `split.css`) dengan banyak override `!important` dan sisa aturan lama (`#veil`, `#paper`, `#koleksi`). Perlu dikonsolidasikan atau dirapikan per lapisan yang jelas.

### C. Audit Hak Cipta & Orisinalitas Kode (Ketentuan Lomba #5)
Wajib dicek sebelum submit lomba:
* `dialed-motion.js` — komentar menyebut ekstraksi dari `rea-dialedcoffee/site/local-app.js`. → **Tulis ulang fungsi `textTransition`, `wipe`, dan `installSnap` secara bersih milik tim.**
* `journey.js` & `journey-scene.js` — komentar menyebut port/dekompilasi dari `consent-vSfNvCFp.js` (*A Journey of Wonder*). → **Audit & tulis ulang shader/efek *ink mask* secara orisinal.**
* `type-garden.js` — mencantumkan adaptasi *Type Garden (Akshat Agarwal)*. → **Verifikasi lisensi aslinya; jika tidak kompatibel/tidak jelas, ganti atau beri atribusi resmi sesuai ketentuan.**
* Font (`Fraunces`, `Cormorant Garamond`, `DM Sans`, `Pinyon Script`) dan library (`three`, `lenis`) sudah memiliki file lisensi OFL/MIT di `assets/`. Perlu tambahkan juga catatan lisensi untuk `gsap` dan kredit aset ilustrasi AI.

### D. Performa & Payload
* Total payload `dist/` saat ini ~**22,6 MB** (root JS/CSS `7,41 MB` + `assets/` `15,2 MB`, terbesar: 7 `.glb` `~13,8 MB` dan `watercolor.min.js` `3,0 MB`).
* Pastikan kompresi **Brotli/gzip** aktif di Vercel dan pertimbangkan optimasi tekstur `.glb` / `webp` bila loading terasa lambat di koneksi seluler.

---

## 3. Target Struktur Folder Bersih (Rencana Tahap 2)

```text
cherrycraft/
├── AGENTS.md                 # Aturan main AI & tim (baca pertama)
├── README.md                 # Ringkasan karya, cara jalan via HTTP, lisensi & kredit
├── package.json
├── vercel.json
├── index.html
├── docs/
│   ├── PRD.md                # Studi kasus, fitur, status data UMKM
│   ├── ARCHITECTURE.md       # Peta kode, audit, rencana refactor
│   └── VIBECODING_LOG.md     # Log iterasi AI & validasi manusia (20% rubrik)
├── scripts/
│   ├── build.cjs
│   ├── publish.cjs
│   └── wind-light.cjs
├── src/
│   ├── data/
│   │   └── store.js          # SINGLE SOURCE OF TRUTH data toko (nama, WA, katalog, harga, aturan)
│   ├── js/
│   │   ├── app.js
│   │   ├── studio.js
│   │   ├── journey.js
│   │   ├── journey-scene.js
│   │   ├── petal-touch.js
│   │   ├── flight.js
│   │   ├── split.js
│   │   └── ...
│   └── styles/               # CSS terstruktur tanpa tumpuk !important
├── assets/                   # Font + lisensi, gambar produk terverifikasi, GLB, wc/
└── dist/                     # Output build produksi (di-gitignore jika memungkinkan)
```

> Catatan: Migrasi ke struktur `src/` dilakukan pada **Tahap 2** secara bertahap dan langsung diuji `npm run build` + preview HTTP agar tidak merusak fungsionalitas yang sudah berjalan.
