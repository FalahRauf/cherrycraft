# VIBECODING_LOG.md — Catatan Iterasi AI & Validasi Manusia

Dokumen ini menjadi bukti proses untuk aspek **Implementasi VibeCoding (20%)** di Lomba UII sekaligus bahan narasi **Act 5 (Proses VibeCoding)** pada video showcase 3–5 menit.

Tujuannya sederhana: menunjukkan **bagaimana tim memakai AI secara terarah untuk memecahkan masalah nyata**, ditambah **keputusan & validasi manusia** agar hasilnya akurat, aman lisensi, dan berfungsi baik.

---

## Ringkasan Iterasi Awal (Dirangkum dari Riwayat Git `cherrycraft`)

| Periode / Commit | Target / Masalah | Pendekatan Teknis & Peran AI | Validasi / Keputusan Manusia |
|---|---|---|---|
| `63c701a` → `0621939` | Prototipe awal landing page florist + Studio Buket | Membangun halaman utama, galeri mobile, dan kanvas interaktif Studio Buket awal. | Menyelaraskan daftar produk & aturan pemesanan awal dari brosur/PDF toko. |
| `0abf2c8` → `50310d0` | Hero terasa statis; mawar 3D perlu gerak natural & ringan di HP | Merancang mawar prosedural 39 kelopak yang bereaksi ke angin/kursor dengan *reduced-motion* fallback dan skala render adaptif HP. | Memastikan tampilan tidak lag di layar kecil & tetap punya fallback statis. |
| `d59d23b` → `6bdad1e` | Buket 3D & Studio Buket kurang realistis | Upgrade ke 7 model GLB 360° dengan PBR softbox lighting, plus kontrol kertas & pita di Studio. | Mencocokkan visual tiap model 3D dengan foto katalog asli. |
| `ed1d711` → `03746a2` | Alur halaman & hierarki visual perlu dinaikkan | Redesign navbar, tur buket 3D berbasis scroll, bingkai foto asli inline (tanpa popup modal), accordion panduan pesan, dan tipografi botanikal. | Menghapus popup modal agar alur lihat foto asli → WA lebih mulus. |
| `938cdd4` → `9921949` | Bug sayap kupu-kupu terpotong & risiko GPU/VRAM reset | Memperbaiki overflow koordinat `Int16`, menyatukan Hero ke **1 konteks WebGL**, dan membuat WebGL buket *lazy-load*. | Menstabilkan performa desktop/mobile dan menghemat konteks WebGL awal. |
| **22 Des 2026 (Tahap 1)** | Repo masih datar, 8 CSS tumpang tindih, belum ada PRD/aturan AI, & perlu audit kepatuhan lomba | Audit menyeluruh repo terhadap 5 bobot penilaian UII, merapikan *workflow* VibeCoding dengan membuat `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, dan `docs/VIBECODING_LOG.md` sebelum refactor kode. | Menetapkan arah *frontend-only* (filter cepat + Avatar-Style Studio Buket: Cover, Bunga, Jajan, Aksesoris, Uang, Pita, Ucapan), memisahkan data terverifikasi vs menunggu konfirmasi, dan menandai modul pihak ketiga yang wajib diaudit ulang. |

---

## Template Entri Baru *(Salin untuk Setiap Perubahan Berikutnya)*

```markdown
### [YYYY-MM-DD] Judul Singkat Perubahan
- **PIC:** (Rauf / Arbany / Aufa)
- **Masalah / Target:** (mengacu ke bagian mana di `docs/PRD.md` atau `docs/ARCHITECTURE.md`)
- **Strategi AI / Ringkasan Prompt:** (bagaimana AI diarahkan, batasan apa yang diberikan)
- **Hasil Teknis:** (file yang diubah/ditambah, ringkasan fitur/fix)
- **Validasi & Koreksi Manusia:** (apa yang diuji di Desktop/HP, bug yang ditemukan, atau fakta UMKM yang diverifikasi)
```

---

## Log Iterasi Berikutnya

### [2026-12-22] Tahap 2 — Refactor Struktur Folder, Sentralisasi `store.js`, & Pembersihan Kode
- **PIC:** Tim (AI-assisted)
- **Masalah / Target:** Mengacu ke `docs/ARCHITECTURE.md`: folder root terlalu datar dan campur aduk, 8 file CSS dimuat terpisah, data toko tersebar di banyak file, terdapat *dead code* (`DialedMotion`, `bindHeroGarden()`, `#koleksi`, `flight()` no-op), serta komentar referensi pihak ketiga yang berisiko terhadap ketentuan lomba #5.
- **Strategi AI / Ringkasan Prompt:** Memindahkan file dengan `git mv` agar riwayat Git tetap utuh, memisahkan `src/data/store.js` sebagai *single source of truth* (prinsip *brand-agnostic*), menulis ulang helper transisi di `src/js/motion.js` secara bersih, dan menggabungkan 8 lapisan CSS sesuai urutan kaskade menjadi 1 file `styles.css` agar tidak terjadi regresi visual.
- **Hasil Teknis:**
  - Struktur baru: `scripts/` (`build.cjs`, `publish.cjs`, `wind-light.cjs`), `src/data/store.js`, `src/js/` (18 modul termasuk `motion.js` bersih pengganti `dialed-motion.js`), dan `src/styles/` (`01-base.css` s.d. `08-split.css`).
  - `index.html` kini memuat 1 stylesheet (`styles.css`); `package.json`, `vercel.json`, dan `README.md` diperbarui (termasuk instruksi wajib server HTTP lokal).
  - *Dead code* dihapus: kelas `DialedMotion`, `bindHeroGarden()` + `TG_HERO` + `heroGarden`, selector usang `#koleksi` → `#showcase-tour`, dan export no-op `flight()`.
  - Komentar dekompilasi pihak ketiga di `dialed-motion.js` (dihapus), `journey.js`, dan `journey-scene.js` dibersihkan.
