# ARCHITECTURE.md — Peta Kode, Audit Teknis & Invarian Arsitektur

Dokumen ini mencatat **kondisi nyata repo pasca Tahap 4 (disinkronkan dengan `78b98b9` Jasmine Bouquet)** (24 Desember 2026), peta cabang **Unsoed / UMP** (`branch-map.js`), arsitektur **Studio Buket Custom 2D *Bunchy-Inspired Auto-Arrangement***, 14 sprite foto studio `.webp`, format kompak `?racik=` QR binary v3, serta status *technical debt* & audit kepatuhan lisensi.

---

## 1. Peta File & Modul Saat Ini (`src/`, `scripts/`, `docs/`)

| Path | Peran | Status |
|---|---|---|
| `index.html` | Struktur halaman utama (Hero, Quiz, **Showcase tunggal `100svh` 1 buket + popover Filter Cepat** + Photo Dialog + Compare Drawer, Studio Buket, Accordion Panduan 01–05 + Care Tips + Pembayaran, 3 band Kontak WIB + Colophon) | Memuat **1 stylesheet** (`styles.css`) & `bundle.js`. |
| `src/data/store.js` | *Single source of truth* **Jasmine Bouquet** (`branches: [Unsoed, UMP]` dengan pin Google Maps & embed Street View, IG `@jasmine_bouquett`, getter `address`/`mapsUrl`, WA dengan `\nCabang pilihan: ...`, **5 katalog bunga** berakhir di Mawar Putih dengan `thumbKey` eksplisit; item camilan & kategori `snack` dihapus dari katalog utama) | Aktif (24 Des 2026). |
| `src/data/studio-catalog.js` | Katalog & helper terpusat Studio Buket: 3 `STUDIO_TABS`, 6 `PICKER_CATEGORIES`, 15 `QUICK_FLOWER_PICKS`, `CONTAINER_GEOM` (`560×840`), 3 wadah, 4 jenis kertas, 3×3×8 pita, `ITEM_PALETTES`, 4 `MONEY_DENOMS`, 18 `SHAPES` (`0..14` kompatibel v1/v2, `15..17` `ranunculus`, `tulip`, `leaf_fern`), 3 `BACKDROPS`, `BUDGET_HINTS`, 4 `HARMONIES`, `TEMPLATES`, **`PRESET_TO_STUDIO` (5 preset sinkron `STORE.catalog[0..4]`)**, `GREETING_IDEAS`, `computeScale()` (1–30 tangkai) | Aktif (Tahap 4+). |
| `src/js/petal-burst.js` | Modul efek transisi **Canvas 2D murni (nol WebGL)** untuk `#showcase-tour`: semburan kelopak bunga spiral, bunga mini 5 kelopak, kilau serbuk sari emas, dan cincin halo botanis saat pergantian buket | Aktif (24 Des 2026). |
| `src/js/branch-map.js` | Modal `<dialog id="branch-map">` dua cabang (`Unsoed` / `UMP`): panorama Google Street View awal, toggle **Satelit** (citra Esri Web Mercator zoom 15/17 tanpa menambah konteks WebGL), animasi penerbangan CSS 3D `2,65 dtk` (`prefers-reduced-motion` aman), simpan pilihan di `localStorage` (`jasmine.branch`), dan perbarui seluruh link `wa.me` | Aktif (`78b98b9`). |
| `src/js/app.js` | Entry utama: sinkron `STORE`, init `branch-map.js`, transisi scroll *Botanical Sunrise Horizon Dome* (`#hero-horizon` tanpa `#snap`), **showcase tunggal `100svh` 1-buket per layar** (`UNIVERSES` terang/gelap adaptif, watermark `#sc-watermark`, sapuan pita satin SVG `#sc-ribbon-back`/`#sc-ribbon-front`, buket 3D `.glb` *lazy-load* tunggal di `#sc-visual-slot`, switcher `←`/5 *pill*/`→` + *swipe* + keyboard, kelopak `#dust` multi-kedalaman, `petal-burst.js`, *popover* Filter Cepat `#catalog-filters`), Wishlist (`sr_wishlist_v2`) & Compare Drawer 2 buket, foto referensi berbingkai viewport, Lenis + GSAP Monument, status WIB, Care Tips, pembayaran, deep-link `?racik=`, init Asisten AI v2.0 & Type Garden | Aktif (24 Des 2026). |
| `src/js/studio.js` | Engine Studio Buket (3 tampilan *bottom-bar*, 6 kategori `picker`, `#stem-sheet`, *tap-to-remove* + toast `Urungkan` 6 dtk, *Undo/Redo* 45 riwayat, *Shuffle* `seed`, `Daun Otomatis`, maks. **30 tangkai/isi**, *auto-save* `sr_studio_draft_v3`, proteksi `lockUrlHydration` `?racik=`, `applyChatbotPreset()`, *Color-Match*, *Serasikan Warna*, *Greeting Ideas*, *Salin Link*, Blueprint PNG `1100 × 1780` `JB-XXXX` + nama cabang aktif) | Aktif (`studio-kit.min.js`, ~`126,6 KB`). |
| `src/js/bouquet-layout.js` | *Auto-arrangement solver* orisinal: RNG *mulberry32* (`seed`), *golden-angle phyllotaxis*, *greedy RGB color dispersion*, 60 iterasi *circle-packing*, `autoGreenery` (UID negatif), dan `containerScale` dinamis | Aktif (Tahap 4, `studio-kit.min.js`). |
| `src/js/bouquet-stage.js` | Kompositor **8-pass softbox Canvas 2D** + fisika pegas (*pop-in*, *knock wobble*, *leaving*, *auto-sleep*, `prefers-reduced-motion`), *alpha hit-test*, dan `renderStillTo()` | Aktif (Tahap 4, `studio-kit.min.js`). |
| `src/js/studio-sprites.js` | Loader lazy 14 sprite foto studio (`assets/studio/*.webp`, retry 2×, *hit-mask* 64×64), *LRU cache*, *luminance-preserving tinting* dengan *subsurface bounce* untuk putih/pastel, *shader* pita, vektor generik snack/boneka/topper/`money_fan` (`ILUSTRASI` / `CONTOH`), dan kartu ucapan mini | Aktif (Tahap 4, `studio-kit.min.js`). |
| `src/js/color-match.js` | Analisis warna foto outfit/kebaya **100% lokal** via Canvas API (`64×64` *sample*, *k-means* 5 klaster, jarak persepsi *redmean*, pemetaan ke warna kertas/pita/bunga) | Aktif (`studio-kit.min.js`). |
| `src/js/qr.js` | Encoder QR mandiri ISO/IEC 18004 (Versions 1–10, Byte Mode, EC Level L), `makeDraftCode(state, 'JB')`, serta **`encodeStudioState` / `decodeStudioState`** (**binary v3** maks. 30 tangkai + fallback `v2` & `v1` JSON) | Aktif (Tahap 4, `studio-kit.min.js`). |
| `src/js/assistant.js` | Widget Asisten Florist AI v2.0 (frontend-only client ke `POST /api/chat`, `textContent` murni, 4 quick chips, `sessionStorage` riwayat sesi, disclaimer permanen, *graceful fallback* ke Studio Buket 2D & WA) | Aktif (`bundle.js`). |
| `api/chat.js` | Vercel Serverless Proxy Node.js (`@google/genai` Interactions API, `store: false`, timeout 15 detik, `AI_API_KEY` server-only, origin check, rate limit 15 req/menit via Upstash Redis/in-memory, guardrail 3 zona, pre/post-filter, URL stripping & strict JSON output) | Aktif (v2.0). |
| `src/lib/chat-security.js` | Modul validasi, *rate-limit* helpers, pre-filter injeksi/Base64/Morse, URL stripping, post-filter, origin check & `sanitizeAction()` untuk `api/chat.js` | Aktif (v2.0). |
| `src/js/journey.js` & `src/js/journey-scene.js` | Quiz rekomendasi 4 langkah sinkron dinamis ke `STORE.catalog[i].quizProfile`, *ink-mask sprite*, dan adegan 3D cat air (`watercolor.min.js`) | Aktif. |
| `src/js/petal-touch.js` + `src/js/flight.js` + `src/js/split.js` | Hero mawar 3D prosedural (39 kelopak reaktif angin) + rig kupu-kupu enamel (`BAKU_WINGS` `Int16`) dalam **1 konteks WebGL**, plus pembuka tipografi `SUNNY ROSE` | Aktif. |
| `src/js/motion.js` | Helper transisi bersih (`textTransition`, `wipe`, `installSnap`) pengganti `dialed-motion.js` | Aktif (Tahap 2). |
| `src/js/type-garden.js` | Efek tipografi botanikal prosedural 2 lapis (belakang & depan teks) | Aktif; perlu cek lisensi akhir. |
| `src/js/load.js` | Loader lazy chunk `.min.js` | Aktif. |
| `src/js/watercolor.js`, `model.js`, `fabric.js`, `wind-*.js`, `wings.json` | Data / generator aset inline 3D & canvas (`pieces.js` dihapus pada Tahap 4) | Di-bundle ke chunk masing-masing. |
| `src/styles/01-base.css` s.d. `10-branch-map.css` | **10 lapisan CSS terurut** (`07-redesign.css` panggung tunggal `100svh` adaptif terang/gelap + ruang bawah aman FAB, `09-stage3.css` *popover* Filter Cepat & Studio Bunchy, `10-branch-map.css` dialog Street View & satelit) → digabung menjadi **`styles.css`** | Aktif. |
| `scripts/build.cjs`, `publish.cjs`, `wind-light.cjs`, `process-studio-sprites.py` | Pipeline build `esbuild` (`bundle.js` + 4 lazy chunk + `styles.css`, sayap `Int16Array`), salin `assets/studio/*.webp` ke `dist/`, dan skrip pemroses sprite studio | Aktif. |
| `assets/` | Font woff2 + lisensi OFL/MIT, 7 `sunny-*.glb`, 7 `sunny-*.jpg`, **`assets/studio/*.webp` (14 sprite, `332 KB`)**, thumbnail, `wc/*.webp` | Aktif. |

