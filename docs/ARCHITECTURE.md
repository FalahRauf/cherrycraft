# ARCHITECTURE.md — Peta Kode, Audit Teknis & Invarian Arsitektur

Dokumen ini mencatat **kondisi nyata repo pasca Tahap 3** (24 Desember 2026), arsitektur **Studio Buket Custom 2D Avatar-Style**, format kompak `?racik=` QR binary v2, serta status *technical debt* & audit kepatuhan lisensi sebelum pengumpulan final.

---

## 1. Peta File & Modul Saat Ini (`src/`, `scripts/`, `docs/`)

| Path | Peran | Status |
|---|---|---|
| `index.html` | Struktur halaman utama (Hero, Quiz, Tur Katalog + Filter Cepat + Compare Drawer, Studio Buket, Accordion Panduan 01–05 + Care Tips + Pembayaran, 3 band Kontak WIB + Colophon) | Memuat **1 stylesheet** (`styles.css`) & `bundle.js`. |
| `src/data/store.js` | *Single source of truth* *brand-agnostic*: identitas toko, WA, Maps, Linktree, alamat, `hours` WIB, `paymentMethods`, `features`, `categories`, `budgetRanges`, `catalog` (7 item + `quizProfile`), `careTips` (4 kategori) | Aktif (sumber tunggal untuk `app.js`, `journey.js`, `studio.js`, `assistant.js`). |
| `src/data/studio-catalog.js` | Katalog & helper terpusat Studio Buket: 7 tab, 3 wadah, 4 jenis kertas, 3×3×8 pita, `ITEM_PALETTES`, 4 `MONEY_DENOMS`, 15 `SHAPES`, `POSITIONS_16`, 3 `BACKDROPS`, `BUDGET_HINTS`, 4 `HARMONIES`, `TEMPLATES` & `TEMPLATE_LIST`, `PRESET_TO_STUDIO` (7 factory), `GREETING_IDEAS`, `computeScale()` | Aktif (Tahap 3). |
| `src/js/app.js` | Entry utama: sinkron `STORE`, filter cepat (kategori, budget, Same-Day), Wishlist (`sr_wishlist_v1`) & Compare Drawer 2 buket, showcase 3D `.glb` *lazy-load*, foto asli inline, Lenis + GSAP Monument (*diamond split* & 3 band kontak), status WIB live, Care Tips, daftar pembayaran, deep-link `?racik=`, init Asisten Lokal & Type Garden | Aktif. |
| `src/js/studio.js` | Engine interaktif Studio Buket (7 tab, 9 lapis gambar otomatis, drag/resize/rotate/z-order, Undo/Redo 45 riwayat, maks 16 isi, *auto-save* `sr_studio_draft_v2`, indikator `"Memuat…"`, toggle latar wisuda, indikator skala, *Serasikan Warna*, *Greeting Ideas*, *Auto Color-Match*, *Salin tautan*, ekspor **Order Blueprint Ticket PNG `1100 × 1780`**, draf WA terstruktur) | Aktif; diisolasi ke lazy chunk **`studio-kit.min.js`**. |
| `src/js/studio-sprites.js` | Preload raster bunga (`pieces.js`), *LRU cache* sprite/tint/preview, *hit-test alpha* 64×64, render vektor generik snack bebas merek, daun/aksesoris, **Kipas Uang berlabel `ILUSTRASI` & `CONTOH`**, wadah (`bouquet`, `bloombox`, `giftbox`), pita, dan kartu ucapan mini | Aktif (Tahap 3, di dalam `studio-kit.min.js`). |
| `src/js/color-match.js` | Analisis warna foto outfit/kebaya **100% lokal** via Canvas API (`64×64` *sample*, *k-means* 5 klaster, jarak persepsi *redmean*, pemetaan ke warna kertas/pita/bunga) | Aktif (Tahap 3, di dalam `studio-kit.min.js`). |
| `src/js/qr.js` | Encoder QR mandiri ISO/IEC 18004 (Versions 1–10, Byte Mode, EC Level L, nol dependency eksternal), `makeDraftCode()`, serta **`encodeStudioState` / `decodeStudioState`** (*binary v2* kompak + fallback decode legacy v1 JSON) | Aktif (Tahap 3, di dalam `studio-kit.min.js`). |
| `src/js/assistant.js` | Widget Asisten Florist AI v2.0 (frontend-only client ke `POST /api/chat`, `textContent` murni, 4 quick chips, `sessionStorage` riwayat sesi, disclaimer permanen, *graceful fallback* ke Studio Buket 2D & WA) | Aktif (v2.0, di-bundle di `bundle.js`). |
| `api/chat.js` | Vercel Serverless Proxy Node.js (`@google/genai` Interactions API, `store: false`, timeout 7 detik, `AI_API_KEY` server-only, origin check, rate limit 15 req/menit via Upstash Redis/in-memory, guardrail 3 zona, pre/post-filter, URL stripping & strict JSON output) | Aktif (v2.0). |
| `src/lib/chat-security.js` | Modul validasi, *rate-limit* helpers, pre-filter injeksi/Base64/Morse, URL stripping, post-filter, origin check & `sanitizeAction()` untuk `api/chat.js` | Aktif (v2.0). |
| `src/js/journey.js` & `src/js/journey-scene.js` | Quiz rekomendasi 4 langkah sinkron dinamis ke `STORE.catalog[i].quizProfile`, *ink-mask sprite*, dan adegan 3D cat air (`watercolor.min.js`) | Aktif. |
| `src/js/petal-touch.js` + `src/js/flight.js` + `src/js/split.js` | Hero mawar 3D prosedural (39 kelopak reaktif angin) + rig kupu-kupu enamel (`BAKU_WINGS` `Int16`) dalam **1 konteks WebGL**, plus pembuka tipografi `SUNNY ROSE` | Aktif. |
| `src/js/motion.js` | Helper transisi bersih (`textTransition`, `wipe`, `installSnap`) pengganti `dialed-motion.js` | Aktif (Tahap 2). |
| `src/js/type-garden.js` | Efek tipografi botanikal prosedural 2 lapis (belakang & depan teks) | Aktif; perlu cek lisensi akhir. |
| `src/js/load.js` | Loader lazy chunk `.min.js` | Aktif. |
| `src/js/watercolor.js`, `pieces.js`, `model.js`, `fabric.js`, `wind-*.js`, `wings.json` | Data / generator aset inline 3D & canvas | Di-bundle ke chunk masing-masing. |
| `src/styles/01-base.css` s.d. `09-stage3.css` | 9 lapisan CSS terurut (`09-stage3.css` khusus styling fitur Tahap 3) → digabung menjadi **`styles.css`** | Aktif. |
| `scripts/build.cjs`, `publish.cjs`, `wind-light.cjs` | Pipeline build `esbuild` (`bundle.js` + 4 lazy chunk + `styles.css`, encoding sayap `Int16Array`) & salin ke `dist/` | Aktif. |
| `assets/` | Font woff2 + file lisensi OFL/MIT (`three`, `lenis`, 4 font), 7 `sunny-*.glb`, 7 `sunny-*.jpg`, thumbnail, `wc/*.webp` | Aktif. |