- **Validasi & Koreksi Manusia:**
  - `npm ci`, `npm run build`, dan `npm run publish` dijalankan untuk memverifikasi bundling esbuild, gabungan CSS, dan output `dist/`.
  - Pengujian HTTP lokal pada `dist/` memastikan HTML, `styles.css`, `bundle.js`, chunk `*.min.js`, dan model `.glb` dapat diakses (HTTP 200).
  - *(Selanjutnya: audit visual Desktop/HP dan masuk Tahap 3 penyempurnaan Studio Buket berkategori & filter cepat katalog.)*

### [2026-12-24] Tahap 3 — Implementasi Lengkap Fitur Katalog, Studio Buket Avatar-Style, Inovasi QR & Color-Match, dan Asisten Lokal
- **PIC:** Tim (AI-assisted, orkestrasi multi-subagent paralel)
- **Masalah / Target:** Mengacu ke `docs/PRD.md` & `docs/ARCHITECTURE.md`: menyelesaikan seluruh fitur *Must-Have* dan inovasi Opsi A (filter cepat katalog + Wishlist/Compare, Quiz sinkron dinamis, upgrade Studio Buket 2D *avatar-style* berkategori lengkap, *Auto Color-Match* outfit lokal, Order Blueprint Ticket PNG + QR `?racik=`, info jam WIB, Tips Perawatan, pembayaran resmi, colophon, dan Asisten Florist lokal) sambil menjaga prinsip *frontend-only*, bebas merek dagang/API key, dan maksimal 1 konteks WebGL aktif per viewport.
- **Strategi AI / Ringkasan Prompt:** Membagi pekerjaan menjadi **2 gelombang subagent paralel** dengan kepemilikan file yang sepenuhnya terpisah (*disjoint ownership*) agar tidak terjadi konflik edit:
  - **Gelombang 1 (3 subagent paralel):** (1) Fondasi data & katalog (`src/data/store.js`, `src/data/studio-catalog.js`, `src/js/journey.js`), (2) Modul mandiri inovasi (`src/js/color-match.js`, `src/js/qr.js`, `src/js/assistant.js`), dan (3) Aset render Studio (`src/js/studio-sprites.js`).
  - **Gelombang 2 (2 subagent paralel):** (1) Integrasi penuh Studio Buket (`src/js/studio.js`) dan (2) Integrasi halaman utama, filter, Wishlist/Compare, info WIB, care tips, pembayaran, colophon & styling (`index.html`, `src/js/app.js`, `src/styles/09-stage3.css`).
  - **Sinkronisasi dokumentasi:** agen terpisah memperbarui `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/VIBECODING_LOG.md`, dan `README.md` berdasarkan kode aktual sebelum pengujian browser.
