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