### Status Implementasi Studio Buket vs Target PRD

| Komponen (`docs/PRD.md`) | Status Saat Ini (Tahap 3) | Implementasi Teknis |
|---|---|---|
| Cover / Wadah & Kertas | **Selesai di kode** | 3 wadah (`bouquet`, `bloombox`, `giftbox`) + 4 jenis kertas (`matte`, `kraft`, `gold`, `satin`) beserta warna |
| Kategori **Bunga** | **Selesai di kode** | 6 bentuk (`rose`, `aster`, `hydrangea`, `gerbera`, `pompon`, `sunflower`) + *color tinting* & makna warna |
| Kategori **Jajan / Snack** | **Selesai di kode** | 4 bentuk vektor generik bebas merek (`snack_bar`, `snack_pouch`, `snack_box`, `snack_candy`) + *color tinting* |
| Kategori **Aksesoris / Benda** | **Selesai di kode** | 4 bentuk (`leaf_eucalyptus`, `leaf_babysbreath`, `acc_bear`, `acc_topper`) dengan *band* depan/belakang otomatis |
| Kategori **Uang** | **Selesai di kode** | `money_fan` dengan 4 pecahan (`5k`, `20k`, `50k`, `100k`), label wajib `ILUSTRASI` & `CONTOH` |
| Pita (*Ribbon*) | **Selesai di kode** | 3 model × 3 bahan × 8 warna |
| Drag-and-Drop & Riwayat | **Selesai di kode** | Geser, putar 15°, resize (`0.62`–`1.46`), bawa ke depan, hapus, Undo/Redo (`MAX_HISTORY = 45`), maks. **16 isi**, *auto-save* `localStorage` (`sr_studio_draft_v2`) |
| Template & Palet Cepat | **Selesai di kode** | 5 template utama (`Kosong`, `Bunga`, `Snack`, `Money`, `Mix`) + `bloombox`/`giftbox` + 4 palet *Serasikan Warna* |
| Inovasi (Color-Match, Latar, Skala, Ucapan) | **Selesai di kode** | `color-match.js` lokal, latar `cream`/`toga`/`outdoor`, `computeScale()` (`Petite`–`Grand`), `GREETING_IDEAS` |
| Output (Blueprint PNG, QR `?racik=`, WA) | **Selesai di kode** | Order Blueprint Ticket PNG `1100 × 1780` berlatar krem bersih, QR binary v2, *Salin tautan*, draf WA (+ *Kado Kejutan*, pengambilan, patokan budget) |