- **Hasil Teknis:**
  - `src/data/store.js` & `src/data/studio-catalog.js`: menambahkan `categories` (termasuk `Bloombox`/`Gift Box`), `budgetRanges`, `features`, `hours` WIB, `paymentMethods`, `careTips` 4 kategori, serta katalog Studio (7 tab, 3 wadah, 4 jenis kertas, 15 bentuk dasar + *color tinting*, snack generik bebas merek, Kipas Uang berlabel `ILUSTRASI`/`CONTOH`, 4 `HARMONIES`, 3 `BACKDROPS`, 5 template cepat, `GREETING_IDEAS`, `computeScale()`).
  - `src/js/studio-sprites.js` & `src/js/studio.js`: urutan gambar otomatis **9 lapis**, *drag-and-drop* maks. 16 isi, Undo/Redo 45 riwayat, *auto-save* `localStorage` (`sr_studio_draft_v2`), indikator `"Memuat…"`, toggle latar pratinjau wisuda, indikator skala (`Petite`–`Grand`), *Salin tautan*, ekspor **Order Blueprint Ticket PNG (`1100 × 1780`)**, dan draf WA terstruktur (*Kado Kejutan*, pengambilan, patokan budget). Tetap terisolasi di lazy chunk `studio-kit.min.js`.
  - `src/js/color-match.js`, `src/js/qr.js`, `src/js/assistant.js`: ekstraksi warna foto outfit lokal (Canvas API, *k-means* + jarak *redmean*), encoder QR ISO/IEC 18004 mandiri dengan payload *binary v2* `?racik=` (5 byte header + 8 byte/item + pemotongan UTF-8 aman) + fallback decode v1 JSON, serta Asisten Florist lokal 100% *rule-based* (nol API key).
  - `index.html`, `src/js/app.js`, `src/styles/09-stage3.css`: filter cepat katalog + *empty state*, toggle `Same-Day` (`sameDayConfirmed: false`), Wishlist (`sr_wishlist_v1`) & Compare Drawer 2 buket, status buka/tutup real-time WIB, Tips Perawatan 4 kategori, daftar pembayaran resmi tanpa tombol bayar langsung, colophon kredit, dan deep-link hydration `?racik=`.
- **Validasi & Koreksi Manusia (Catatan Perbaikan Teknis Nyata):**
  - **Kapasitas QR Version 10-L:** payload JSON `?racik=` awal berisiko melebihi batas 271 byte untuk buket padat hingga 16 item; diperbaiki dengan beralih ke format **binary v2** kompak (`5 + 16×8 = 133 byte` mentah / ≈180 karakter Base64URL) ditambah `utf8Truncate()` dan fallback bertingkat di `buildQrPayload()`.
  - **Penyelarasan skema item lintas modul:** menyelaraskan perbedaan penamaan field item (`{shapeId, colorHex, denomId}` vs `{id, hex, denom}`) agar normalisasi `studio.js`, `studio-catalog.js`, dan `encodeStudioState`/`decodeStudioState` di `qr.js` konsisten tanpa kehilangan data.
  - **Integrasi CSS latar & geometri Monument:** mencegah *override* latar pratinjau Studio agar tidak mengganggu latar krem pada Blueprint PNG ekspor maupun geometri *diamond split* `#aturan-stage` saat `09-stage3.css` digabungkan ke `styles.css`.
  - **Verifikasi browser HTTP lokal & koreksi visual (`http://localhost:4173`, Desktop `1440×900` & Mobile `390×844`):**
    - `npm.cmd run build` & `npm.cmd run publish` lulus (`Built bundle.js, 4 chunks, and styles.css (9 layers).`; `studio-kit.min.js` `600 KB`, `bundle.js` `1,09 MB`).
    - Node sanity check lulus (`catalog: 7`, `presets: 7`, `shapes: 15`, `pos: 16`, round-trip biner QR v2 `empty`/`bunga`/`money`/`16-item` -> `qrSize 29..53`, serta `color-match.js` pada sampel rose-gold kebaya menghasilkan rekomendasi *Harmoni Senada* valid).
    - **0 console errors** di Desktop & Mobile: Filter Cepat, empty state `Uang`, Wishlist & Compare 2 buket, 7 tab Studio, Color Tinting, `CONTOH · ILUSTRASI` Money Bouquet, Toggle `Toga Hitam`/`Outdoor`, Blueprint PNG (`626 KB`) terunduh, `?racik=` hydrate lintas tab, WIB status, Care Tips, pembayaran resmi, Asisten Florist lokal, dan Mobile bebas *horizontal overflow*.
    - **4 koreksi visual hasil inspeksi screenshot langsung (re-verified PASS):** (1) perbaiki logika `.on-dark` header di `src/js/app.js` agar tidak aktif saat `#aturan-stage` masih `.is-closed` (link navbar Desktop Studio kembali kontras), (2) naikkan posisi toast `#status` di atas `#studio-backdrops`, (3) beri *overflow clipping* pada `.dial-heading` mobile & `padding-top: 84px` pada `#studio` mobile agar bersih di bawah header sticky, dan (4) ubah tombol `#florist-bot` mobile menjadi ikon bulat `44×44px` + ruang bawah `.toko-colophon` agar tidak menutupi panah carousel maupun teks kredit.
    - *Catatan:* uji unggah file langsung di UI Auto Color-Match perlu dicoba manual di browser pengguna dengan foto kebaya/outfit asli (panel UI & mesin lokal `color-match.js` sudah terverifikasi).