### Status Implementasi Studio Buket vs Target PRD

| Komponen (`docs/PRD.md`) | Status Saat Ini (Tahap 4) | Implementasi Teknis |
|---|---|---|
| Cover / Wadah & Kertas | **Selesai di kode** | 3 wadah (`bouquet`, `bloombox`, `giftbox`) + 4 jenis kertas (`matte`, `kraft`, `gold`, `satin`) |
| Kategori **Bunga** & **Daun** | **Selesai di kode** | 8 bunga foto studio + 3 daun foto studio (`Daun Otomatis`) + *subsurface luminance lift* |
| Kategori **Snack**, **Aksesoris**, **Uang** | **Selesai di kode** | 4 snack generik + `#snackNote`, 2 aksesoris, `money_fan` 4 pecahan (`ILUSTRASI` / `CONTOH`) |
| Pita (*Ribbon*) | **Selesai di kode** | 3 model × 3 bahan × 8 warna di atas `ribbon_satin.webp` |
| Auto-Layout, Tap-to-Remove & Riwayat | **Selesai di kode** | `bouquet-layout.js` + `bouquet-stage.js`, *Shuffle* `seed`, Undo/Redo 45 riwayat, `#stem-sheet`, maks. **30 tangkai**, `sr_studio_draft_v3` |
| Output & Cabang | **Selesai di kode** | Blueprint PNG `1100 × 1780` (`JB-XXXX` + cabang `Unsoed`/`UMP`), QR binary v3, *Salin Link*, WA dinamis per cabang |