---

## 2. Arsitektur Khusus Tahap 3

### A. Urutan Gambar Otomatis 9 Lapis di Studio (`paint()` di `src/js/studio.js`)

Pengguna tidak perlu mengatur *z-index* manual untuk elemen dasar; setiap komponen memiliki atribut `band` (`0`, `1`, atau `2`) dan `stem` (`green` / `wood`) di `src/data/studio-catalog.js`:

1. **Layer 1:** Wadah belakang (`back` dari `getContainerCanvas`).
2. **Layer 2:** Tangkai yang berjangkar ke mulut wadah (`#45613f` untuk flora hijau, `#b49268` untuk snack/boneka/uang/topper).
3. **Layer 3 (`band = 0`):** Pengisi & daun belakang (`Eucalyptus`, `Baby's Breath`).
4. **Layer 4 (`band = 1`):** Isi utama (`Bunga`, `Snack`, `Kipas Uang`).
5. **Layer 5 (`band = 2`):** Aksesoris depan (`Boneka Mini`, `Topper Aksen`).
6. **Layer 6:** Wadah depan (`front`) + trim floral (khusus `bouquet` yang memuat flora batang hijau).
7. **Layer 7:** Pita (`drawRibbonLayer`).
8. **Layer 8:** Kartu ucapan mini (`drawMiniGreetingCard`, muncul jika `state.note` terisi).
9. **Layer 9:** Cincin seleksi putus-putus (hanya saat `editing = true`, tidak ikut dirender ke Blueprint PNG).

### B. Encoding Kompak *Binary v2* untuk Link `?racik=` & QR Code (`src/js/qr.js`)

Agar susunan hingga **16 item** muat di dalam **QR Code Version 10-L (`57 × 57`, kapasitas maksimum 271 byte)** beserta URL asal dan teks opsional, `qr.js` menggunakan format *binary v2* terpaket dalam Base64URL:

* **Header tetap (`HEADER_BYTES = 5`):**
  * `byte[0]`: versi format `FORMAT_V2 = 0x02` *(decode juga mendukung fallback legacy `0x5b` JSON v1)*.
  * `byte[1]`: bitfield `container` (2 bit), `backdrop` (2 bit), `fulfillment` (1 bit), `surpriseGift` (1 bit), `hasMeta` (1 bit).
  * `byte[2]`: `paperType` (3 bit), `paperColor` (5 bit).
  * `byte[3]`: `tieStyle` (3 bit), `tieMat` (2 bit), `tieColor` (3 bit).
  * `byte[4]`: `budgetIdx` (3 bit), `itemCount` (5 bit, maks. 16).