### [2026-12-24] Peta dua cabang Jasmine Bouquet
- **PIC** Tim bersama Codex
- **Target** Memilih cabang Unsoed atau UMP dari beranda dan Kontak.
- **Strategi AI** Salin kondisi kerja Gemini secara terpisah. Gunakan koordinat Google Maps dari pengguna dan perspektif CSS di atas citra Esri.
- **Hasil** Modul branch-map, data cabang di store.js, tautan Maps, pilihan lokal dan draf WhatsApp. Build dan uji HTTP Chrome 1280 dan 390 piksel berhasil, termasuk kembali ke Unsoed dan mode pengurangan gerak.
- **Validasi & koreksi manusia** Pengguna memberikan dua tautan pin, menggantikan penanda kampus. Foto produk, tarif, nomor WhatsApp dan jam masih perlu konfirmasi.

### [2026-12-24] Penyesuaian koleksi Jasmine
- **PIC** Tim bersama Codex
- **Target dan strategi** Pisahkan simulasi katalog dari data cabang dan arahkan pengunjung ke Instagram yang diberikan pengguna.
- **Hasil** Nama desain deskriptif, panduan buket uang, asisten dua cabang, estimasi harga, serta konfirmasi jam dan ongkir melalui admin.
- **Validasi manusia** Foto katalog asli dan nomor admin terkini belum dikonfirmasi.

### [2026-12-24] Street View sebagai tampilan awal
- **PIC** Tim bersama Codex
- **Target** Lihat sekitar toko dari jalan, tampilkan satelit ketika pindah cabang.
- **Strategi AI** Sematan Street View dari menu Bagikan di Google Maps per lokasi, kontrol di luar panorama, dan pengurangan pembesaran satelit.
- **Hasil** Panorama interaktif, pilihan Satelit, dan perpindahan dua arah. Tautan pin asli tetap dipakai untuk navigasi.
- **Validasi manusia** Pengguna meminta tampilan jalan dan menilai satelit sebelumnya buram. Validasi akhir pengguna masih menunggu.

### [2026-12-24] Tahap 4 — Redesain Studio Buket Bergaya Bunchy (Riset REA, Sprite Foto Studio & Auto-Arrangement Canvas 2D) & Sinkronisasi ke `78b98b9` (Jasmine Bouquet)
- **PIC:** Tim (AI-assisted, riset arsitektur via REA + implementasi orisinal + sinkronisasi GitHub `origin/main`)
- **Masalah / Target:** Meningkatkan realisme visual & kemudahan merangkai pada Studio Buket dengan inspirasi UX dari `bunchy.co.uk`, lalu menggabungkannya dengan update terbaru di `origin/main` (`78b98b9`: brand **Jasmine Bouquet**, peta 2 cabang **Unsoed / UMP** dengan Street View & transisi satelit Esri).
- **Riset Arsitektur REA (Hanya Inspirasi Arsitektur — Tanpa Menyalin Kode/Aset Gambar):**
  - `list-browser-targets`: `ev_1a722ff09d1b45d5ea1e0a70dffbeab1dd16b76a239327912bfea158b655e9b8`
  - `inspect-web-page`: `ev_34ad10e970a9e1b50db3120579b733e4eaabb73f6aac138c0289e4d1bbe98b1c`
  - `analyze-web-bundle`: `ev_cca4e0b7d52b66afe0349c873ab9e986aee1b72849f20357efa8548f0839302e`
  - `export-web-scripts`: `ev_ce5a27bbe582d5b44a1beeec3ba7e93bbf6cb411fb91b06143a085da915b3b14`
  - `analyze-javascript-application`: `ev_287c4878d9714708260507a2cddc5f419155966c15850feb282f5b6883d0c533`
- **4 Pilar Implementasi Orisinal:**
  1. **14 Sprite Foto Studio `.webp` (`assets/studio/*.webp`, `339.930 B` / `332 KB`, *lazy-loaded*)** menggantikan `src/js/pieces.js` (483 KB base64 low-poly, dihapus): diproses lewat `scripts/process-studio-sprites.py`. Kredit: Wikimedia Commons (`Extracted pink rose.png` CC BY-SA 3.0, `A sunflower-Edited.png` Public Domain, `Daisy.png` CC BY-SA 3.0), Rawpixel via Openverse (`Plant Fern Isolated` CC0), render studio Nano Banana (`wrap_base`, `carnation`, `tulip`), serta 6 sprite studio Python *2× supersampled*.
  2. **Auto-Arrangement Solver (`src/js/bouquet-layout.js`):** phyllotaxis *golden-angle*, *greedy RGB color dispersion*, 60 iterasi *circle-packing*, `autoGreenery` (UID negatif), `containerScale` dinamis, dan *Shuffle* deterministik (`seed`).
  3. **Kompositor Softbox Canvas 2D 8-Pass & Fisika Pegas (`src/js/bouquet-stage.js`):** *wall shadow*, wadah belakang, tangkai Bezier, daun/filler, `backingLayer` (*cavity AO* + *throat fade*), *inter-bloom AO*, `bloomLayer` (*unified dome/keylight*), wadah depan + pita + kartu ucapan mini, *tap-to-remove*, dan `renderStillTo()`.
  4. **Antarmuka Taktil Bergaya Bunchy (`index.html`, `src/js/studio.js`, `src/styles/09-stage3.css`):** pill `#count` → `#stem-sheet`, tombol bulat *Undo* (`↶`) & *Shuffle* (`🔀`), toast `Urungkan` (6 dtk), 3 tampilan *bottom-bar* (`Isi Buket` 6 kategori + `Daun Otomatis`, `Wadah & Pita`, `Ucapan`), kartu lingkaran (*horizontal swipe strip* mobile `<= 900px`), CTA pill gelap, serta atribusi foto terbuka di `.toko-colophon`.
