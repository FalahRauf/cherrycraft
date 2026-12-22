# SunnyRose | Gerak mawar pembuka

Versi terpisah dari d59d23b. Tidak ada berkas buket GLB, app.js, studio maupun bundle hasil build di patch ini.

## Integrasi

Setelah perubahan lain selesai, jalankan git apply --check SunnyRose-Wind.patch dari folder proyek. Bila pemeriksaan berhasil, gunakan git apply SunnyRose-Wind.patch lalu npm run build. Jika ada konflik, gabungkan flight.js dan petal-touch.js secara manual. Pertahankan pemanggilan flight(cover,reduced) dan petalTouch(cover,reduced) masing-masing satu kali. Uji dengan server HTTP agar model GLB yang sudah ada dapat dimuat.

## Sumber

- wind-shape.js menghasilkan permukaan parametrik 39 kelopak, lima daun, dan batang. Model sumber Baku memakai fungsi yang sama dengan Three.js. Shader dan animasi berjalan di browser. Berkas Blender berisi geometri statis.
- wind-baku.js dijalankan di sesi Baku kosong yang dikhususkan untuk mawar ini. Skrip mengganti isi scene aktif. Jangan gunakan sesi yang menyimpan karya lain. Ekspor wind-geometry.json dari sesi tersebut lalu jalankan node wind-light.cjs bila bentuk berubah. Simpan hasil wind-light.js dan jalankan npm run build.
- petal-touch.js mengatur aliran angin, respons pointer, cahaya dan perubahan ukuran. flight.js mengatur kupu-kupu. Titik hinggap diambil dari kelopak 30 dan 32. Perbarui indeks vertex jika jumlah segmen berubah.
- Referensi gerak dari MengTo/Skills, bagian 3d-falling-leaves dan perching-butterfly. Perbedaan fase memberi tiap kelopak gerak tersendiri dalam satu arus. Bayangan antarpermukaan dihitung sebelumnya dan tidak berubah saat tertiup.
- Mode hemat data dan perangkat tanpa WebGL memakai mawar foto. Preferensi reduced motion menghentikan simulasi pada posisi tenang.