* **Data per item (`ITEM_BYTES = 8`):**
  * `b0`: `shapeIdx` (4 bit) + `denomIdx` (4 bit, `0x0f` = tanpa pecahan).
  * `qx`, `qy`, `qa`, `qk`: posisi, rotasi, dan skala terkuantisasi 8-bit.
  * `r`, `g`, `b`: warna RGB hex item (3 byte).
* **Ukuran total item penuh:** `5 + 16 × 8 = 133 byte` mentah (≈ **180 karakter Base64URL**), masih menyisakan ruang di bawah batas `270–271 byte` untuk prefix URL dan metadata teks opsional.
* **Pemotongan UTF-8 aman (`utf8Truncate`):** jika `maxQrBytes` aktif, `note` (maks. 160 byte) dan `snackNote` (maks. 80 byte) dipotong di batas *code point* UTF-8 agar karakter Indonesia/emoji tidak rusak (jatah maks. 40% untuk `snackNote`, sisanya untuk `note`). Jika URL origin terlalu panjang, `buildQrPayload()` melakukan fallback bertingkat ke URL kanonik, tanpa teks, `?racik=` relatif, atau `makeDraftCode()`.

### C. Isolasi Lazy Chunk & Invarian WebGL

* **`scripts/build.cjs`** menghasilkan 4 chunk lazy terpisah di luar `bundle.js`: `watercolor.min.js`, **`studio-kit.min.js`** (memuat `studio.js`, `studio-sprites.js`, `studio-catalog.js`, `color-match.js`, `qr.js`, dan `pieces.js`), `model.min.js`, serta `fabric.min.js`. Beban awal halaman tidak terbebani aset maupun logika Studio sebelum bagian Studio mendekati viewport atau deep-link `?racik=` terdeteksi.
* **Invarian maksimal 1 konteks WebGL aktif per viewport tetap terjaga:** Hero menggabungkan mawar prosedural + kupu-kupu enamel (`Int16`) dalam 1 konteks `.dawn canvas`; `#wings` tetap tersembunyi; konteks WebGL showcase `.glb` (`#model`) hanya dialokasikan *lazy* saat pengguna menggulir ke `#showcase-tour`, dengan handler `webglcontextlost`/`webglcontextrestored`.
* **Canvas 2D murni untuk Tahap 3:** Studio Buket, `color-match.js`, dan `qr.js` seluruhnya memakai Canvas 2D sehingga tidak menambah konteks WebGL.

---

## 3. Status *Technical Debt*, Bug & Audit Kepatuhan

### A. Sudah Diselesaikan (Tahap 2 & Tahap 3)
* [x] **Struktur folder teratur:** migrasi ke `scripts/`, `src/data/`, `src/js/`, `src/styles/` (`01-base.css` s.d. `09-stage3.css` → `styles.css`).
* [x] **Sentralisasi data toko (*brand-agnostic*):** `src/data/store.js` menjadi sumber tunggal untuk `app.js`, `journey.js`, `studio.js`, dan `assistant.js` (termasuk `quizProfile`, `hours`, `paymentMethods`, `careTips`).
* [x] **Pembersihan *dead code*:** kelas `DialedMotion`, `bindHeroGarden()`, selector usang `#koleksi`, dan no-op `flight()` telah dihapus.
* [x] **Penulisan ulang `motion.js`:** helper `textTransition`, `wipe`, dan `installSnap` ditulis ulang bersih menggantikan `dialed-motion.js`.
* [x] **Upgrade Studio Buket berkategori lengkap:** 7 tab, 3 wadah, 15 bentuk dasar + *color tinting*, *auto-save*, Undo/Redo, Order Blueprint PNG, dan QR binary v2.
* [x] **Instruksi server HTTP lokal:** sudah terdokumentasi di `README.md` & `AGENTS.md`.
* [x] **Komentar referensi pihak ketiga:** catatan dekompilasi lama pada `dialed-motion.js` (dihapus), `journey.js`, dan `journey-scene.js` telah dibersihkan.