- **Upgrade Codec QR Binary v3 (`src/js/qr.js`):** header 7 byte (`FORMAT_V3 = 0x03`, `seed`, `autoGreenery`) + 4 byte/item (maks. **30 tangkai/isi**), kompatibel mundur `v2`/`v1`, dengan prefix kode draf **`JB-XXXX`** untuk Jasmine Bouquet.
- **Integrasi ke `origin/main` (`78b98b9` — Jasmine Bouquet):**
  - `main` disinkronkan ke `78b98b9` (mempertahankan seluruh `src/data/store.js`, `src/js/branch-map.js`, `src/styles/10-branch-map.css`, `01-base.css`, `08-split.css`, `index.html` Jasmine Bouquet, dan `assistant.js` 2 cabang).
  - `{ explicit: true }` diterapkan kembali di `src/js/app.js` agar scroll pasif tidak menimpa deep-link `?racik=`.
  - Blueprint PNG kini menyertakan header `Jasmine Bouquet`, kode `JB-XXXX`, dan metadata cabang terpilih (`Cabang Unsoed` / `Cabang UMP`); `CANONICAL_SHARE_ORIGIN` memakai `location.origin + location.pathname` (fallback HTTPS jika non-HTTP).
  - Teks panduan navigasi `src/js/assistant.js` diselaraskan ke 3 tombol bilah bawah Studio baru.
- **Ukuran Build & Validasi:** `Built bundle.js, 4 chunks, and styles.css (10 layers).`; `studio-kit.min.js` menyusut dari ~`600 KB` ke **`126,6 KB`**; seluruh 14 `.webp` di `dist/assets/studio/`. Node sanity check (0/1/5/14/30 tangkai, QR v3 `<= 270/271 B`, compat v2) dan verifikasi ulang Desktop/Mobile lulus tanpa error console/network.

### [2026-12-24] Implementasi Chatbot Asisten Florist v2.0 & Sinkronisasi ke `origin/main` (`95f5f1d`)
- **PIC** Tim bersama AI Agent
- **Masalah / Target** Mengacu ke `docs/prd_fitur_chatbot_asisten_florist.md`: mengubah widget Asisten Florist lokal (*rule-based*) menjadi arsitektur Full AI via **Vercel Serverless Proxy (`api/chat.js`)** dengan perlindungan keamanan berlapis, HTTP security headers di `vercel.json`, dan integrasi satu klik ke Studio Buket 2D (`applyChatbotPreset`).
- **Strategi AI** Memisahkan validasi/sanitasi ke modul murni `src/lib/chat-security.js`, memakai Gemini Interactions API (`@google/genai`, `store: false`, `gemini-3.5-flash-lite`, `max_output_tokens: 350`, `safety_settings`, JSON schema ketat, timeout 15 detik server / 18 detik client), merender balasan strictly dengan `textContent` (nol Markdown/`innerHTML`), serta menambahkan rate limit 15 req/menit per IP (Upstash Redis opsional dengan fallback in-memory).
- **Hasil Teknis**
  - Backend: `api/chat.js`, `src/lib/chat-security.js`, `scripts/dev-server.cjs`, `.env.example`, header keamanan di `vercel.json`, serta `.gitignore` (`!.env.example`).
  - Frontend: `src/js/assistant.js` (4 quick chips, `sessionStorage` riwayat sesi, disclaimer permanen, *graceful error fallback* ke Studio 2D & WA), integrasi `onApplyChatbotPreset` di `src/js/app.js`, dan perbaikan `flex: 0 0 auto` pada `.bot-chips` di `src/styles/09-stage3.css`.
  - Adaptasi Tahap 4 (`95f5f1d`): `applyChatbotPreset(preset)` di `src/js/studio.js` diperbarui agar memakai auto-arrangement solver (`normalizeState`, `bumpUidCounter`, `renderPickerCategory`, 18 `SHAPES` termasuk `ranunculus`, `tulip`, `leaf_fern`).
- **Validasi & Koreksi Manusia**
  - Menyiapkan `.env.example` tanpa secret; `AI_API_KEY` (Google AI Studio Free Tier) diisi oleh pengguna di `.env.local` dan Vercel Environment Variables.
  - Uji otomatis meliputi validasi role `history`, truncation, pre-filter injeksi/Base64/Morse, URL stripping, post-filter output, rate limiting 15 req/menit, origin check, error 503 saat API key kosong, sanitasi preset Studio, build produksi, dan smoke-test HTTP server lokal beserta 4 security headers.

