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

### [2026-12-24] Implementasi Chatbot Asisten Florist v2.0 (Branch `feat/chatbot-ai`)
- **PIC** Tim bersama AI Agent
- **Masalah / Target** Mengacu ke `docs/prd_fitur_chatbot_asisten_florist.md`: mengubah widget Asisten Florist lokal (*rule-based*) menjadi arsitektur Full AI via **Vercel Serverless Proxy (`api/chat.js`)** dengan perlindungan keamanan berlapis, HTTP security headers di `vercel.json`, dan integrasi satu klik ke Studio Buket 2D (`applyChatbotPreset`).
- **Strategi AI** Memisahkan validasi/sanitasi ke modul murni `src/lib/chat-security.js`, memakai Gemini Interactions API (`@google/genai`, `store: false`, `gemini-3.5-flash-lite`, `max_output_tokens: 350`, `safety_settings`, JSON schema ketat, timeout 7 detik), merender balasan strictly dengan `textContent` (nol Markdown/`innerHTML`), serta menambahkan rate limit 15 req/menit per IP (Upstash Redis opsional dengan fallback in-memory).
- **Hasil Teknis**
  - Backend: `api/chat.js`, `src/lib/chat-security.js`, `scripts/dev-server.cjs`, `.env.example`, header keamanan di `vercel.json`, serta `.gitignore` (`!.env.example`).
  - Frontend: `src/js/assistant.js` (4 quick chips, `sessionStorage` riwayat sesi, disclaimer permanen, *graceful error fallback* ke Studio 2D & WA), integrasi `onApplyChatbotPreset` di `src/js/app.js`, `applyChatbotPreset(preset)` di `src/js/studio.js`, dan styling status di `src/styles/09-stage3.css`.
- **Validasi & Koreksi Manusia**
  - Menyiapkan `.env.example` tanpa secret; `AI_API_KEY` (Google AI Studio Free Tier) diisi oleh pengguna di `.env.local` dan Vercel Environment Variables.
  - Uji otomatis meliputi validasi role `history`, truncation, pre-filter injeksi/Base64/Morse, URL stripping, post-filter output, rate limiting 15 req/menit, origin check, error 503 saat API key kosong, sanitasi preset Studio, build produksi, dan smoke-test HTTP server lokal beserta 4 security headers.