### B. Masih Perlu Diverifikasi Sebelum Submit Final
1. **Audit lisensi `src/js/type-garden.js`:** modul mencantumkan adaptasi *Type Garden (Akshat Agarwal)* — wajib dipastikan status lisensinya kompatibel sebelum pengumpulan lomba; jika belum jelas, siapkan atribusi resmi atau alternatif orisinal.
2. **Review orisinalitas `src/js/journey.js` & `src/js/journey-scene.js`:** meski komentar referensi lama sudah dibersihkan, tim tetap perlu memverifikasi kembali orisinalitas logika shader/efek *ink mask* terhadap ketentuan lomba #5.
3. **Izin & verifikasi data UMKM:** konfirmasi resmi pemilik toko atas nama brand, nomor WA, harga 7 produk, foto katalog `sunny-0..6.jpg`, jam operasional WIB, layanan Same-Day, aturan pembayaran, dan periode hampers.
4. **Kepatuhan catatan lisensi `gsap` & aset:** file lisensi OFL/MIT untuk `three`, `lenis`, dan 4 font sudah ada di `assets/`; pastikan atribusi `gsap` (Standard GSAP License) dan disclaimer ilustrasi AI/demo tercantum rapi di colophon & `README.md` (sudah dicantumkan).
5. **Pengujian beban mobile & payload total:** karena 7 model `.glb` dan chunk `watercolor.min.js` tetap cukup besar, pantau waktu muat di koneksi seluler & pastikan Brotli/gzip aktif di Vercel.

---

## 4. Ringkasan Struktur Folder Aktual

```text
flower/
├── AGENTS.md                 # Aturan main AI & tim (baca pertama)
├── GEMINI.md                 # Konteks kerja proyek untuk Gemini agent
├── README.md                 # Ringkasan karya, cara jalan via HTTP, lisensi & kredit
├── package.json
├── vercel.json
├── index.html
├── docs/
│   ├── PRD.md                # v2.0 (Tahap 3) — studi kasus, fitur, status data UMKM
│   ├── ARCHITECTURE.md       # Peta kode, arsitektur Studio & QR v2, audit teknis
│   └── VIBECODING_LOG.md     # Log iterasi AI & validasi manusia (20% rubrik)
├── scripts/
│   ├── build.cjs             # Build bundle.js + 4 chunk *.min.js + styles.css
│   ├── publish.cjs           # Salin output produksi ke dist/
│   └── wind-light.cjs
├── src/
│   ├── data/
│   │   ├── store.js          # Single source of truth data toko & katalog
│   │   └── studio-catalog.js # Katalog 15 bentuk, palet, template, ucapan & skala Studio
│   ├── js/
│   │   ├── app.js            # Entry utama, filter, wishlist/compare, WIB, 3D tour
│   │   ├── assistant.js      # Asisten Florist Lokal (rule-based, nol API key)
│   │   ├── color-match.js    # Auto Color-Match outfit lokal (Canvas API)
│   │   ├── qr.js             # QR ISO/IEC 18004 mandiri + binary v2 ?racik=
│   │   ├── studio.js         # Engine Studio Buket + Order Blueprint PNG
│   │   ├── studio-sprites.js # Renderer sprite/vektor, LRU cache & alpha hit-test
│   │   ├── journey.js        # Quiz 4 langkah sinkron ke STORE.catalog
│   │   ├── journey-scene.js  # Adegan 3D cat air Quiz
│   │   ├── petal-touch.js    # Hero mawar 3D + kupu-kupu (1 konteks WebGL)
│   │   ├── flight.js         # Rig kupu-kupu enamel
│   │   ├── split.js          # Animasi pembuka SUNNY ROSE
│   │   ├── motion.js         # Helper transisi bersih
│   │   ├── type-garden.js    # Tipografi botanikal prosedural
│   │   ├── load.js           # Loader lazy chunk
│   │   └── ...               # watercolor.js, pieces.js, model.js, fabric.js, wind-*, wings.json
│   └── styles/
│       ├── 01-base.css s.d. 08-split.css
│       └── 09-stage3.css     # Styling filter, compare, Studio Tahap 3, WIB, care tips, asisten
├── assets/                   # Font + lisensi, 7 GLB, 7 JPG katalog, thumbnail, wc/*.webp
└── dist/                     # Output build produksi (deploy Vercel)
```