### [2026-12-24] Rombak Bagian Pilihan (`#showcase-tour`) Menjadi 5 Baris Zig-Zag Vertikal dengan Buket 3D Melayang & Semburan Kelopak Bunga
- **PIC:** Tim (AI-assisted)
- **Masalah / Target:** Mengacu permintaan pengguna & `docs/PRD.md`: tampilan sticky 1 kartu sebelumnya terlalu kaku dan tidak sesuai keinginan; pengguna menginginkan **daftar vertikal 1–5 langsung tampil dari atas ke bawah** dengan buket 3D berukuran lebih proporsional yang **berpindah melayang zig-zag (kiri→kanan→kiri→kanan→kiri)** saat di-scroll, diberi animasi *Whirl-Bloom* + kelopak bunga saat berganti buket, serta menghapus 2 buket camilan (`Camilan Biru`, `Camilan Marun`) dari katalog utama hingga berakhir di `Mawar Putih`.
- **Strategi AI / Ringkasan Prompt:**
  1. Memeriksa repositori referensi `https://github.com/mattpocock/skills.git` sesuai permintaan pengguna (berisi skill workflow rekayasa seperti `grill-me`, `prototype`, `code-review`, `tdd` — tidak perlu diinstal untuk rombak 3D/UI ini).
  2. Membangun katalog 5 buket bunga terpusat (`src/data/store.js`, `src/data/studio-catalog.js`, `src/js/assistant.js`) dengan `thumbKey` eksplisit dan menghapus kategori `snack` dari filter katalog.
  3. Iterasi 1 sempat berupa stage sticky + panel kanan + dock bawah; setelah dikoreksi pengguna, langsung dirombak menjadi **arsitektur 3 lapis scroll alami** (`.sc-bg-sticky` latar/halo, `.sc-flow` 5 baris zig-zag, `.sc-fg-sticky` 1 konteks WebGL 3D + Canvas 2D `src/js/petal-burst.js` + rail langkah samping).
- **Hasil Teknis:**
  - `src/data/store.js` & `src/data/studio-catalog.js`: 5 katalog bunga (`Rosé Artifisial`, `Krem Emas`, `Aster Merah Muda`, `Hortensia Biru`, `Mawar Putih`), `PRESET_TO_STUDIO` 5 entri selaras; `src/js/assistant.js` diselaraskan (rekomendasi Ulang Tahun → `Hortensia Biru`, pertanyaan snack diarahkan ke template Studio).
  - `src/js/petal-burst.js` (baru, Canvas 2D murni / nol WebGL): semburan kelopak spiral, bunga mini 5 kelopak, kilau emas, dan cincin halo botanis.
  - `index.html`, `src/js/app.js`, `src/styles/07-redesign.css`, `src/styles/09-stage3.css`: 5 baris zig-zag vertikal (`.sc-row--left` / `.sc-row--right`), penerbangan kurva cubic smoothstep *DOM-anchored* antar `.sc-row-stage`, `velocity banking`, *Whirl-Bloom* 3D, keluar mulus di bawah Baris 5 tanpa menutupi `#studio`, serta `#photo-stage` & `#compare-drawer` berpusat di viewport.
  - `src/js/studio.js`: memperbaiki handoff `openPreset(i, { explicit: true })` agar klik `Rangkai versi ini ↗` pada `Mawar Putih` benar-benar memuat **8 tangkai** preset `Mawar Putih` (bukan default 14 tangkai `TEMPLATES.bunga()`).
- **Validasi & Koreksi Manusia (Browser HTTP Desktop `1440×900` & Mobile `390×844`):**
  - Menemukan & memperbaiki **4 masalah nyata** dari pengujian & inspeksi screenshot langsung:
    1. `<header class="sc-header">` mewarisi `position: fixed` global dari `01-base.css` → diubah menjadi `<div class="sc-header">` sehingga tidak lagi menutupi Hero, navbar, `#sc-compare-btn`, maupun filter mobile.
    2. `ReferenceError: tourProg is not defined` pada `decorate(...)` → diganti ke rasio `floatSlot / Math.max(1, order.length - 1)`.
    3. Sudut `scrollSpin = floatSlot * pi * 1.15` membuat buket berhenti menghadap belakang pada Baris 2 & 5 → diperbaiki menjadi `floatSlot * pi * 2` (`360°` penuh per baris) agar **seluruh 5 buket selalu menghadap depan** saat berhenti.
    4. Skala buket mobile `0.44` sedikit menyentuh judul kartu → disesuaikan menjadi `0.39` dengan `min-height: 296px` pada `.sc-row-stage` mobile.
  - Re-verifikasi pasca-perbaikan: **0 console errors**, **0 failed network requests**, build & publish bersih (`Built bundle.js, 4 chunks, and styles.css (10 layers).`), *zig-zag* kiri→kanan→kiri→kanan→kiri, *Whirl-Bloom* + `petal-burst.js`, `Mawar Putih` → Studio `8 tangkai`, `#compare-drawer`, `#photo-stage`, filter `Bunga Segar` / `Uang` empty state, dan layout mobile bebas *horizontal overflow* lulus seluruhnya.