---

## 2. Arsitektur Khusus Tahap 4

### A. Kompositor Softbox Canvas 2D 8-Pass (`src/js/bouquet-stage.js`)
1. Bayangan dinding/kontak wadah (`getContainerWallShadow` / elips lantai).
2. Wadah belakang (`getContainerCanvas('back', ...)`).
3. Tangkai Bezier meruncing menuju titik ikat wadah.
4. Daun keliling & pengisi (*greenery* & *filler*).
5. Offscreen `backingLayer` (*cavity AO* + *vertical throat fade*).
6. *Inter-bloom soft AO* (`getAoDisc`, `source-atop`).
7. Offscreen `bloomLayer` (*drop shadow* + *unified dome & warm keylight*).
8. Wadah depan, pita, kartu ucapan mini, dan cincin putus-putus saat *hover*.

### B. Encoding Kompak *Binary v3* untuk Link `?racik=` & QR Code (`src/js/qr.js`)
* **Header (`7 B`):** `0x03`, flags (`container`, `backdrop`, `fulfillment`, `surpriseGift`, `autoGreenery`, `hasMeta`), `paperType/Color`, `tieStyle/Mat/Color`, `budgetIdx/itemCount (maks. 30)`, `seed` (`uint16 LE`).
* **Per item (`4 B`):** `shapeIdx (5b) | denomIdx (3b)`, `R`, `G`, `B` (posisi dihitung ulang deterministik dari `seed`).
* **Kompatibilitas:** decode tetap mendukung `FORMAT_V2 = 0x02` dan legacy `0x5b` JSON v1. Muat hingga 30 tangkai di bawah batas QR Version 10-L (`271 B`) dengan `utf8Truncate()`.

### C. Isolasi Lazy Chunk & Invarian WebGL
* **`scripts/build.cjs`** menghasilkan 4 chunk lazy terpisah di luar `bundle.js` (`watercolor.min.js`, **`studio-kit.min.js` `126,6 KB`**, `model.min.js`, `fabric.min.js`) dan **`styles.css` (10 lapisan)**. `branch-map.js` menggunakan CSS 3D transform sehingga **nol tambahan konteks WebGL**.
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