### 2026-12-24 | Tim bersama Codex | Integrasi katalog dan asisten
- Target dan strategi AI — Gabungkan showcase Gemini dengan chatbot AI dari main. Pertahankan pembacaan katalog melalui STORE dan dukungan preset Studio.
- Hasil — Build berhasil. Chrome melalui HTTP lokal menampilkan lima baris katalog dan satu asisten pada lebar 1280 dan 390 piksel tanpa luapan horizontal.
- Validasi manusia — Pengguna meminta integrasi kedua pembaruan. Respons layanan AI belum diuji.

### [2026-12-24] Transisi Hero → Pilihan *Botanical Sunrise Horizon Dome* (Inspirasi Arsitektur Corridor Advisors)
- **PIC:** Tim (AI-assisted)
- **Masalah / Target:** Mengganti perpindahan kaku berbasis *scroll-snap* (`#snap`) dari Hero menuju bagian Pilihan dengan transisi kubah cahaya lembut berlapis saat di-scroll, terinspirasi secara optik/arsitektur dari `https://corridoradvisors.com/` (**tanpa menyalin kode maupun aset pihak ketiga** — 100% orisinal).
- **Observasi Arsitektur Referensi:** Panggung 3D CSS `perspective` dengan 3 lapisan elips ber-`blur` yang membuka miring (`rotateX` ~`72deg` → ~`19deg`) dan mengembang ringan (`scaleY`) seiring scroll kontinu 1:1 tanpa *scroll-snap*, lalu menyatu mulus ke warna dasar terang section berikutnya dengan potongan `clip-path` bawah yang tajam.
- **Hasil Teknis:**
  - `index.html`: menambahkan `.opening-tail` dan `#hero-horizon` (3 lapis `.hh-halo-rose`, `.hh-halo-gold`, `.hh-dome-cream`), serta menghapus `<div id="snap">`.
  - `src/styles/08-split.css`, `src/styles/07-redesign.css`, `src/styles/01-base.css`: mengimplementasikan palet *botanical sunrise* (`#c95c78` → `#e6be82` → `#fff8ef`) dengan `perspective: 1400px` murni CSS (nol WebGL tambahan), scrim penghalus sambungan atas `main #showcase::before`, pemangkasan `clip-path` bawah agar nol garis sambungan, dukungan `prefers-reduced-motion`, aturan aman Quiz (`data-scene="1..4"` otomatis menyembunyikan `#hero-horizon` & `.opening-tail`), dan membersihkan aturan mati `#snap`.
  - `src/js/app.js`: menghapus `installSnap`, menetralkan fade `--out` pada `.cover`, menyambungkan `--hh-rx`, `--hh-sy`, `--hh-rose`, dan `--hh-gold` dengan redaman halus di `frame(now)`, menyelaraskan transisi navbar (`y > h * 0.42`), dan menunda alokasi WebGL buket (`y > h * 0.45`).
- **Validasi & Koreksi Manusia (Browser HTTP Desktop `1440×900` & Mobile `390×844`):**
  - `npm.cmd run build` & `npm.cmd run publish` lulus (`Built bundle.js, 4 chunks, and styles.css (10 layers).`).
  - **0 console errors**, **0 failed local requests** (31 request lokal sukses).
  - Desktop & Mobile terverifikasi lewat tangkapan layar langsung: `scrollY = 0` Hero murni tanpa bocoran krem, scroll kontinu tanpa *snap hijack* (berhenti tepat di `scrollY = 183`, `300`, `507`, `750`, `1083`), sambungan kubah ke `#showcase` (`#fff8ef`) mulus tanpa garis batas, navbar beralih ke frosted light secara halus, **Quiz** (`Temukan buketmu ↗` & `← Kembali`) tetap berfungsi mulus di `100svh` dengan `#hero-horizon` tersembunyi, seluruh section bawah (Row 1–5 zig-zag, `#studio`, `#aturan-stage`, `#toko`) bebas regresi, dan Mobile bebas *horizontal overflow*.

### [2026-12-24] Rombak Total Pilihan: Panggung Tunggal `100svh` 1-Buket (*Floral Universes* — Inspirasi Reel `@srii_tech_`)
- **PIC:** Tim (AI-assisted)
- **Masalah / Target:** Setelah meninjau referensi Instagram Reel (`Dgcn4lfB3XV`, *"BLOOM — The Art of Flowers"* oleh `@srii_tech_`), pengguna meminta bagian di bawah Hero dirombak total menjadi **1 layar ringkas berisi 1 buket mengambang yang bisa diganti-ganti** agar tidak terlalu banyak slide/scroll panjang.
- **Strategi AI / Implementasi Orisinal:** Mempelajari konsep tata letak dan gerak dari tangkapan layar Reel (tanpa menyalin kode maupun aset pihak ketiga — 100% orisinal, nol konteks WebGL tambahan), lalu mengganti arsitektur 5 baris zig-zag dengan 1 panggung `100svh` interaktif.
- **Hasil Teknis:**
  - `index.html`: mengganti `#bouquet-rows`/`#bouquet-rail` menjadi panggung `#showcase[data-theme="light"]` berisi `#sc-watermark`, 2 layer pita satin SVG (`#sc-ribbon-back`, `#sc-ribbon-front`), `#stage-halo`, 1 `#model` 3D *lazy-load*, `#petal-burst` Canvas 2D, `.sc-topbar` dengan *popover* `#catalog-filters`, `.sc-main` split editorial + `#sc-visual-slot`, dan `.sc-footer` 3 zona (`01 / 05` | `← [5 pill] →` | `Gulir ke studio ↓`).
  - `src/js/app.js`: menambahkan `UNIVERSES` (5 tema warna terang/gelap adaptif; slot awal `Rosé Artifisial` terang agar menyatu mulus ke `#hero-horizon`), `sweepRibbon()`, *crossfade* latar radial, *Whirl-Bloom* `2π` + *lateral glide* + `petalBurst`, kontrol `←`/`→`, klik 5 pill, *swipe* horizontal, keyboard `ArrowLeft`/`ArrowRight`, *popover* Filter (`#sc-filter-toggle`), sinkronisasi `header.on-dark`, dan 1 instance `showcaseGarden` (`Type Garden`).
  - `src/styles/07-redesign.css` & `src/styles/09-stage3.css`: menghapus CSS zig-zag lama, menambahkan variabel tema `--sc-*` terang/gelap, mengubah `#catalog-filters` menjadi *popover* melayang, menyelaraskan `.sc-fav-btn` & `.sc-compare-btn` terhadap tema gelap, dan mempertahankan dukungan `prefers-reduced-motion: reduce`.
- **Validasi & Koreksi Manusia (Browser HTTP Desktop `1440×900` & Mobile `390×844`):**
  - Build & publish lulus (`Built bundle.js, 4 chunks, and styles.css (10 layers).`, `Published production bundle to dist/.`); **0 console errors**, **0 failed local requests**.
  - **Uji awal** lulus semua fitur inti (5 *universe* `01..05` + `on-dark`, sapuan pita satin & *petal burst*, Filter `Bunga Segar` `01/03` & `Uang` *empty state*, `Foto asli ↗`, `Bandingkan (2/2)`, `Mawar Putih` → Studio `8 tangkai · Compact`, `#aturan-stage`, `#toko`), namun inspeksi screenshot menemukan **4 detail UX**:
    1. Kelopak `#dust` memakai `translateY(%)` sehingga mengumpul di tepi atas → diganti ke `svh` agar tersebar merata penuh.
    2. `#catalog-filters .cf-sameday` menimpa `[hidden]` sehingga `Same-Day` unconfirmed tampil → ditambahkan `[hidden] { display: none; }`.
    3. Chip filter di Mobile terpotong secara horizontal (`"Blo..."`, `"Rp60r"`) → diubah ke `flex-wrap: wrap`.
    4. FAB `Konsultasi Buket` menutupi `Gulir ke studio ↓` (Desktop) & `#sc-next` (Mobile) → `padding-bottom` `.sc-shell` ditambah (Desktop `clamp(74px,8.6svh,86px)`, Mobile `68px`).
  - **Re-verifikasi** pasca-perbaikan lulus penuh: **0 console errors**, **0 failed local requests** (50 request), jarak bersih `27.8px` (Desktop) & `11.8px` (Mobile) di atas FAB, klik `#sc-next` mobile tanpa *auto-scroll*, kelopak tersebar penuh, chip mobile terbungkus utuh, `Same-Day` tersembunyi, dan nol *horizontal overflow* (`374.67px <= 390px`).

### 2026-12-24 | Tim bersama Codex | Integrasi tampilan satu buket
- Target dan strategi AI — Ambil perubahan Gemini sejak integrasi terakhir dan pertahankan chatbot AI dari main.
- Hasil — Build sukses. Klik berikutnya menampilkan 02 pada Chrome HTTP lokal lebar 1280 dan 390 piksel. Satu widget asisten muncul dan lebar halaman sesuai viewport.
- Validasi manusia — Pengguna meminta agar perubahan tim tidak bertabrakan. Tinjauan visual akhir menunggu tim.
