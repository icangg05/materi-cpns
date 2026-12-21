# Ruang SKD CPNS 2026

Situs privat berisi kisi-kisi dan rangkuman materi SKD CPNS 2026 (TWK, TIU, TKP) beserta latihan soal.

Stack: aplikasi satu halaman (SPA) **React 19** + **React Router 8** (di-build dengan **Vite**), **Express 5** sebagai API dan penyaji halaman, **Tailwind CSS v4** (di-build). Pindah halaman, membuka modal, dan mengerjakan soal tidak memuat ulang halaman. Halaman masuk, offline, dan galat tetap template **Eta** yang dirender di server, jadi masuk tetap jalan tanpa JavaScript. Data materi tetap di file JSON (`materi/`). Semua halaman, data, dan gambar materi hanya bisa dibuka setelah masuk.

## Menjalankan

Perlu Node.js 22 atau lebih baru, dan Postgres (lihat [Database](#database)): di lokal pakai database percobaan, jangan database situs live.

```bash
npm install
echo "DATABASE_URL='<url database percobaan>'" > .env   # sekali; .env tidak di-commit
npm run db:siapkan # buat tabel (aman diulang)
npm run sandi -- icang --pemantau                     # akun untuk mencoba di lokal
npm run dev        # Tailwind (watch) + Vite (watch) + server (restart otomatis), buka http://localhost:3000
```

Perintah lain:

| Perintah | Fungsi |
| --- | --- |
| `npm run build` | Build CSS dan JS sekali (`build:css` + `build:js`, keduanya diminify) |
| `npm run build:css` | `src/css/app.css` → `public/assets/css/app.css` (Tailwind) |
| `npm run build:js` | `client/` → `public/assets/spa/app.js`, dan PDF.js di file terpisah (Vite) |
| `npm start` | Jalankan mode produksi (jalankan `npm run build` dulu) |
| `npm run sandi -- <nama>` | Tambah pengguna / ganti kata sandi (lihat di bawah) |
| `npm run db:siapkan` | Buat tabel database yang belum ada (`server/skema.sql`) |

Semua perintah di atas yang menyentuh database membaca `DATABASE_URL` dari `.env` (`node --env-file-if-exists`).

`public/assets/css/app.css` dan `public/assets/spa/` adalah hasil build, jadi tidak di-commit. Saat `npm run dev`, perubahan di `client/` dibuild ulang otomatis (tanpa minify, dengan sourcemap); muat ulang halaman untuk melihatnya. Port bisa diganti dengan `PORT=4000 npm run dev`.

## Akses masuk

Masuk memakai nama pengguna + kata sandi yang diperiksa di server. Data pengguna ada di tabel `pengguna` di database. Isinya hanya salt dan sidik kunci (scrypt + SHA-256), bukan kata sandi.

```bash
npm run sandi -- icang                   # buat kata sandi acak baru (ditampilkan sekali), atau tambah pengguna baru
npm run sandi -- icang --tanya           # ketik kata sandi sendiri (minimal 10 karakter)
npm run sandi -- icang --pemantau        # sekaligus jadikan akun pemantau (--bukan-pemantau untuk mencabut)
npm run sandi -- icang --hapus           # hapus pengguna beserta riwayatnya
```

`npm run sandi` menulis ke database di `DATABASE_URL`, jadi di lokal ke database percobaan. Untuk akun di situs live, jalankan di server: `cd /var/www/ruangskd && docker compose -f compose.prod.yml exec app node scripts/atur-sandi.js <nama>`. Perubahan langsung berlaku tanpa commit atau deploy (paling lama 1 menit, karena daftar pengguna diingat sebentar per instance). Mengganti kata sandi otomatis mengeluarkan sesi lama pengguna itu di semua perangkat.

- **Satu akun, satu perangkat (khusus `icang` dua).** Masuk di perangkat baru otomatis mengeluarkan perangkat sebelumnya (tidak dikunci ke alamat IP, jadi pindah WiFi ↔ data seluler tetap aman). Perangkat lama diarahkan ke halaman masuk (tanpa pesan khusus) saat membuka materi yang belum dimuat, saat tab dibuka lagi, atau paling lama ±1 menit kalau halamannya sedang terbuka (`client/lib/sesi.js` mengecek `/sesi`). Detailnya di `server/sesi.js`.
- **Dua perangkat untuk `icang`** (diminta pengguna 2026-12-11; daftar akunnya `DUA_PERANGKAT` di `server/sesi.js`). Dua login terakhir tetap berlaku, dan login ketiga mengeluarkan yang paling lama. Masuk ulang di browser yang sama menggantikan sesi browser itu sendiri, jadi perangkat satunya tidak ikut keluar; browsernya dikenali dari cookie `alat` (id acak, `HttpOnly`, 1 tahun, tidak memberi akses apa pun). Keluar hanya mengakhiri perangkat itu. Dua browser di satu HP, atau mode samaran, dihitung dua perangkat.
- **Riwayat masuk** di `/info-login` (butuh masuk): akun pemantau (`icang`) melihat semua akun, akun lain hanya akunnya sendiri. Isinya 20 login terakhir dengan waktu, nama perangkat (mis. "Chrome di Android 14 (Samsung SM-A525F)"), kota perkiraan (hanya login lewat Vercel dulu; di server sendiri tidak ada), dan status sesinya (sedang aktif, keluar, digantikan, berakhir). Panel tiap akun menampilkan status login dan kotak Aktivitas; seluruh riwayat login dibuka lewat tombol **Lihat riwayat login**, yang tampil sebagai modal.
- **Status login dan aktivitas dibedakan.** Status login perangkat ("Masih login", "Digantikan", "Keluar", "Berakhir") ditandai titik diam. Kotak **Aktivitas** menunjukkan apakah aplikasinya sedang dibuka ("Sedang membuka aplikasi" bila tercatat dalam 3 menit terakhir; hanya titik ini yang berkedip) atau tidak ("Tidak sedang membuka aplikasi" + kapan terakhir dibuka), beserta halamannya (mis. "TWK › Pancasila › Sila ke-1"). Login yang masih berlaku ikut menampilkan aktivitas terakhirnya. Aplikasi melaporkan alamat halaman lewat `/sesi?hal=<alamat>` setiap pindah halaman, lalu tiap 1 menit selama tab terlihat (`client/lib/sesi.js`). Server menyimpannya di baris login sesi itu (`sesi_masuk.akses_*`: waktu dan alamat), tetapi halaman yang sama paling sering ditulis sekali per menit per instance agar database tidak ditulis terus-menerus; pindah halaman selalu ditulis. Hanya alamat berbentuk `/…` yang diterima. Nama halaman disusun dari judul materi di `server/api.js` (`namaHalaman`). Halaman riwayat memuat ulang datanya tiap menit selama tab terlihat (2 query untuk semua akun tiap kali) dan saat tab dibuka lagi. Membuka halaman riwayat sendiri tidak dihitung sebagai aktivitas. Sejak 2026-12-09 halaman ini butuh masuk (sebelumnya terbuka tanpa masuk); tanpa sesi, `/info-login` dialihkan ke `/masuk?lanjut=/info-login` dan `/data/info-login` dijawab 401. Server yang menyaring datanya (`riwayatUntuk` di `server/auth.js`, `infoLogin` di `server/api.js`), bukan aplikasi, dan alamat IP tetap tidak dikirim. Tautannya ada di menu akun. Model HP dan versi OS asli didapat dari Client Hints Chrome/Edge (`server/perangkat.js`); Safari dan Firefox tidak mengirimnya, jadi di sana hanya tampil "Safari di iPhone" dan sejenisnya.
- **Mode pantau** (hanya akun yang kolom `pemantau`-nya aktif di tabel `pengguna`, diatur dengan `npm run sandi -- <nama> --pemantau`; sekarang `icang`): dari menu akun, **Lihat sebagai Imam/Esyhaska** membuka aplikasi sebagai akun itu, tanpa kata sandinya dan tanpa membuatnya keluar. Form `POST /pantau` (`sebagai=<id>`) memasang cookie `HttpOnly` terpisah (`pantau`, `__Host-pantau` di HTTPS; cookie sesi browser) di perangkat pemantau, dan `POST /pantau/selesai` (tombol **Kembali ke akun Icang**) menghapusnya. Keluar atau masuk lagi juga menghapusnya. Server hanya menghormati cookie itu bila sesi utama perangkat itu sah milik akun pemantau, jadi akun lain yang memasang cookie sendiri tidak berpengaruh. Sesi aktif akun yang dipantau tidak disentuh. Selama mode ini, avatar di header menjadi ikon mata merah (tanpa watermark di layar, dihapus atas permintaan 2026-12-09), dan pengerjaan soal dimatikan: latihan subbab tidak bisa dimulai sebagai kuis (soalnya langsung tampil, opsi terkunci, kunci tidak bisa dibuka), serta **Mulai latihan** dan **Ulangi latihan** di Mini Tryout (`client/lib/pantau.js`). Aplikasi juga tidak menulis penanda **Lanjutkan**, riwayat Mini Tryout, dan tanda sudah dibaca (baris penandanya tidak tampil), dan server menolak `POST /data/riwayat` dan `POST /data/dibaca` (403). Riwayat Mini Tryout akun yang dipantau, beserta hasil dan pembahasannya, serta centang sudah dibacanya bisa dilihat karena tersimpan di server. Halaman yang dibuka saat memantau dicatat di akses sesi pemantau dengan `sebagai`, dan `/info-login` pemantau menampilkannya sebagai "Login sebagai Imam → TWK › Pancasila", serta di panel akun yang dipantau kapan terakhir dilihat dan di halaman apa (kolom `pengguna.dipantau_*`). Akun yang dipantau tidak melihat apa pun tentang itu: `/data/info-login` miliknya tidak memuat kolom `dipantau` maupun akun lain, dan status "Sedang membuka aplikasi" miliknya tidak berubah saat dipantau (diminta pengguna 2026-12-09; sebelumnya catatan itu sengaja terbuka bagi pemilik akun).
- Sesi disimpan di cookie `HttpOnly` yang tidak bisa dibaca JavaScript. Centang **Ingat saya** agar tetap masuk selama 3 hari. Tanpa ceklis, sesi berakhir saat browser ditutup atau paling lama 12 jam setelah masuk (`DURASI_SESI_MS` di `server/auth.js`). Batas 12 jam ini perlu karena Chrome dengan "Lanjutkan dari posisi terakhir" dan browser HP sering tetap menyimpan sesi walau browser ditutup.
- Salah 3 kali dari alamat IP yang sama dikunci 60 detik. Penghitungnya disimpan di memori server.
- Permintaan masuk/keluar dari situs lain ditolak (cek `Origin`), dan halaman memakai Content Security Policy ketat (`helmet`).
- **Tidak diindeks mesin pencari.** Setiap halaman memuat `<meta name="robots" content="noindex, nofollow">` (`views/layout.eta`), dan setiap respons, termasuk file statis, membawa header `X-Robots-Tag: noindex, nofollow` (`server/app.js`). `public/robots.txt` sengaja **tidak** memblokir perayapan: mesin pencari harus bisa membuka halaman untuk membaca `noindex`, sedangkan halaman yang diblokir robots.txt justru bisa tetap muncul di hasil pencarian (tanpa isi) bila ditautkan dari situs lain.

### Database

Akun, sesi aktif, riwayat masuk, riwayat Mini Tryout, dan tanda sudah dibaca disimpan di Postgres lewat `server/db.js` (driver `pg`). Di server, Postgres berjalan sebagai kontainer `db` di `compose.prod.yml`, tanpa port terbuka. Skemanya ada di `server/skema.sql`, berisi lima tabel:

- `pengguna`: akun, termasuk sesi aktif (`sid_aktif`, dan `sid_lain` untuk perangkat kedua icang) dan catatan "terakhir dipantau";
- `sesi_masuk`: satu baris per login, maks. 50 per akun;
- `riwayat_latihan`: 5 pengerjaan terakhir per latihan per akun, termasuk susunan opsi tiap soal saat dikerjakan (kolom `urutan`);
- `dibaca`: satu baris per subbab yang sudah dibaca per akun;
- `lalu_lintas`: byte video dan PDF Google Drive yang dikirim lewat server, per bulan (lihat [Pemutar video](#pemutar-video)).

Tabel dan kolom yang belum ada dibuat sendiri: `denganSkema` di `server/skema.js` menjalankan `server/skema.sql` saat Postgres menjawab galat `42P01` atau `42703`, lalu mengulang permintaannya. Skemanya idempoten, jadi `npm run db:siapkan` juga aman dijalankan berkali-kali.

- **Mencadangkan**: `deploy/cadangkan-db.sh` di server menyimpan salinan ke `/var/backups/ruangskd` (14 hari terakhir). Dijalankan manual; belum ada jadwalnya.
- **Memulihkan**: `docker compose -f compose.prod.yml exec -T db pg_restore -U skd -d skd --clean --if-exists < <file .dump>`.
- **Memindahkan dari Neon**: `deploy/pindah-dari-neon.sh` di server. Skrip ini menanyakan `DATABASE_URL` Neon, lalu menggabungkan semua datanya ke server (yang sudah ada di server tetap ada; kata sandi mengikuti Neon). Neon hanya dibaca.

Perilaku lain:

- **Cache.** Daftar pengguna diingat 60 detik per instance, dan sid yang cocok 10 detik, supaya tidak setiap permintaan (termasuk gambar materi) bertanya ke database.
- **Database bermasalah.** Halaman bagi yang sudah masuk tetap bisa dibuka: cek sesi aktif dilewati dan galatnya dicatat di log. Riwayat Mini Tryout dan centang sudah dibaca kosong sementara, dan pengerjaan baru serta tanda baru menunggu di antrean HP. Masuk baru menampilkan "Server sedang bermasalah".
- **Tanpa `DATABASE_URL`** (mis. `.env` belum diisi), server lokal memperingatkan saat mulai dan halaman masuk gagal.

#### Sebelum server sendiri

Sampai 2026-12-11 situs ini di Vercel dengan database Neon.

Sampai 2026-12-09 akun ada di `server/pengguna.json` dan sesi di Upstash Redis. Semuanya dipindah ke database produksi dengan skrip sekali jalan, sebelum dan sesudah deploy, jadi tidak ada yang ter-logout. Yang dipindah: tiga akun, sesi aktif beserta sisa waktunya, riwayat masuk, halaman terakhir tiap sesi, dan catatan dipantau. Setelah itu `pengguna.json`, Upstash, dan skrip pindahnya dihapus. Skripnya masih ada di riwayat git (commit `1cb9145`).

Karena hash sandi lama masih ada di riwayat git dan repo ini publik, kata sandi semua akun perlu diganti sekali (`npm run sandi -- <nama>` dengan URL produksi).

Riwayat Mini Tryout yang masih ada di HP pindah sendiri saat akun itu membuka aplikasi (lihat [Riwayat pengerjaan](#riwayat-pengerjaan)).

## Alamat halaman

Semua alamat di bawah (kecuali `/masuk`) menyajikan kerangka HTML yang sama (`views/spa.eta`); isinya dirender React di browser (`client/main.jsx`). Alamat yang tidak dikenal tetap mendapat kerangka itu dengan status 404, dan React menampilkan "Halaman tidak ditemukan".

| Alamat | Isi |
| --- | --- |
| `/` | Beranda: hitung mundur SKD, kartu subtes, kisi-kisi |
| `/subtes/twk` | Ringkasan subtes per poin kisi-kisi (`#bab-<id>` menyorot satu bab) |
| `/subtes/twk/<bab>/<subbab>` | Materi + latihan soal satu subbab |
| `/tryout` | Mini Tryout: semua latihan berwaktu, dikelompokkan per subtes, beserta skor terakhirnya |
| `/subtes/twk/latihan` | Mini Tryout TWK: daftar latihan berwaktu subtes itu (Latihan 1, 2, …) |
| `/subtes/twk/latihan/<nomor>` | Satu latihan berwaktu: riwayat pengerjaan, pilih durasi → konfirmasi → mode ujian. `?hasil=<id>` = hasil satu pengerjaan |
| `/subtes/twk/latihan/<nomor>/pembahasan` | Kunci dan pembahasan tiap soal latihan itu (`?hasil=<id>` = dengan jawaban pengerjaan itu; tanpa itu pengerjaan terbaru) |
| `/masuk` | Halaman masuk (`?lanjut=` = alamat tujuan setelah masuk) |
| `/info-login` | Riwayat masuk: semua akun bagi pemantau, akun sendiri bagi yang lain (butuh masuk) |

Alamat lama tetap bisa dipakai dan dialihkan otomatis: `/index.html` → `/`, `/subtes.html?id=twk#pancasila/sila-1` → `/subtes/twk/pancasila/sila-1`, `/#kisi-kisi` → beranda dengan modal kisi-kisi terbuka.

Modal (jadwal, kisi-kisi), daftar materi di HP, dan panel Isi halaman tercatat di riwayat browser: tombol Kembali di HP menutupnya, bukan meninggalkan halaman. Kembali ke halaman sebelumnya juga mengembalikan posisi gulirnya.

Di HP (lebar di bawah 768px) menu utama pindah ke **navigasi bawah** seperti aplikasi: Beranda, TWK, TIU, TKP, dan Mini Tryout (`NavBawah` di `client/komponen/Bingkai.jsx`). Kisi-Kisi tidak ada di bar ini: di HP modalnya dibuka dari kartu Kisi-Kisi di beranda dan chip kisi-kisi di halaman subbab. Bentuknya pil kaca biru tua (`korpri-950`, semi-transparan dengan blur) yang mengambang 12px dari tepi layar. Menu yang tidak aktif berupa lingkaran ikon: rumah (Beranda), perisai berbintang (TWK), otak (TIU), hati berjabat tangan (TKP), dan pewaktu (Mini Tryout, berlabel "Tryout"). Menu yang aktif melebar menjadi pil putih berisi ikon dan namanya. Perpindahan menu dianimasikan: bar di halaman baru mulai dari menu lama lalu bergeser ke menu baru (transisi `flex-grow`, warna, dan label yang memudar; mati bila pengguna memilih gerak dikurangi). Nama lengkap tiap menu ada di `aria-label`, dan ikonnya ada di `shared/ikon.js`. Ikon TWK sengaja bukan Garuda Pancasila, karena UU No. 24 Tahun 2009 membatasi pemakaian Lambang Negara. Di layar di bawah 360px, lingkaran mengecil ke 40px agar nama menu aktif tetap muat. Di halaman subtes, mengetuk pil menu yang sedang aktif membuka Daftar Materi (pil menampilkan ikon daftar kecil di samping nama menu). Header memakai pola yang sama (lihat **Header pil kaca** di bawah); di HP isinya hanya logo, tombol Daftar Materi (di halaman subtes), tombol cari, dan menu akun. Ruang pil (tinggi 56px + jarak bawah 12px + area aman iPhone) dicadangkan di bawah halaman dan tombol mengambang Isi halaman dinaikkan di atasnya (`.nav-bawah` di `src/css/app.css`). Mulai 768px, menu yang sama kembali ke header.

### Header pil kaca

Header (`Header` di `client/komponen/Bingkai.jsx`) berbentuk pil kaca yang sama dengan navigasi bawah: `korpri-950` semi-transparan dengan blur, garis putih tipis, dan kilap di tepi atas. Warnanya sengaja lebih gelap dari batik hero (`korpri-800`) supaya pil tidak menyatu dengan latar biru di belakangnya. Pil ini tinggi 56px (tombol 44px), mengambang 8px dari atas (12px mulai 768px). Pembungkusnya transparan dan tembus klik. Hero batik di bawahnya (beranda dan pita subtes, kelas `.hero-atas` di `src/css/app.css`) ditarik naik ke belakang pil, jadi pil mengambang di atas batik. Isinya: logo dalam lingkaran, nama situs (di HP di bawah 400px disembunyikan bila ada tombol Daftar Materi; nama tetap terbaca pembaca layar), menu utama, tombol Kisi-Kisi emas, tombol cari (lingkaran kaca pembesar, lihat **Cari materi**), dan menu akun (avatar emas). Menu utama (lima menu yang sama dengan bar bawah) di 768–1023px mengikuti bar bawah: menu lain berupa lingkaran ikon 44px dan menu aktif pil putih berlabel. Di rentang ini jarak antarmenu dirapatkan dan label tombol tidak boleh melipat, supaya lima menu, Daftar Materi, dan Kisi-Kisi muat sebaris di lebar 768px. Tombol Daftar Materi selalu berlabel (mulai 1024px tombol ini hilang karena daftar materi tampil di samping). Mulai 1024px semua menu berlabel. Setelah hero batik lewat, di belakang pil muncul pudaran warna latar (`data-lewat-hero`, `#site-header::before`) supaya teks halaman yang tergulir tidak bertabrakan dengan tepi pil. Perpindahan menu dianimasikan seperti bar bawah (`useMenuBergerak`), dan gaya pilnya dipakai bersama (`KACA`, `PIL_AKTIF`, `PIL_DIAM`).

Data diambil React dari endpoint JSON berikut (semua butuh masuk; tanpa sesi dijawab 401 dan aplikasi pindah ke `/masuk?lanjut=<alamat tujuan>`):

| Endpoint | Isi |
| --- | --- |
| `GET /data/awal` | Pengguna, kisi-kisi (termasuk alokasi waktu dan ambang batas), kerangka materi semua subtes (bab → subbab tanpa isi), daftar latihan berwaktu per subtes (tanpa soal), jadwal, serta riwayat Mini Tryout dan tanda sudah dibaca akun yang tampil. Dimuat sekali saat aplikasi dibuka |
| `GET /data/referensi/<subtes>` | Semua tautan referensi satu subtes tanpa duplikat (judul, URL, jenis `video`/`teks`, daftar subbab yang memakainya), untuk halaman Referensi |
| `GET /data/subbab/<subtes>/<bab>/<subbab>` | Isi lengkap satu subbab (konten, soal, referensi). Diambil lebih dulu saat tautannya disentuh atau difokuskan, juga subbab sebelum/sesudahnya |
| `GET /data/latihan/<subtes>/<nomor>` | Satu latihan berwaktu lengkap (soal, kunci, pembahasan). Nomor harus berbentuk baku (`1`, bukan `01`) |
| `GET /data/cari` | Indeks pencarian: teks rangkuman semua subbab berisi, dipotong per judul bagian (tanpa soal). Diambil saat dialog cari pertama kali dibuka |
| `GET /data/info-login` | Riwayat masuk (tanpa alamat IP dan id sesi): semua akun dan catatan mode pantau bagi pemantau (`semua: true`), selain itu hanya akun sendiri tanpa kolom `dipantau` |

Hasilnya disimpan di memori selama tab terbuka, jadi membuka lagi subbab yang sudah dibaca tidak menunggu jaringan (juga saat offline). Muat ulang halaman untuk mengambil materi terbaru.

## Dokumen PDF di beranda

PDF yang ditampilkan apa adanya (bukan diketik ulang jadi materi) disimpan di `materi/dokumen/` dan didaftarkan di `shared/dokumen.js` (nama file, judul, label tombol, gambar sampul, jumlah halaman). Beranda menampilkannya sebagai tombol pil emas kecil di bawah hitung mundur, yang membuka PDF di [penampil PDF](#penampil-pdf) seperti PDF referensi (diminta pengguna 2026-12-17). Ikon tombolnya miniatur halaman pertama PDF (`public/assets/img/sampul-strategi-skd.webp`, dirender dengan `pdftoppm`) yang berdiri tegak di dalam lengkung pil. Di sebelah judul ada lencana **PDF** merah seperti logo PDF. Latar tombolnya gradasi emas polos (kelas `.tombol-strategi` di `src/css/app.css`). Server menyajikannya di `/dokumen/<file>` (hanya file yang terdaftar, tetap butuh masuk) dengan `Content-Disposition: inline`, jadi alamatnya juga bisa dibuka langsung di browser. Filenya di server ini, bukan di Google Drive. Saat ini isinya satu file: **Strategi SKD CPNS 2026** (format ujian, target skor, dan urutan pengerjaan TWK/TIU/TKP sesuai kemampuan; menggantikan "Strategi 60 Hari Menuju SKD" yang berisi jadwal, 2026-12-20).

PDF strategi itu dibuat dari sumber HTML `materi/dokumen/strategi-skd.html` (font dan warna situs, ukuran A4). Setelah mengubah sumbernya, cetak ulang PDF dan sampulnya dengan Chrome headless:

```bash
node scripts/cetak-dokumen.mjs materi/dokumen/strategi-skd.html materi/dokumen/strategi-skd-cpns-2026.pdf \
  --sampul public/assets/img/sampul-strategi-skd.webp
```

Skrip itu menulis kaki halaman (judul dan "Halaman N dari M"), mencetak jumlah halaman, dan membuat sampul 120×170 dari halaman pertama. Sesuaikan `halaman` di `shared/dokumen.js` bila jumlahnya berubah.

## Struktur

Kode situs dan isi materi dipisah: semua materi ada di folder `materi/`.

```
client/                  Aplikasi React (SPA), dibuild Vite ke public/assets/spa/app.js
├── main.jsx             Daftar rute (React Router) & titik mulai
├── data.js              Loader: mengambil /data/... dan menyimpannya di memori
├── halaman/             Halaman: Akar (kerangka + galat), Beranda, Subtes (ringkasan), Subbab, InfoLogin,
│                        Mini Tryout (MiniTryout, DaftarLatihan, LatihanBerwaktu, PembahasanLatihan)
├── komponen/            Header/footer/pita, pemutar video, penampil PDF, daftar materi, modal kisi-kisi & jadwal, dialog cari, blok materi,
│                        latihan soal, bagian bersama latihan berwaktu (Ujian), panel Isi halaman,
│                        garis kemajuan baca, penanda sudah dibaca, pengelola posisi gulir
└── lib/                 Format teks & judul, jadwal, tautan referensi, sesi, PWA, penyimpanan browser
                         (termasuk salinan & antrean kirim riwayat Mini Tryout), pencarian, tanda sudah
                         dibaca, ukuran teks & tema pilihan pengguna, pemutar video (pemutar, mesinVideo),
                         penampil PDF (pdf, mesinPdf), isi file Google Drive (drive), penggambar rumus
                         KaTeX (matematika)
shared/                  Dipakai server dan React: ikon SVG, struktur kisi-kisi & statistik materi, pola URL,
                         id judul bagian materi, penilaian, ambang batas & pilihan durasi latihan berwaktu,
                         pola rumus $…$ dan teks datarnya (matematika)
server/
├── app.js               Aplikasi Express: keamanan, masuk/keluar, gerbang, rute halaman & data
├── drive.js             Video & PDF Google Drive lewat server (cadangan jalur langsung)
├── api.js               Endpoint /data/... dan kerangka HTML SPA
├── cari.js              Indeks pencarian materi (/data/cari)
├── helpers.js           Fungsi template Eta yang tersisa (escape, ikon)
├── data.js              Membaca & meng-cache file JSON materi
├── auth.js              Kata sandi (scrypt), cookie sesi, penguncian, mode pantau
├── sesi.js              Sesi aktif per akun (satu perangkat) & riwayat masuk (tabel pengguna, sesi_masuk)
├── riwayat.js           Riwayat Mini Tryout per akun (tabel riwayat_latihan)
├── dibaca.js            Tanda sudah dibaca per akun (tabel dibaca)
├── db.js                Sambungan database Postgres (DATABASE_URL)
├── skema.sql, skema.js  Skema tabel & penjalannya (npm run db:siapkan)
├── perangkat.js         Nama perangkat (User-Agent + Client Hints) & kota perkiraan untuk riwayat masuk
├── views.js, config.js  Pengaturan Eta & konstanta situs
└── index.js             Menjalankan server
views/                   Template Eta: layout, spa (kerangka SPA), masuk, offline, galat, sw.js
src/css/app.css          Sumber Tailwind v4 (tema, warna, font, gaya kustom)
public/                  File statis: assets/ (css hasil build, js, fonts, img), favicon, manifest, robots.txt
api/index.js             Pintu masuk fungsi Vercel (meng-export app Express)
Dockerfile, compose.prod.yml  Menjalankan situs di server sendiri (aplikasi + Postgres)
deploy/                  Untuk server: nginx.conf, cron, cadangkan-db.sh, pindah-dari-neon.sh
scripts/                 atur-sandi.js (mengelola pengguna), siapkan-db.js (membuat tabel), gambar-figural.js (ilustrasi SVG figural TIU), jiplak-figural.py + .json (gambar soal figural TIU dari bingkai video atau PDF), jawaban-figural.js + .json (gambar jawaban untuk pembahasan soal figural)
materi/
├── kisi-kisi.json       Daftar subtes & topik kisi-kisi
├── jadwal.json          Jadwal seleksi CPNS (modal + hitung mundur SKD di beranda)
├── info-video.json      Durasi, kanal, dan tanggal terbit video referensi
├── twk.json, tiu.json, tkp.json   Materi per subtes: bab → subbab → konten + soal
├── latihan/             Latihan berwaktu: satu file per latihan, <subtes>-<nomor>.json
├── gambar/              Gambar yang dipakai di materi (figural/: ilustrasi SVG dari scripts/gambar-figural.js, soal-*.svg jiplakan video/PDF dari scripts/jiplak-figural.py, jawab-*.svg gambar jawaban dari scripts/jawaban-figural.js; kecukupan-data/ dan perbandingan/: bagan SVG yang ditulis langsung)
├── video/               File video referensi (opsional, klip pendek; lihat Pemutar video)
└── sumber/              File sumber asli (PDF), tidak ikut di-deploy
```

File JSON dibaca ulang otomatis saat berubah (mode dev), jadi materi baru langsung terlihat setelah halaman dimuat ulang (refresh). Bila JSON rusak, halaman subtes menampilkan pesan galat berisi nama file dan letak kesalahannya.

## Menambah materi

Materi disusun mengikuti kisi-kisi. Setiap bab di `materi/<subtes>.json` wajib punya `topik` berisi `id` poin kisi-kisi di `materi/kisi-kisi.json`. Nomor bab dihitung otomatis menjadi `<nomor poin>.<urutan bab di poin itu>`, misalnya Pancasila (`"topik": "4-konsensus"`) menjadi **4.1**. Jangan menulis nomor bab sendiri. Bab baru di poin yang sama cukup ditulis `"topik": "4-konsensus"` dan diletakkan sesuai urutan; nomornya mengikuti urutan di berkas (saat ini UUD 1945 = 4.2, Lembaga Negara = 4.3, NKRI = 4.4, Bhinneka Tunggal Ika = 4.5). Bab yang `topik`-nya tidak cocok tampil di "Materi lainnya".

Dua kolom opsional di topik `materi/kisi-kisi.json`: `label` untuk nama tampilan bila `nama` kurang pas di samping ubin nomor (mis. `"4 konsensus kebangsaan"` tampil **Empat Konsensus Kebangsaan**; tanpa `label`, tiap kata nama diberi huruf kapital), dan `kelompok` untuk mengelompokkan poin berurutan (TIU: Verbal, Numerik, Figural). Poin berkelompok tampil di bawah judul kelompok beserta jumlah perkiraan soalnya, di ringkasan dan di modal kisi-kisi (`namaPoin` dan `kelompokkanPoin` di `shared/materi.js`).

**Materi khusus**: bab yang tidak termasuk poin kisi-kisi mana pun, misalnya strategi dan teknik menjawab, ditulis dengan `"topik": "khusus"`. Bab seperti ini tampil di bagian tersendiri **Materi khusus** di bawah poin kisi-kisi (kartu berubin bintang, juga di Daftar Materi) dan menempati urutan paling akhir untuk tombol Sebelumnya/Berikutnya. Contohnya bab Strategi Taklukkan TWK di `materi/twk.json`.

Pengecualian: jika satu poin hanya berisi **satu bab yang judulnya sama dengan nama poin** (mis. bab "Nasionalisme" di poin Nasionalisme), bab itu tidak diberi nomor dan subbabnya langsung tampil di bawah poin, tanpa baris "1.1 Nasionalisme" yang hanya mengulang nama poin. Begitu poin itu mendapat bab kedua, semua babnya kembali bernomor (`1.1`, `1.2`). Aturannya ada di `strukturKisi()` di `shared/materi.js`.

```json
{ "id": "pancasila", "judul": "Pancasila", "deskripsi": "…", "topik": "4-konsensus", "subbab": [ … ] }
```

Ringkasan subtes, daftar materi, dan modal kisi-kisi dikelompokkan per poin kisi-kisi. Poin yang belum punya bab tampil "Segera hadir". Ringkasan subtes dibuka dengan tombol **Mulai belajar** (subbab pertama yang berisi) atau **Lanjutkan** (subbab terakhir yang dibuka di perangkat itu, disimpan per subtes di localStorage `cpns2026.terakhir`; terpisah dari tanda sudah dibaca, lihat di bawah), lalu kartu poin kisi-kisi (perkiraan soal, bentuk soal, jumlah bab/subbab/latihan); rincian materinya (bab dan subbab) muncul setelah poin diketuk, dan ada tombol **Buka semua**. Di poin yang berisi beberapa bab (mis. Empat Konsensus Kebangsaan), judul bab tampil sebagai kepala kelompok (latar biru muda, ubin buku, huruf tebal, jumlah subbab) dan subbabnya menjorok dengan garis cabang dari ubin bab; modal kisi-kisi dan daftar materi memakai pola yang sama. Di daftar materi, subbab berhuruf lebih kecil dari judul bab (13px, sidebar desktop 12px), dan mulai 1280px sidebar dilebarkan (296px) supaya judul subbab panjang muat. Poin yang terbuka diingat per entri riwayat, jadi Kembali dari subbab memulihkannya, sedangkan membuka subtes lewat tautan biasa selalu mulai tertutup. Modal kisi-kisi bekerja dengan cara yang sama. Tautan `/subtes/twk#poin-4-konsensus` atau `/subtes/twk#bab-pancasila` membuka poinnya lalu menggulir dan menyorot bagian itu.

Tambahkan subbab di `materi/<subtes>.json`. Gambar taruh di `materi/gambar/` (path `src`: `materi/gambar/...`; gambar ini juga hanya bisa dibuka setelah masuk). Jika `konten` dan `soal` kosong, subbab otomatis diberi label "Segera hadir".

```json
{
  "id": "sila-1", "judul": "Sila ke-1", "subjudul": "Ketuhanan Yang Maha Esa",
  "referensi": [{ "judul": "Video pembahasan Sila ke-1", "url": "https://www.youtube.com/watch?v=…" }],
  "konten": [
    { "type": "heading", "level": 2, "text": "Makna Sila Pertama" },
    { "type": "paragraph", "text": "Teks biasa, **tebal**, dan *miring*." },
    { "type": "list", "ordered": true, "items": [{ "label": "Poin", "text": "Penjelasan" }] },
    { "type": "table", "columns": ["No", "Butir"], "rows": [["1", "…"]] },
    { "type": "callout", "variant": "penting", "title": "Catatan", "content": [] }
  ],
  "soal": [
    {
      "id": "twk-sila1-01",
      "pertanyaan": "Teks soal…",
      "opsi": { "A": "…", "B": "…", "C": "…", "D": "…", "E": "…" },
      "jawaban": "B",
      "pembahasan": [{ "type": "paragraph", "text": "Penjelasan…" }]
    }
  ]
}
```

Tipe blok lain: `quote`, `rumus` (rumus utama dalam LaTeX tanpa `$`, tampil sendiri di tengah dan lebih besar), `langkah` (langkah hitung pembahasan, lihat di bawah), `image` (`src`, `alt`, `caption`, `width`, `height`), `media` (gambar + `content` di sampingnya).

**Notasi matematika ditulis LaTeX di antara tanda dolar** (diminta pengguna 2026-12-20, menggantikan pecahan `{{atas|bawah}}`), di teks blok mana pun yang tampil berformat: paragraf, butir daftar dan labelnya, sel tabel, keterangan gambar, opsi, pertanyaan, pembahasan. Contoh: `"jadi $x = \\frac{30 \\times 25}{25} = 30$ hari"` (garis miring terbalik ditulis ganda di JSON). Yang termasuk rumus: persamaan dan hitungan (`$6 \\times 8 = 48$`), pecahan (`$\\frac{3}{4}$`, campuran `$2\\frac{1}{4}$`), indeks dan pangkat (`$U_{15}$`, `$r^3$`), rasio (`$3 : 2$`), variabel yang berdiri sendiri di bab hitungan (`$x$`, `$n$`), dan notasi logika di silogisme (`$p \\rightarrow q$`, `${\\sim}q$`, `$p \\lor q$`). Angka biasa di kalimat ("25% dari 24 adalah …", "30 hari") tetap teks. Jangan pakai karakter pengganti Unicode (`×`, `÷`, `₁`, `³`, `½`) di dalam rumus; tulis `\\times`, `\\div`, `_1`, `^3`, `\\tfrac{1}{2}`. Desimal Indonesia ditulis `0{,}75`: tanpa kurung kurawal, KaTeX memberi jarak sesudah koma. Teks tebal di dalam rumus: `\\boldsymbol{…}`; kata di dalam rumus: `\\text{ dari }`. Satuan di akhir hitungan ditulis di luar rumus (`$= 2.000$ kg`). Pecahan di kutipan pasal (mis. "2/3 dari jumlah anggota") tetap ditulis seperti di naskah aslinya, dan tanda ° di soal figural tetap teks.

Tampilannya (`client/lib/teks.js`, `client/lib/matematika.js`, gaya di bagian "Notasi matematika" `src/css/app.css`):

- **Rumus di kalimat** (`.mat`): huruf rumus KaTeX, warna biru korpri tua, latar biru tipis, sedikit lebih besar dari teks (token `--mat-ukuran`). Pecahan setinggi dua baris (`\\displaystyle`), jadi angkanya tidak mengecil. Kotaknya `inline-block` agar latarnya menutupi seluruh tinggi pecahan; rumus yang lebih panjang dari baris tetap patah di `=` dan operator di dalam kotaknya, jadi tidak pernah melebar keluar layar HP. Tanda baca sesudah rumus tidak bisa terpisah ke baris berikutnya.
- **Blok `rumus`** (`.rumus`): rumus utama sendiri di tengah, lebih besar (`--mat-ukuran-tampil`, lebih kecil di bawah 640px), di kotak biru muda. Rumus yang terlalu lebar digulir mendatar di dalam kotaknya (hanya terjadi di HP 320px dengan teks diperbesar).
- **Blok `langkah`** untuk pembahasan bertahap: `{ "type": "langkah", "items": [{ "label": "Ubah", "text": "$\\frac{25}{100} \\times 24$" }, …] }`. Tampil sebagai nomor bulat yang bersambung garis, label tahap, lalu hitungannya. Pakai untuk tahapan hitung yang berurutan; perbandingan sejajar (label "A"/"B", "Opsi C"), pengecekan pernyataan "(1) saja"/"(2) saja", dan catatan "Jebakan" tetap `list` biasa.

KaTeX (±260 kB) dipisah dari `app.js` dan baru diunduh saat isi halaman memuat `$` (`denganRumus` di `client/data.js`), sambil data subbab atau latihan diambil, jadi rumusnya langsung tergambar. Rumus tidak ditulis sebagai HTML KaTeX: `fmt()` membuat penanda `<span class="mat" data-tex="…">` berisi teks datar, lalu satu MutationObserver (`pantauRumus`, dipasang di `client/main.jsx`) menggambarnya dengan `katex.render()` sebelum browser menggambar halaman. Alasannya CSP situs (`style-src 'self'`) menolak atribut `style` di HTML KaTeX, sedangkan gaya yang dipasang lewat DOM tidak dibatasi. Bila KaTeX gagal diunduh (offline), teks datarnya tetap terbaca. Pembaca layar mendapat MathML dari KaTeX. CSS KaTeX ikut dibundel ke `app.css` (`@import "katex/dist/katex.min.css"`), dan fontnya disajikan server dari `node_modules/katex/dist/fonts` di `/assets/css/fonts/` (`server/app.js`). Di salinan Markdown rumus tetap LaTeX (`$…$`, blok rumus `$$…$$`, dibaca baik oleh model AI); di indeks pencarian ditulis datar, `(8 × 4)/2` (`texDatar` di `shared/matematika.js`). Untuk soal TKP, ganti `jawaban` dengan `"skor": { "A": 5, "B": 4, … }`. Tiap soal TKP juga diberi `"topik"` berisi `id` aspeknya di kisi-kisi (mis. `"jejaring-kerja"`), biasanya sama dengan `topik` babnya: di samping nomor soal tampil lencana aspek "Jejaring Kerja" seperti label di soal asli (diminta pengguna 2026-12-19; `aspekSoal` di `shared/latihan.js`, juga di Mini Tryout TKP dan salinan Markdown). Soal TWK dan TIU tidak diberi lencana ini. Soal boleh diberi penanda asal `"sumber": { "jenis": "asli", "tahun": 2025 }` (lencana emas "Soal asli SKD 2025") atau `{ "jenis": "model", "tahun": 2024 }` (lencana abu-abu "Model soal TIU SKD 2024"; `tahun` boleh dihilangkan, `subtes` untuk model soal selain TIU). Teksnya dari `teksSumber` di `shared/latihan.js` dan ikut di salinan Markdown. Pakai hanya bila pengajar atau sumbernya memberi label itu.

**Gambar materi pakai WebP** di `materi/gambar/<bab>/`. Isi `width` dan `height` dengan ukuran asli gambar (piksel), supaya ruangnya sudah disiapkan sebelum gambar termuat dan teks di bawahnya tidak melompat. Konversi dari PNG/JPG, misalnya: `python3 -c "from PIL import Image; Image.open('a.png').convert('RGB').save('a.webp', quality=90, method=6)"`.

**Pengecualian: gambar figural TIU berupa SVG** di `materi/gambar/figural/`, supaya garisnya tetap tajam saat diperbesar di HP. Ada tiga jenis:

- **Ilustrasi materi** digambar oleh `node scripts/gambar-figural.js` dari data di skrip itu. Ubah datanya lalu jalankan lagi; skrip mencetak `lebar×tinggi` tiap file untuk `width`/`height` di `materi/tiu.json`.
  - Tiap poin materi figural punya gambar contoh: poinnya ditulis sebagai paragraf berlabel tebal (`**Nama.** penjelasan`), lalu blok `image`. Pasangan sebelum → sesudah dibuat dengan `alur()`, deret kotak dengan `deret()`, dan arah membaca analogi dengan `analogiArah()`. Contoh bertanda tanya harus ikut menampilkan jawabannya dalam kotak berbingkai hijau (opsi `jawab`).
  - Tulis keterangan panjang di paragraf atau `caption`, bukan di dalam gambar: kanvas 576 px mengecil menjadi sekitar separuhnya di HP.
- **Gambar soal latihan** adalah jiplakan sumbernya, dibuat oleh `scripts/jiplak-figural.py` dari daftar di `scripts/jiplak-figural.json`. Skrip itu membuang coretan berwarna pengajar lalu menjiplak gambarnya dengan potrace. Cara menjalankan dan paket Python yang dibutuhkan ada di kepala skrip.
  - `soal-serial-NN.svg` dan `soal-analogi-NN.svg` (video `figural-1`) serta `soal-matriks-NN.svg` (video `figural-2`) berasal dari bingkai video kelas, menurut detik dan potongan di JSON. NN = nomor soal di video. Tiap video satu kelompok di bagian `video`, dan kuncinya disebut saat menjalankan: `python scripts/jiplak-figural.py figural-2 VIDEO [nama ...]`.
  - `soal-tugas-NN.svg` (NN = nomor soal di lembar tugas) berasal dari gambar di PDF tugas kelas (`materi/sumber/figural-tugas.pdf`). PDF ini hanya disimpan lokal dan bersandi; skrip menanyakan sandinya saat dijalankan dengan `--pdf`.
  - `soal-matriks-tugas-NN.svg` dengan cara yang sama berasal dari `materi/sumber/figural-2-tugas.pdf`.
  - Soal penalaran matriks memakai `"matriks": y`: kisi 3×3 di atas baris `y` diperbesar dan ditaruh di tengah, supaya kotaknya terbaca di HP. Isian abu-abu dijiplak dengan `"abu"`.
  - Untuk soal baru, tambahkan entrinya ke JSON lalu periksa hasilnya. `width`/`height` ada di atribut `<svg>` file hasilnya.
- **Gambar jawaban** (`jawab-serial-NN.svg`, `jawab-analogi-NN.svg`, `jawab-tugas-NN.svg`, `jawab-matriks-*.svg`) dibuat oleh `node scripts/jawaban-figural.js` untuk pembahasan. Isi kotaknya dipotong dari gambar soal menurut letak kotak di `scripts/jawaban-figural.json`, jadi jalankan ulang setelah gambar soal dijiplak ulang.
  - Pembahasan soal figural selalu diawali gambar ini, lalu satu paragraf singkat (1–3 kalimat) dan satu baris sumber. Opsi pengecoh cukup disebut bila mudah tertukar dengan kuncinya.

Gambar soal memuat deret soal dan opsi A–E sekaligus, seperti di CAT, sehingga teks opsinya cukup "Gambar A" sampai "Gambar E". Isi `alt` dengan uraian lengkap gambar (isi tiap kotak dan tiap opsi), karena alt itulah yang ikut tersalin lewat **Salin materi**. Gambar materi selalu dibentangkan selebar kolom teks, jadi gambar yang isinya sempit tetap digambar di kanvas 576 px dengan isi di tengah supaya tidak membesar berlebihan di layar lebar.

Pengecualian format: `og-image.png`, `apple-touch-icon.png`, ikon `site.webmanifest`, dan `favicon.ico` tetap PNG/ICO karena WhatsApp, iPhone, dan Android memerlukannya.

`referensi` (opsional) tampil sebagai bagian **Referensi Materi** di akhir materi. Sumbernya dikenali otomatis dari URL (`client/lib/tautan.js`). Video diputar langsung di web (lihat [Pemutar video](#pemutar-video)), begitu juga PDF di Google Drive (lihat [Penampil PDF](#penampil-pdf)); tautan lain dibuka di tab baru. Tombol cepat di bawah judul subbab dibuat untuk tautan video dan Drive pertama tiap jenis. **Subbab dengan beberapa video** (diminta pengguna 2026-12-20): tiap video punya tombolnya sendiri, urut seperti di Referensi Materi, berlabel nama pendek. Nama itu diambil dari `"singkat"` di referensinya (mis. `"singkat": "Kelas Part 1"`), atau bila kosong dari judulnya tanpa awalan "Video" dan nama kanal dalam kurung ("Video pembahasan Sila ke-1" → "Pembahasan Sila ke-1"). Isi `singkat` bila judulnya panjang; judul lengkap tetap jadi tooltip tombol dan judul kartu. Di Referensi Materi, video-videonya tampil sebagai daftar ringkas (lihat Kartu referensi).

| Sumber | Ditulis di JSON | Tampil sebagai |
| --- | --- | --- |
| YouTube | `"url": "https://www.youtube.com/watch?v=…"` (juga `youtu.be`, `/live/`, `/shorts/`; `&t=90` = mulai dari detik itu) | Video, tombol **Putar video YouTube** |
| Video Google Drive | `"url": "https://drive.google.com/file/d/…/view"` dan `"video": true` (dari URL Drive, video dan PDF tidak bisa dibedakan). Berbagi: siapa saja yang punya tautan | Video, tombol **Putar video** |
| File video di proyek | `"url": "/materi/video/nama-file.mp4"`, filenya di `materi/video/` | Video, tombol **Putar video** |
| PDF di Google Drive | `"url": "https://drive.google.com/…"`, judulnya memuat "PDF". Berbagi: siapa saja yang punya tautan | Tombol **Buka PDF materi** |
| Folder atau dokumen Drive lain | `"url": "https://drive.google.com/…"` | Tautan **Buka di Google Drive** |
| Lainnya | `"url": "https://…"` | Tautan biasa |

**Halaman Referensi** (`/subtes/<id>/referensi`, `client/halaman/Referensi.jsx`) mengumpulkan semua referensi satu subtes. Halaman ini dibuka lewat kartu **Semua referensi** di ringkasan subtes atau menu **Referensi** di daftar materi; keduanya hanya tampil bila subtes punya referensi. Tautan yang dipakai beberapa subbab cukup tampil sekali (`kumpulkanReferensi` di `shared/materi.js`). Isinya dipisah dua tab: **Video** (YouTube dan Drive bertanda `"video": true`) dan **PDF & Teks** (file Drive, dokumen, dan tautan bacaan lain). Urutannya mengikuti kisi-kisi, dan chip di atas daftar menyaringnya per bab. Tombol ⋮ tiap kartu membuka rincian: subbab yang memakai tautan itu, tautan ke YouTube bila sumbernya YouTube, dan tombol unduh untuk video Drive dan file proyek. Tab dan chip yang dipilih disimpan di riwayat, jadi Kembali dari subbab membuka keadaan yang sama. Jumlah referensi per jenis ikut di kerangka materi (`/data/awal`), sedangkan daftarnya diambil saat halaman dibuka.

**Kartu referensi** (`client/komponen/KartuReferensi.jsx`) dipakai di halaman ini dan di bagian **Referensi Materi** subbab (gayanya diminta pengguna 2026-12-11):

- **Video** seperti beranda YouTube: gambar mini 16:9 selebar kolom, durasi di sudut kanan bawah, garis merah untuk bagian yang sudah ditonton, lalu ikon video, judul, dan keterangan (kanal, bab, umur video). Asalnya dari Google Drive tidak disebut (diminta pengguna 2026-12-11). Di subbab, video Drive dan file proyek punya tombol unduh di kanan judul (diminta pengguna 2026-12-18); di halaman Referensi unduhannya ada di menu ⋮, supaya judul tidak makin terpotong di HP. Lihat [Unduh video](#pemutar-video); YouTube tidak bisa diunduh. Subbab yang punya lebih dari satu video memakai susunan **ringkas** (diminta pengguna 2026-12-20): satu baris per video, gambar mini kecil (38% lebar, maks. 12rem) di kiri, judul (maks. 3 baris) dan keterangan di kanan, satu kolom di semua layar, supaya semua video terlihat tanpa memakan banyak ruang. Halaman Referensi tetap memakai kartu besar.
- **PDF dan tautan lain** seperti kisi file Google Drive: ikon jenis berkas dan nama di atas, pratinjau halaman pertama di bawahnya (hanya file Drive; yang lain ikon besar), dua kolom di HP. PDF di Drive dibuka di [penampil PDF](#penampil-pdf), dan halaman terakhirnya tampil di sudut pratinjau ("12 / 61"). Tombol di kanan bawah kartu mengunduh PDF-nya ke perangkat (diminta pengguna 2026-12-17), dengan kemajuannya di sebelah tombol; PDF di situs lain tidak punya tombol ini karena isinya tidak bisa diambil dari sini. Di subbab yang videonya tampil **ringkas**, berkas ikut satu baris di daftar yang sama, di bawah video (diminta pengguna 2026-12-20): pratinjau kecil di kiri seukuran gambar mini video, nama, ikon jenis dan keterangan, lalu tombol unduh di kanan, jadi kartunya tidak lebih besar dari video.

Durasi, kanal, dan tanggal terbit video ditulis di `materi/info-video.json`, per ID video YouTube atau ID file Drive (`durasi` dalam detik). **Video baru: tambahkan entrinya di situ.** Tanpa entri, kartunya tetap tampil; durasinya baru muncul setelah video pernah diputar di perangkat itu.

### Pemutar video

Semua video referensi diputar di dalam web (diminta pengguna 2026-12-11) oleh satu pemutar, `client/komponen/Pemutar.jsx`, yang dipasang sekali di `Akar`. Pemutarnya dibuka besar, lalu bisa dikecilkan ke kanan bawah; videonya tetap jalan saat membaca materi atau pindah halaman. Tombol Kembali, Esc, dan klik latar mengecilkan; tombol X menutup. Mulai Mini Tryout menutupnya juga.

- **Kendali**: putar/jeda, mundur/maju 10 detik, garis waktu, kecepatan 0,75–2×, suara, subtitle (YouTube), layar penuh. Papan ketik (saat fokus di pemutar): spasi atau K, ←/→, M, C, F. Bilah tombolnya melayang di tepi bawah video, jadi ukuran video tidak berubah saat bilahnya muncul atau hilang (diminta pengguna 2026-12-11; di HP tegak letaknya di bawah video dan tempatnya selalu disediakan). Di HP mendatar baris judulnya juga melayang, jadi video memakai seluruh layar. Bilahnya hilang setelah 3 detik diam selama video diputar, baik di jendela maupun layar penuh, atau begitu kursor keluar dari video, lalu muncul lagi saat kursor digerakkan, layar diketuk, atau Tab ditekan. Pintasan papan ketik (mis. ←/→ dan spasi) dan ketuk dua kali tidak memunculkannya, juga saat video dijeda. Video yang sedang memuat ditandai lingkaran berputar di tengahnya.
- **Klik dan ketukan di video** (`saatKlik` di `Pemutar.jsx`): klik tetikus memutar/menjeda. Di layar sentuh, ketuk dua kali di sepertiga kiri/kanan mundur/maju 10 detik (ketukan berikutnya di sisi itu melompat lagi) dan di sepertiga tengah memutar/menjeda (diminta pengguna 2026-12-11). Berlaku untuk file di proyek dan Drive. Ketukan di YouTube (iframe) tidak sampai ke halaman ini, jadi mengikuti pemutarnya.
- **Posisi terakhir** tiap video diingat per perangkat (localStorage `cpns2026.video`, maks. 50 video) dan dilanjutkan saat dibuka lagi; kartu referensi menampilkannya ("Sampai 12:30"). Tidak ditulis saat mode pantau.
- **YouTube** memakai IFrame Player API (`youtube-nocookie.com`). Video yang pemiliknya melarang disematkan menampilkan pesan dan tautan ke YouTube. YouTube menampilkan subtitle otomatis sendiri, jadi disembunyikan sejak awal (diminta pengguna 2026-12-11); tombol subtitle hanya ada di video yang punya subtitle, dan pilihannya diingat per perangkat (`cpns2026.subtitle`).
- **Google Drive**: isi videonya diambil lewat dua jalur (`client/lib/drive.js`), selalu dengan pemutar kita; pemutar Drive (iframe) tidak dipakai lagi (diminta pengguna 2026-12-11).
  - *Lewat server* (`/materi/drive/<id>`, `server/drive.js`), dicoba lebih dulu. Server mengambilnya dari Drive API (bila `DRIVE_API_KEY` terisi), atau dari tautan unduhnya. Hanya file yang ditautkan di materi yang dilayani, 16 MB per permintaan.
  - *Langsung* dari Drive API dengan `DRIVE_API_KEY`, bila server ditolak Google. Pergantiannya otomatis, juga di tengah video. Tidak didahulukan karena Google sering memblokir jaringan rumah atau HP untuk sementara (403 "your computer or network may be sending automated queries"), walau key-nya benar.
  - Di situs lama (Vercel) jalur server dijatah 8 GB per bulan (`BATAS_BULAN`, tabel `lalu_lintas`).
  - Sebelum diunggah, pindahkan indeks video ke depan file: `ffmpeg -i masuk.mp4 -c copy -movflags +faststart keluar.mp4`. Tanpa itu pemutar harus mengambil bagian akhir file dulu (beberapa MB) sebelum mulai, yang lama di koneksi HP. File yang sudah ada di Drive diganti lewat **Kelola versi**, supaya tautannya tetap.
- **Unduh video** (diminta pengguna 2026-12-18, `client/lib/unduhVideo.js`): tombol di kanan judul kartu video (subbab), di menu ⋮ halaman Referensi, dan di baris judul pemutar besar, untuk video Drive dan file proyek. Videonya ratusan MB, jadi tidak ditampung di memori seperti PDF; browser sendiri yang mengunduh, dengan kemajuan di daftar unduhannya.
  - Video Drive lewat `/materi/drive/<id>/unduh` (`unduhFile` di `server/drive.js`): server mengalirkan seluruh file dari Google sebagai lampiran bernama judul videonya, dan unduhan yang terputus bisa dilanjutkan browser (Range). Sebelum mulai, tombolnya memeriksa dengan HEAD apakah Google mau melayani server. Bila tidak, ketukan berikutnya membuka halaman unduh Google Drive di tab baru, lewat jaringan pengguna sendiri.
  - Di Vercel jalur ini menjawab 501 (jawaban fungsinya maksimal sekitar 4,5 MB), jadi tombolnya langsung menawarkan Google Drive.
  - File di proyek diunduh langsung dari alamatnya.
- **File di proyek** (`materi/video/`) dilayani `server/app.js` setelah masuk. Pakai MP4 H.264 + AAC, hanya untuk klip pendek: GitHub menolak file di atas 100 MB. Repo ini publik, jadi rekaman kelas berbayar taruh di Drive.

Mesin tiap sumber ada di `client/lib/mesinVideo.js`, keadaan pemutar dan posisi terakhir di `client/lib/pemutar.js`. Alamat luar yang diizinkan diatur di CSP `server/app.js`.

Membuat `DRIVE_API_KEY` (gratis, opsional):

1. Di https://console.cloud.google.com buat proyek, lalu **APIs & Services → Library → Google Drive API → Enable**.
2. **Credentials → Create credentials → API key**.
3. Buka key itu. **Application restrictions**: *Websites*, isi `https://ruangskd.ilmifaizan.cloud/*` (tambahkan `http://localhost:3000/*` untuk mencoba di lokal). **API restrictions**: *Google Drive API* saja.
4. Tulis `DRIVE_API_KEY=...` di `.env` (di server: `/var/www/ruangskd/.env`), lalu jalankan ulang.

### Penampil PDF

PDF referensi di Google Drive (diminta pengguna 2026-12-11) dan [dokumen di beranda](#dokumen-pdf-di-beranda) dibaca di dalam web lewat `client/komponen/PenampilPdf.jsx`, dialog yang dipasang sekali di `Akar`: selayar penuh di HP, jendela besar di layar lebar. Tombol Kembali, Esc, X, dan klik latar menutupnya.

- **Kendali**: gulir, pindah atau ketik nomor halaman, perbesaran 50%–400% (100% = pas layar; di bawahnya halaman mengecil di tengah, jadi beberapa halaman terlihat sekaligus). HP: cubit dan ketuk dua kali (dari 100% memperbesar, dari perbesaran lain kembali ke 100%). Papan ketik: ←/→, Home/End, +/−/0, Ctrl + roda tetikus.
- **Halaman terakhir** tiap PDF diingat per perangkat (localStorage `cpns2026.pdf`, maks. 50 PDF) dan dilanjutkan saat dibuka lagi. Tidak ditulis saat mode pantau.
- **Isi PDF** diunduh lewat dua jalur yang sama dengan video (`client/lib/drive.js`), lalu digambar [PDF.js](https://mozilla.github.io/pdf.js/) (`client/lib/mesinPdf.js`). Hanya halaman di sekitar layar yang digambar. Bila keduanya gagal, dipakai penampil Drive (iframe). Dokumen di beranda diambil langsung dari `/dokumen/<file>`.
- **Unduh**: tombol di sebelah X, dan di kartu referensi (`useUnduhPdf` di `client/lib/pdf.js`). Isinya lewat jalur yang sama, dan 3 PDF terakhir disimpan di memori, jadi PDF yang sedang dibuka langsung tersimpan tanpa diunduh ulang. Nama file mengikuti judul PDF.
- PDF.js dibuild ke file terpisah (`public/assets/spa/mesinPdf-*.js` dan `pdf.worker.min-*.js`, sekitar 1,8 MB) yang baru diunduh saat PDF pertama dibuka.

**Salin materi** (chip terakhir di bawah judul subbab, `client/komponen/SalinMateri.jsx`) menyalin isi subbab sebagai teks Markdown, untuk ditempel ke model AI saat ada yang kurang jelas (diminta pengguna 2026-12-09). Isinya sama dengan halaman: judul dan posisinya (mis. "TWK › Pancasila › Sila ke-1"), materi, Referensi Materi, lalu Latihan Soal beserta kunci (atau skor TKP) dan pembahasannya. Teks materi sudah memakai `**tebal**`/`*miring*`, jadi dipakai apa adanya; tabel menjadi tabel Markdown, callout menjadi kutipan berjudul, dan gambar ditulis sebagai `[Gambar: alt — caption]` karena gambarnya hanya bisa dibuka setelah masuk (`client/lib/markdown.js`). Tombol unduh di sebelahnya menyimpan isi yang sama sebagai file `<subtes>-<bab>-<subbab>.md`. Bila Clipboard API ditolak browser, salinan memakai cara lama (textarea tersembunyi). Label tombol berganti "Tersalin" selama 2,5 detik tanpa mengubah lebarnya, dan tombol ini tidak ikut dicetak.

Latihan soal subbab berbentuk kuis (`client/komponen/Latihan.jsx`, diminta pengguna 2026-12-19):

1. **Sebelum mulai** soal belum terlihat; yang tampil hanya tombol **Mulai kuis**, tanpa keterangan (diminta pengguna 2026-12-19). Stopwatch berjalan begitu tombol ditekan.
2. **Selama kuis** bilah stopwatch (waktu berjalan, jumlah dijawab, tombol **Selesai**) menempel di bawah header saat soal digulir. Soal tampil satu per satu dengan deret nomor soal dan tombol Sebelumnya/Berikutnya; opsi yang diketuk lagi batal dipilih. **Tandai soal** (bendera) membuat nomornya kuning berbendera, seperti Ragu-ragu di Mini Tryout. **Selesai** saat masih ada soal kosong membuka modal konfirmasi **Selesaikan kuis?** (diminta pengguna 2026-12-21): jumlah dijawab, ditandai, dan belum dijawab, nomor soal yang kosong (bernilai 0), lalu **Selesai & lihat pembahasan** atau **Kembali ke soal**. Lama pengerjaan dihitung sampai tombol di modal ditekan; hasilnya baru ditampilkan setelah modal tertutup (`onTertutup` di `Dialog`), supaya fokus bisa pindah ke rekap hasil. Setelah semua dijawab muncul kotak **Selesai & lihat pembahasan**, yang juga menyebut soal yang masih ditandai; dari sana (dan dari tombol **Selesai** di bilah) kuis langsung selesai tanpa modal. Selama kuis berjalan, muat ulang/tutup tab memunculkan dialog bawaan browser (`beforeunload`) dan pindah halaman di dalam aplikasi meminta konfirmasi (`useBlocker`).
3. **Hasil**: skor (poin; TKP memakai skor opsi), jumlah benar (TKP: jumlah opsi berskor tertinggi), lama pengerjaan, dan rata-rata waktu per soal beserta target SKD subtesnya (waktu ideal ÷ jumlah soal di kisi-kisi, mis. TWK ±40 detik). Tiap soal lalu menampilkan tanda benar/salah atau skor tiap opsi, dan pembahasannya. Soal yang tidak dijawab disebut di rekap ("3 soal tidak dijawab"), nomornya bergaris putus-putus (keterangan "Tidak dijawab"), dan kartunya menulis "Tidak dijawab. Kuncinya …" (TKP: "skor 0 dari 5"). Tombol **Kerjakan ulang** langsung memulai kuis baru, dan **Materi berikutnya: <judul>** menuju subbab berisi sesudahnya. Hasil tidak disimpan.

Tabel di dalam soal tetap berbentuk tabel di HP, sama seperti di Mini Tryout (`IsiSoal` di `client/komponen/Ujian.jsx`); hanya tabel materi yang berubah menjadi kartu per baris. Saat dicetak, semua soal dan pembahasannya tampil berurutan, juga sebelum kuis dimulai.

Daftar bagian halaman subbab (judul materi, Referensi Materi, Latihan Soal) tidak ada di sidebar. Daftar itu dibuka lewat tombol **Isi halaman** yang mengambang di kanan bawah (`client/komponen/IsiHalaman.jsx`). Panel ini tidak memakai titik poin. Bagian materi diberi nomor 01, 02, dan seterusnya dalam kotak kecil: yang sudah dilewati berwarna biru muda, yang sedang dibaca biru penuh dan disorot. Di bawah judul panel ada keterangan "Sampai bagian N dari M" dan garis kemajuan baca. Referensi Materi dan Latihan Soal dipisah di bawahnya dengan ikon buku dan tanda tanya, dan Latihan Soal diberi lencana jumlah soal.

**Garis kemajuan baca** (`client/komponen/KemajuanBaca.jsx`, diminta pengguna 2026-12-10): garis biru 3px di tepi atas layar halaman subbab yang memanjang saat halaman digulir, dan penuh begitu ujung artikel (kartu Sebelumnya/Berikutnya) terlihat di atas bar bawah HP. Lebarnya diubah lewat variabel CSS `--kemajuan` (kelas `.kemajuan-baca`), bukan state React, jadi menggulir tidak merender ulang halaman. Garis ini hanya penanda visual (`aria-hidden`); keterangan untuk pembaca layar ada di panel Isi halaman.

### Tanda sudah dibaca

Subbab ditandai **sudah dibaca** begitu pembaca sampai di akhir rangkumannya (dipilih pengguna 2026-12-10; sebelumnya pelacak progres sengaja tidak dibuat). Di akhir materi ada baris penanda (`client/komponen/PenandaBaca.jsx`): begitu terlihat, subbab ditandai otomatis dan barisnya menjadi hijau "Sudah dibaca" dengan tombol **Tandai belum dibaca**. Setelah dibatalkan, subbab tidak ditandai lagi selama halaman itu masih terbuka, dan tombolnya berganti **Tandai sudah dibaca**. Subbab tanpa rangkuman (hanya latihan) memakai baris yang sama di bawah latihannya.

- Tandanya tampil sebagai centang hijau di Daftar Materi dan daftar subbab di ringkasan subtes (`CentangDibaca` di `client/komponen/Label.jsx`). Baris bab menyebut "2/6 dibaca" (hijau bila semuanya), dan bila belum ada yang dibaca tetap "6 subbab".
- **Disimpan di akun** (tabel `dibaca`, `server/dibaca.js`; dipindah dari localStorage perangkat atas permintaan pengguna di hari yang sama), jadi ikut ke perangkat lain. Tanda akun yang tampil datang bersama `/data/awal` (`dibaca: { subtes: { "<bab>/<subbab>": waktu } }`, `null` bila database bermasalah) dan dipegang di memori oleh `client/lib/dibaca.js`.
- Perubahan masuk **antrean** di localStorage lebih dulu (`cpns2026.dibacaAntrean`, dipisah per akun), jadi langsung tampil, lalu dikirim lewat `POST /data/dibaca` (`{ ubah: [{ subtes, bab, sub, dibaca }] }`). Server menjawab semua tanda akun itu, dan antrean baru dikosongkan setelahnya. Tanda yang dibuat saat offline atau saat server bermasalah tetap tampil (juga setelah dimuat ulang) dan dikirim lagi saat aplikasi dibuka dan saat koneksi kembali (`useKirimTertunda` di `client/halaman/Akar.jsx`). Kiriman yang ditolak karena isinya tidak sah (400) dibuang dari antrean.
- Server hanya menerima subbab yang ada di materi; menandai ulang tidak mengubah waktunya, dan membatalkan menghapus barisnya. Tab lain yang terbuka ikut berubah lewat event `storage` antrean.
- Tanda dari versi pertama yang hanya disimpan di perangkat (`cpns2026.dibaca`, tayang beberapa jam pada 2026-12-10) dipindah sekali ke antrean saat akunnya membuka aplikasi, jadi ikut terkirim, lalu bagian akun itu dihapus dari kunci lama (`pindahkanTandaLama` di `client/lib/dibaca.js`).
- Mode pantau: centang akun yang dipantau tampil, tetapi baris penanda tidak tampil dan tanda tidak bisa diubah (server menolak dengan 403).

## Cari materi

Tombol kaca pembesar di header, atau tombol `/` dan Ctrl+K (⌘K) di papan ketik, membuka kotak pencarian (`client/komponen/CariDialog.jsx`, diminta pengguna 2026-12-10). Di HP tampil layar penuh, mulai 640px sebagai panel di bagian atas layar. Pintasan papan ketik tidak berlaku selama mode ujian Mini Tryout atau saat dialog lain terbuka.

- **Yang dicari**: rangkuman materi semua subbab berisi (judul subbab, judul bab, dan teks tiap bagian), tidak termasuk soal latihan. Indeksnya dibuat server (`server/cari.js`, `GET /data/cari`), dipotong per judul bagian dengan id yang sama dengan halaman subbab (`shared/judul.js`), lalu diambil sekali saat dialog pertama dibuka (atau saat tombolnya disentuh/difokuskan).
- **Cara mencocokkan** (`client/lib/cari.js`, di browser): tidak peka huruf besar/kecil dan diakritik, tiap kata dicocokkan dengan awal kata ("pemuda" cocok dengan "pemudanya"), dan semua kata harus ada tetapi boleh tersebar di judul subbab, judul bab, dan teks bagian. Subbab yang judulnya memuat semua kata tampil paling atas; sisanya diurutkan menurut kata di judul bagian, jumlah kemunculan, dan frasa utuh. Paling banyak 3 hasil per subbab dan 60 hasil seluruhnya. Kata di bawah 3 huruf (mis. "ke") tidak disorot dan tidak menambah nilai.
- **Hasil** menampilkan lencana subtes, nama bab, judul bagian, dan cuplikan dengan kata yang cocok disorot emas. Mengetuk hasil membuka subbabnya langsung di judul bagian itu. Panah atas/bawah berpindah antarhasil, Enter membuka hasil pertama, dan Esc menutup tanpa menghapus kata pencarian.
- **Pencarian terakhir**: 5 kata terakhir yang hasilnya dibuka, disimpan di localStorage perangkat (`cpns2026.cariTerakhir`) dan tampil saat kotak masih kosong, dengan tombol hapus.

## Mini Tryout (latihan berwaktu)

Di layar, latihan berwaktu bernama **Mini Tryout**. Daftarnya ada di dua tempat. Keduanya berisi satu keterangan singkat, panel sorotan **Fokus utama: manajemen waktu**, dan daftar latihan (nomor, judul, jumlah soal, pilihan durasi, skor terakhir); tidak ada penjelasan warna skor di sini:

- `/tryout` (`client/halaman/MiniTryout.jsx`): semua subtes dalam satu halaman, dibuka dari menu **Tryout** di bar bawah dan header. Keterangannya ada di pita judul.
- `/subtes/<id>/latihan` (`client/halaman/DaftarLatihan.jsx`): "Mini Tryout TWK/TIU/TKP", dibuka dari kartu bernama sama di ringkasan subtes atau menu **Mini Tryout** di daftar materi. Keterangannya satu kalimat di bawah judul, dan breadcrumb-nya "TWK › Mini Tryout" (juga di HP; lihat `Pita` di `client/komponen/Bingkai.jsx`).

Yang ditekankan Mini Tryout adalah manajemen waktu, dan itu disorot di tiga tempat dengan panel emas yang sama (`SorotanWaktu` di `client/komponen/Ujian.jsx`: ubin stopwatch, judul dengan frasa "manajemen waktu" bersorot stabilo `.stabilo`, dan ilustrasi `latar-tryout.svg` saat panel cukup lebar). Di kedua daftar isinya satu kalimat saja (di daftar per subtes menyebut jatah waktu subtes itu, mis. "soal TWK dalam 20 menit"); rincian alokasi waktu SKD hanya ada di halaman latihan supaya tidak tampil dua kali.

Kartu **Mini Tryout** di ringkasan subtes (`client/halaman/Subtes.jsx`) juga disorot: kartu emas berilustrasi stopwatch begitu subtes itu punya latihan. Selama belum ada latihannya, kartunya tetap netral berlabel "Segera hadir". Ilustrasinya disembunyikan saat kartu terlalu sempit untuk teksnya (HP 320px atau teks diperbesar).

Subtes yang belum punya latihan menampilkan "Segera hadir". Barisnya dipakai bersama (`DaftarLatihanSubtes` di `client/komponen/Ujian.jsx`). Alur satu latihan ada di `client/halaman/LatihanBerwaktu.jsx`:

1. **Persiapan.** Breadcrumb-nya "TWK › Mini Tryout › Latihan 1 TWK" (juga di HP), dan di atas serta di bawah ada tautan **Kembali ke daftar latihan**. Bila latihan ini pernah dikerjakan, **Riwayat pengerjaan** tampil di bawah judul (lihat **Riwayat pengerjaan**). Lalu panel emas **Manajemen waktu yang baik**: alokasi yang disarankan (TWK 20 menit, TIU 45 menit, TKP 30 menit, dan sisa 5 menit dari `waktu.cek` untuk mengecek soal, total 100 menit) beserta bilahnya; rincian ini hanya tampil di halaman ini, tidak di daftar. Pilih durasi, baca aturannya, lalu tekan **Mulai latihan**; modal konfirmasi menyebut jumlah soal dan durasi. Setelah **Mulai sekarang**, tombolnya menampilkan tanda memuat sebentar (`JEDA_TOMBOL`, 0,7 detik) dan waktu baru berjalan sesudahnya; selama itu modal tidak bisa ditutup lewat Batal, dan tombol Kembali membatalkan mulainya. Pilihan durasi adalah tiap menit dari `waktu.ideal` sampai `waktu.maks` subtes itu di `materi/kisi-kisi.json`: TWK 20–25, TIU 45–50, TKP 30–35 menit.
2. **Mode ujian.** Header dan menu situs disembunyikan. Di atas ada hitung mundur yang sejak sisa 5 menit menjadi merah dan berkedip sekali per detik, seperti CAT BKN (`.kedip-waktu` di `src/css/app.css`; merah diam tanpa kedip bila perangkat disetel mengurangi gerak). Sisa 5 menit dan sisa 1 menit diumumkan ke pembaca layar. **Tata letaknya mengikuti struktur simulasi CAT BKN** (diminta pengguna 2026-12-21: strukturnya saja, tampilannya tetap gaya situs ini): bilah atas biru tua berisi nama latihan dan "Peserta: <nama>", kemajuan "x / n" dengan batang, hitung mundur, dan tombol **Selesai**; panel **Navigasi Soal** (nomor soal, menempel dan bisa digulir sendiri) di kiri mulai `lg`, di HP di bawah kartu soal; kartu soal di kanan berisi "Soal 1 dari 30", label subtes ("Tes Wawasan Kebangsaan (TWK)", plus aspek untuk TKP), pertanyaan di kotak abu-abu bergaris tipis keliling (tanpa garis aksen kiri, diminta pengguna 2026-12-21), opsi, lalu **Simpan dan Lanjutkan** (kiri) dan **Lewatkan** (kanan). **Seperti CAT, pilihan baru tersimpan lewat Simpan dan Lanjutkan**: memilih opsi hanya menandainya (tanpa catatan tambahan, diminta pengguna 2026-12-21), sedangkan **Lewatkan**, pindah nomor, dan waktu habis membuang pilihan yang belum disimpan. Di soal terakhir kedua tombol menuju soal kosong pertama, atau membuka modal selesai bila semua sudah terisi. Modal selesai menyebut bila pilihan di soal yang sedang tampil belum disimpan. **Ragu-ragu** tetap ada sebagai tombol kecil di kartu soal. Di HP kedua tombol menempel di bawah layar bersama tombol ke panel navigasi; di bilah yang sempit ikonnya disembunyikan dulu, lalu tombol navigasinya (container query, ikut ukuran teks). **Urutan opsi tiap soal diacak setiap kali ujian dimulai** (juga saat diulang), seperti CAT (diminta pengguna 2026-12-10; `acakOpsi` di `shared/latihan.js`). Huruf yang tampil tetap A–E dari atas, tetapi jawaban disimpan dengan huruf aslinya di file, jadi penilaian, riwayat, dan sidik soal tidak berubah. Susunan opsi tiap soal ikut disimpan di riwayat (`urutan`: huruf asli dalam urutan tampil), jadi **halaman pembahasan menampilkan opsi dengan susunan yang sama seperti saat dikerjakan** (diminta pengguna 2026-12-10; sebelumnya pembahasan memakai urutan asli). Huruf di pembahasan ikut disesuaikan (`sesuaikanHurufPembahasan` di `shared/latihan.js`): "Opsi D …" di teks menjadi huruf tampilnya, label daftar alasan per opsi (A, B, D, E) diganti lalu diurutkan lagi A–E, dan status "Kamu memilih …, kuncinya …" memakai huruf tampil. Pengerjaan lama tanpa `urutan` dan mode intip memakai urutan asli. Urutan soal tidak diacak. Jawaban bisa diubah sampai latihan diselesaikan, dan mengetuk pilihan yang sama membatalkannya. Tombol **Selesai** di atas selalu membuka modal konfirmasi **Selesaikan latihan?**. Isinya sama dengan modal selesai kuis subbab (`RingkasanSelesai` di `client/komponen/Ujian.jsx`, diminta pengguna 2026-12-21): jumlah dijawab, ragu-ragu, dan belum dijawab, lalu nomor soal yang kosong (sampai 5 nomor, selebihnya jumlahnya) yang akan bernilai 0. **Selesai dan lihat hasil** di modal itu menampilkan tanda memuat sebentar sebelum hasil tampil; lama pengerjaan dihitung sampai tombol itu ditekan, bukan sampai tanda memuat selesai. Saat waktu habis, jawaban dikumpulkan otomatis.
3. **Hasil** (`?hasil=<id>` di alamat latihan). Waktu pengerjaan, total skor, jumlah soal benar, salah, dan tidak dijawab, serta rincian per poin kisi-kisi. Skor berwarna hijau bila mencapai ambang batas dan merah bila di bawahnya (lihat **Ambang batas**). **Ulangi latihan** membuka modal konfirmasi yang sama dengan saat mulai, lalu langsung memulai latihan dengan durasi pengerjaan yang sedang dilihat; tautan **Pilih durasi lain** di modal itu menuju halaman persiapan. Bila riwayat sudah berisi 5 pengerjaan, kedua modal mulai menyebut pengerjaan tertua yang akan terhapus.
4. **Pembahasan** (`/subtes/<id>/latihan/<nomor>/pembahasan?hasil=<id>`, `client/halaman/PembahasanLatihan.jsx`). Tiap soal tampil dengan pilihanmu di pengerjaan itu, kuncinya, dan pembahasannya, dan bisa disaring: Salah, Tidak dijawab, Benar. Tanpa `?hasil` dipakai pengerjaan terbaru. Bila latihan belum pernah dikerjakan, halaman ini menawarkan mengerjakan dulu atau langsung melihat pembahasan.

Selama mode ujian, jawaban hanya ada di memori halaman. Karena itu ada dua peringatan:

- Memuat ulang atau menutup tab memunculkan konfirmasi bawaan browser (`beforeunload`). Teksnya ditentukan browser dan tidak bisa diganti, dan sebagian browser HP (terutama Safari di iPhone) tidak menampilkannya.
- Pindah halaman di dalam aplikasi, termasuk tombol Kembali, memunculkan `confirm` yang menyebut jawaban akan hilang (`useBlocker` React Router).

Penilaian dilakukan di browser (`shared/latihan.js`): soal ber-`jawaban` bernilai 5 bila benar dan 0 bila salah atau kosong; soal ber-`skor` (TKP) memakai nilai opsi yang dipilih.

Bilah tindakan ujian dan baris Sebelumnya/Berikutnya di pembahasan menyembunyikan label atau ikon yang tidak muat lewat container query berbatas `em` (mis. `@max-[max(26.6em,21rem)]:sr-only`, atau `@max-[calc(11.25rem+15.5em)]:hidden` = bagian tetap dalam rem + label dalam em), bukan lewat lebar layar. Jadi tata letaknya ikut ukuran teks pilihan pengguna (50%–150%), dan sudah diuji dari lebar 320px.

### Riwayat pengerjaan

Tiap pengerjaan yang selesai disimpan di akun (tabel `riwayat_latihan`, `server/riwayat.js`), paling banyak **5 pengerjaan terakhir per latihan** (`MAKS_RIWAYAT`); pengerjaan keenam membuang yang tertua. Tiap entri menyimpan ringkasannya (waktu selesai, durasi, lama pengerjaan, skor) dan seluruh jawabannya. Jadi hasil dan pembahasan tiap pengerjaan bisa dibuka lagi setelah halaman dimuat ulang, setelah aplikasi ditutup, atau di perangkat lain.

- **Halaman persiapan** menampilkan daftarnya, terbaru dulu. Tiap kartu berisi waktu selesai dengan skor di sampingnya (poin yang didapat besar dan berwarna menurut ambang batas, "dari <total>" kecil, seperti di halaman hasil), rapat di bawahnya durasi pengerjaan dan durasi yang dipilih ("18 menit 25 detik dari 20 menit", atau "Waktu habis · 20 menit" bila waktunya habis), dan tombol **Pembahasan** yang langsung ke pembahasan pengerjaan itu. Mengetuk kartu di luar tombol itu membuka hasilnya (`?hasil=<id>`). Di HP skor dan tombol rata kanan; mulai lebar daftar 32em skor menempel di samping waktu dan tombol di kanan kartu. Di daftar yang sempit (HP 320px atau teks diperbesar) tombol turun ke barisnya sendiri, supaya tinggi kartu tetap seragam.
- **Label "Skor terakhir"** di kedua daftar latihan memakai pengerjaan terbaru.
- `id` entri adalah waktu selesainya (basis 36). Alamat ber-`?hasil` yang entrinya sudah terbuang dialihkan ke alamat tanpa `?hasil`.
- Setelah latihan selesai, alamat berganti ke `?hasil=<id>` sebagai entri riwayat browser di atas halaman persiapan, jadi tombol Kembali dari hasil membuka halaman persiapan (bukan mode ujian).
- **Cara simpannya** (`client/lib/penyimpanan.js`):
  - Riwayat akun ikut `/data/awal` dan dipegang di memori, jadi halaman membacanya seketika.
  - Pengerjaan yang baru selesai masuk **antrean kirim** di localStorage (`cpns2026.riwayatLatihan`, dipisah per akun), lalu dikirim lewat `POST /data/riwayat`. Antrean baru dikosongkan setelah server menjawab tersimpan.
  - Pengerjaan yang selesai saat offline tetap tampil dan terkirim saat aplikasi dibuka lagi atau koneksi kembali (`useKirimRiwayat` di `client/halaman/Akar.jsx`).
  - Server memeriksa tiap entri (latihan harus ada, angka masuk akal) dan mengabaikan `id` yang sudah ada, jadi mengirim ulang aman.
  - Bila localStorage tidak bisa ditulis (mode privat, penuh), antrean hanya bertahan sampai halaman dimuat ulang.
- **Riwayat lama dari HP.** Sebelum riwayat disimpan di server, riwayat hanya ada di localStorage dengan kunci yang sama. Kunci itu kini dipakai sebagai antrean, jadi riwayat lama terkirim sekali saat akun itu membuka aplikasi, lalu dihapus dari HP. Bagian akun lain yang pernah masuk di HP yang sama tidak disentuh.
- **Jawaban dipasangkan dengan soalnya lewat sidik isi soal**, bukan lewat nomor urut atau `id` (keduanya berubah saat soal dipindah ke nomor lain). `sidikSoal` di `shared/latihan.js` membuat sidik dari pertanyaan, opsi, dan kunci/skor; tiap entri menyimpan sidik semua soalnya, dan `cocokkanJawaban` menyusun ulang jawaban menurut urutan soal sekarang. Jadi memindah urutan soal atau mengubah pembahasan tidak merusak riwayat.
- Bila ada soal yang isinya diubah, ditambah, atau dihapus sejak pengerjaan itu, entri tersebut tampil dengan ringkasannya saja dan bertanda **Soal versi lama**: hasil rinci dan pembahasannya tidak bisa dibuka, karena jawabannya tidak lagi bisa dipasangkan dengan benar. Label "Skor terakhir" di daftar tetap memakai ringkasan tersimpan.

### Ambang batas

Tiap subtes di `materi/kisi-kisi.json` punya `ambang`: TWK 65, TIU 80, TKP 166. Angka ini nilai ambang batas SKD 2024 (Kepmenpan-RB 321/2024), dipakai karena ambang SKD 2026 belum terbit. Halaman hasil tidak menyebut asal angkanya (keterangan "Ambang TWK mengikuti SKD 2024" dihapus atas permintaan pengguna 2026-12-18). Bila ambang 2026 terbit, cukup ubah nilai `ambang`.

Ambang berlaku untuk subtes penuh (TWK 30 soal = 150). Untuk latihan yang jumlah soalnya berbeda, `ambangLatihan` di `shared/latihan.js` menskalakannya sebanding dengan skor maksimum latihan itu dan membulatkannya ke atas. Statusnya (`statusAmbang`) menentukan warna: hijau bila skor mencapai ambang, merah bila di bawahnya, dan warna biasa bila subtes tidak punya `ambang`. Warna selalu disertai ikon dan teks ("Mencapai ambang batas 65", "Di bawah ambang batas 65"), jadi tidak bergantung pada warna saja. Tempat tampilnya: angka skor di halaman hasil, pil skor tiap baris riwayat di halaman persiapan, dan pil "Skor terakhir" di kedua daftar. Keterangan "Ambang … mengikuti SKD 2024" hanya ada di halaman hasil.

### Menambah latihan

Satu latihan adalah satu file `materi/latihan/<subtes>-<nomor>.json`, misalnya `twk-2.json`. Nomor dimulai dari 1 tanpa nol di depan, dan daftar diurutkan menurut nomor. Di mode dev, file baru langsung tampil setelah halaman dimuat ulang. Di server, latihan baru tampil setelah deploy.

```json
{
  "judul": "Latihan 2",
  "deskripsi": "26 soal penalaran dan studi kasus, 4 soal pemahaman konsep.",
  "sumber": "Disusun dari materi di situs ini dengan sebaran poin sesuai kisi-kisi, bukan soal asli ujian.",
  "soal": [
    {
      "id": "twk-l2-01",
      "topik": "nasionalisme",
      "tipe": "hots",
      "pertanyaan": "Teks soal…",
      "opsi": { "A": "…", "B": "…", "C": "…", "D": "…", "E": "…" },
      "jawaban": "B",
      "pembahasan": [{ "type": "paragraph", "text": "Penjelasan…" }]
    }
  ]
}
```

- `judul` boleh dikosongkan (menjadi "Latihan <nomor>"). `deskripsi` (opsional) hanya catatan penyusun tentang komposisi soal dan tidak ditampilkan di situs. `sumber` (opsional) menjelaskan asal soal dan hanya tampil di halaman persiapan.
- Format soal sama dengan soal subbab. `pertanyaan` boleh berupa teks atau deretan blok (`paragraph`, `list`, `table`) untuk soal berbacaan, berdaftar pernyataan, atau bertabel. Tabel di dalam soal tetap tampil sebagai tabel di HP, dengan kolom angka rata kanan (blok tabel materi berubah menjadi kartu per baris).
- Mengubah pertanyaan, opsi, atau kunci soal yang sudah tayang membuat pengerjaan lama di riwayat pengguna bertanda "Soal versi lama" (lihat **Riwayat pengerjaan**). Memindah urutan soal atau mengubah `pembahasan`, `topik`, dan `id` tidak berpengaruh.
- `topik` = `id` poin kisi-kisi, dipakai untuk rincian hasil per poin; soal tanpa `topik` masuk "Lainnya". Pada soal TKP, `topik` (aspeknya) juga tampil sebagai lencana di samping nomor soal selama ujian. `tipe` (`hots` atau `konsep`) hanya catatan penyusun dan tidak ditampilkan.
- Soal TKP memakai `"skor": { "A": 5, "B": 4, … }` sebagai ganti `jawaban`.
- Opsi diacak saat ujian, tetapi pembahasan tetap ditulis dengan huruf asli di file. Halaman pembahasan menggantinya sendiri dengan huruf tampil, asalkan rujukannya ditulis "Opsi X" (huruf kapital tunggal) di teks atau sebagai `label` butir daftar yang semuanya huruf opsi. Rujukan bentuk lain ("jawaban C", "pilihan (B)") tidak ikut diganti. Opsi yang merujuk opsi lain ("A dan B benar", "Semua jawaban di atas") tidak boleh diacak: beri soalnya `"acakOpsi": false`.
- Soal tampil menurut urutan di file. Di latihan TWK, soal Bahasa Indonesia selalu ditaruh paling akhir, seperti di ujian.
- Mulai Latihan 2, paket TWK disusun menurut `PROMPT-TWK.md` di akar repo: 30 soal yang berurutan per materi (Nasionalisme 1–5, Integritas 6–10, Bela Negara 11–15, Empat Konsensus Kebangsaan 16–24, Bahasa Indonesia 25–30), 28 soal HOTS dan 2 soal pemahaman konsep, dengan kesulitan 3 mudah, 9 sedang, dan 18 sulit. Tiap pembahasan ditutup satu paragraf berisi materi yang diuji, tingkat kognitif (C4, C5, C6, atau pemahaman konsep), dan tingkat kesulitan. Latihan 1 dibuat sebelum ketentuan itu ada: sebarannya mengikuti `kisi-kisi.json` (6/5/6/8/5), poinnya berselang-seling, dan Bahasa Indonesia ada di nomor 26–30.
- Durasi tidak ditulis di file latihan; ubah `waktu` subtes di `materi/kisi-kisi.json` bila perlu.

## Header selalu tampil

Header menempel di atas dan tetap tampil saat halaman digulir (dulu menyingkir saat digulir ke bawah; diubah atas permintaan pengguna). Setelah hero batik lewat, `useLewatHero` di `client/komponen/Bingkai.jsx` memberi tanda `data-lewat-hero`, dan CSS memunculkan pudaran warna latar di belakang pil.

## Beranda satu layar di HP

Di bawah 768px beranda muat satu layar tanpa digulir. Pembungkus halaman setinggi area yang terlihat (`min-h-dvh`); kartu-kartu setinggi isinya saja, dan hero batik (hitung mundur + tombol PDF, isinya di tengah) yang mengisi sisa tinggi layar. Jadi ruang kosong tidak pernah masuk ke dalam kartu, dan kartu selalu dekat jempol. Supaya tetap muat di layar pendek, isi dikurangi bertahap menurut **tinggi** layar lewat varian khusus di `src/css/app.css` (dipakai di `client/halaman/Beranda.jsx`):

| Varian | Berlaku saat | Yang berubah |
|---|---|---|
| `hp-rapat` | tinggi < 820px | jarak hero, kartu, dan footer dirapatkan |
| `hp-padat` | tinggi < 756px (< 710px bila lebar ≥ 430px) | kartu subtes besar menjadi satu baris tanpa ilustrasi |
| `hp-pendek` | tinggi < 680px | teks footer disembunyikan, keterangan hitung mundur tinggal tanggalnya |
| `hp-mini` | tinggi < 612px | baris keterangan kartu ringkas dan Kisi-Kisi disembunyikan |

Di luar `hp-padat`, ilustrasi kartu besar (72px) menempel di pojok kanan atas kartu, di samping ubin kode dan nama subtes; nama diberi jarak kanan sehingga tidak pernah tertimpa. Deskripsi subtes hanya tampil mulai 768px. Tidak ada isi yang terpotong: di layar di bawah ±545px halaman cukup bisa digulir sedikit. Ambang tinggi di tabel diukur pada ukuran teks bawaan (`--skala-bawaan` 0,9); bila skala bawaan dinaikkan, ambangnya perlu ikut naik.

Tiap varian juga bisa dinyalakan lewat atribut `data-hp` di pembungkus beranda, tanpa melihat tinggi layar. `useMuatSatuLayar` di `Beranda.jsx` mengukur pembungkus itu setelah digambar: selama isinya masih lebih tinggi dari layar, tingkat perapat dinaikkan satu (`rapat` → `padat` → `pendek` → `mini`) sebelum sempat tampil. Ini yang membuat beranda tetap muat saat pengguna memperbesar teks di menu akun, atau di HP yang sedikit berbeda dari ukuran uji. Pengukuran diulang dari tingkat terlonggar saat ukuran layar, ukuran teks, atau font berubah. Pada ukuran teks bawaan tingkat dari tinggi layar sudah cukup, jadi `data-hp` kosong.

## Latar dan kartu

Halaman terang memakai latar krem tipis `bg-latar` (#F9F7F2, token `--color-latar` di `src/css/app.css`), termasuk modal kisi-kisi dan jadwal, sehingga kartu putih terlihat terpisah. Kotak "penting" dan kutipan di materi (`client/komponen/Blok.jsx`) memakai `bg-emas-100` bergaris `border-emas-400`/`border-emas-300`, karena `emas-50` nyaris sama dengan latar. Kartu memakai `border-slate-200` dan `shadow-xs`, yang di tema dipertegas menjadi bayangan dua lapis. Kartu dan tombol yang bisa diklik bergaris lebih tegas (`border-slate-300` atau `ring-slate-300`/`ring-korpri-300`): opsi jawaban latihan, chip kisi-kisi dan tautan referensi di subbab, kartu sebelum/sesudah, tombol Daftar Materi dan Pasang aplikasi, serta tombol riwayat masuk (`border-white/35`).

Kartu subtes dan kartu Kisi-Kisi di beranda, serta kartu dan panel Mini Tryout, berlatar ilustrasi garis tipis sesuai isinya (`public/assets/img/latar-<twk|tiu|tkp|kisi|tryout>.svg`, dibuat dengan kode, kelas `.kartu-latar` di `src/css/app.css`): TWK perisai berbintang dan setangkai padi, TIU kubus, lingkaran, segitiga, dan tanda hitung, TKP dua orang, hati, dan gelembung percakapan, Kisi-Kisi papan klip berdaftar centang dan tabel, Mini Tryout stopwatch dengan juring 20 menit dan garis laju. Kartu emas (`border-emas-300 bg-emas-50` dengan cahaya emas) dipakai untuk hal yang disorot: Kisi-Kisi di beranda, kartu Mini Tryout di ringkasan subtes, dan panel manajemen waktu. Ilustrasinya punya tempat sendiri di pojok kanan atas kartu (sejajar lencana subtes, tidak di belakang teks), ditambah cahaya warna aksen di pojok itu. Subtes yang sudah berisi tampil sebagai kartu besar (mulai 768px setinggi dua kartu, dengan deskripsi subtes); subtes yang belum berisi tampil sebagai kartu ringkas bergaris putus-putus dengan pil **Segera hadir** dan tanpa ilustrasi. Teks abu-abu di atas latar paling muda `slate-600` (kontras 6.6:1); `slate-500` hanya untuk ikon atau teks di dalam kartu putih. Di desktop, daftar materi di samping juga berupa kartu putih.

## Sudut (radius)

Skala sudut mengikuti cpnslab.id: tombol dan pil bulat penuh, kartu besar membulat lebar, elemen kecil makin kecil sudutnya. Tokennya ada di `@theme` (`src/css/app.css`), dan `rounded` polos sengaja tidak dipakai:

| Kelas | Ukuran | Dipakai untuk |
|---|---|---|
| `rounded-full` | bulat | tombol, tab, chip, lencana, avatar, navigasi |
| `rounded-2xl` | 24px | kartu utama (beranda, form masuk, galat), dialog |
| `rounded-xl` | 16px | kartu konten (poin kisi-kisi, soal, referensi), tabel, callout, menu |
| `rounded-lg` | 12px | opsi soal, baris daftar materi, ubin 40–48px, input |
| `rounded-md` | 8px | ubin 28–32px, huruf opsi, fokus tautan |
| `rounded-sm` | 6px | ubin 24px, kotak centang |

## Font

Mengikuti pemakaian font di cpnslab.id: **Inter** untuk semua teks biasa (paragraf materi, soal, opsi, pembahasan, label), **Plus Jakarta Sans** untuk judul `h1`–`h4`, tombol, logo, lencana, label kapital kecil, dan angka besar. Judul dan `<button>` otomatis memakai Plus Jakarta Sans (layer base di `src/css/app.css`); elemen lain diberi kelas `font-display`, dan teks deskripsi di dalam tombol diberi `font-sans` agar kembali ke Inter. Keduanya variable font (400–800) yang di-host sendiri di `public/assets/fonts/` (subset latin dan latin-ext, Inter juga versi miring); `@font-face` dan token `--font-sans`/`--font-display` ada di `src/css/app.css`.

Ukuran teks memakai skala tetap di `@theme` (`text-xs` sampai `text-5xl`), dan tiap ukuran dikalikan `--skala-teks` (di `:root` tepat di bawah `@theme`). `--skala-teks` = `--skala-bawaan` (0,9, ukuran bawaan situs) × `--ukuran-teks` (pilihan pengguna, lihat di bawah). Pada ukuran bawaan, dasar 12 / 14 / 15 / 17 / 20 / 24 / 28 / 32 / 40px menjadi 10,8 / 12,6 / 13,5 / 15,3 / 18 / 21,6 / 25,2 / 28,8 / 36px. Mengubah `--skala-bawaan` memperbesar atau memperkecil seluruh teks situs bagi semua orang; lebar kolom baca (`max-w-baca`) ikut pengali yang sama. Yang tidak ikut: input halaman masuk (16px, agar iPhone tidak memperbesar halaman).

### Ukuran teks pilihan pengguna

Menu akun (avatar di header) punya pengatur **Ukuran teks**: tombol perkecil, nilai sekarang, tombol perbesar, dan "Atur ulang". Rentangnya 50%–150% dengan langkah 5%; 100% = ukuran bawaan situs. Pilihannya disimpan per perangkat di `localStorage` (`cpns2026.ukuranTeks`, hanya bila bukan 100%), tidak ikut akun.

- `client/lib/ukuranTeks.js`: batas dan langkah (`UKURAN_TEKS`), `aturUkuranTeks()`, dan hook `useUkuranTeks()`. Mengubah nilai memasang `--ukuran-teks` (0,5–1,5) di `<html>`; tab lain yang terbuka ikut berubah.
- `public/assets/js/tampilan.js`: skrip kecil di `<head>` (`views/layout.eta`) yang memasang nilai tersimpan (ukuran teks dan tema) sebelum halaman digambar, di semua halaman termasuk masuk, offline, dan galat. Ikut disimpan service worker. Kunci dan batasnya harus sama dengan file di atas dan `client/lib/tema.js`.
- Yang tidak ikut berubah (kelas `.teks-bawaan` di `src/css/app.css`): header beserta panel menu akun, bar bawah, header halaman riwayat masuk, dan ubin kode subtes di beranda. Kotaknya bertinggi tetap, dan pengaturnya harus tetap terbaca di 50% serta tidak bergeser saat ditekan berulang.
- Beranda di HP merapat sendiri bila teks diperbesar (lihat "Beranda satu layar di HP").
- Mode ujian latihan berwaktu tidak memakai header situs, jadi judul, hitung mundur, dan tombolnya ikut ukuran teks (lihat "Latihan berwaktu").

### Zoom layar dikunci di HP

Halaman tidak bisa diperbesar atau diperkecil dengan cubitan dua jari atau ketuk dua kali (diminta pengguna 2026-12-10), supaya tata letak tidak bergeser saat mengerjakan latihan. Pengatur **Ukuran teks** di atas menjadi cara memperbesar tulisan. Kuncinya ada di tiga tempat, karena tiap browser mematuhi yang berbeda:

- `<meta name="viewport">` di `views/layout.eta`: `maximum-scale=1, user-scalable=no` (Chrome dan browser Android lain).
- `touch-action: pan-x pan-y` di `html` (`src/css/app.css`): hanya geser yang diizinkan, jadi cubit dan ketuk dua kali tidak memperbesar, termasuk di Safari iPhone yang mengabaikan `user-scalable=no`. Gulir halaman dan gulir tabel soal ke samping tetap jalan.
- `gesturestart` dibatalkan di `public/assets/js/tampilan.js` untuk Safari iPhone versi lama.

Bila suatu saat ada gambar yang perlu diperbesar, buka gambarnya di tampilan tersendiri, jangan membuka kunci zoom untuk seluruh halaman.

## Tema gelap

Menu akun punya pengatur **Tema**: Terang (bawaan), Gelap, dan Otomatis (ikut mode terang/gelap perangkat dan berganti sendiri saat perangkat berganti). Diminta pengguna 2026-12-10. Pilihannya disimpan per perangkat di localStorage (`cpns2026.tema`, tidak disimpan bila Terang) dan dipasang sebelum halaman digambar oleh `public/assets/js/tampilan.js`; perubahannya diurus `client/lib/tema.js`. Tema gelap = atribut `data-tema="gelap"` di `<html>`. Saat dicetak atribut itu dilepas sebentar, jadi kertas tetap putih.

Warnanya diatur di bagian "Tema gelap" di `src/css/app.css`, dengan cara memutar palet, bukan menulis ulang kelas:

- `--color-*` slate, korpri, emas, khaki, merah, hijau, dan amber diganti versi gelapnya (50 ↔ 950), latar krem menjadi biru malam (#0B1322), dan kartu putih (`bg-white`) menjadi permukaan #131D2F.
- Latar solid (tombol biru/emas/merah/hijau, lencana, baris aktif) dan teks muda di atasnya tidak ikut berputar. Keduanya dipaku di `@theme` lewat namespace warna per properti Tailwind v4 (`--background-color-*`, `--text-color-*`), yang nilainya sama dengan palet terang, jadi tema terang tidak berubah.
- Bagian yang memang sudah gelap memakai palet asli lewat kelas `.tema-asli`: pil header dan bar bawah, hero/pita/halaman berlatar batik (`.bg-batik`), kartu saran pasang, dan modal riwayat masuk. Dialog dan panel menu akun (`.tema-gelap`, karena letaknya di dalam pil header) selalu memakai palet gelap.
- Gaya yang warnanya ditulis langsung di CSS (pilihan jawaban, nomor soal, latar modal, tombol strategi) punya versi gelapnya sendiri di bagian yang sama. Untuk pengecualian kecil di JSX ada varian `gelap:` (mis. `gelap:text-slate-900`).
- Kontras utama di permukaan gelap: teks `slate-700` 13:1, `slate-600` 8,7:1, `slate-500` 5,6:1. Elemen baru cukup memakai kelas warna yang biasa; periksa tampilannya di kedua tema.

## Jadwal CPNS

`materi/jadwal.json` berisi daftar kegiatan (`no`, `nama`, `mulai`, `selesai` dalam format `YYYY-MM-DD`) dan `skd` = nomor kegiatan pelaksanaan SKD. Beranda menghitung mundur ke tanggal `mulai` kegiatan itu. Modal jadwal (`client/komponen/JadwalDialog.jsx`) berisi pita batik dengan judul dan hitung mundur, lalu tabel bergaya tabel materi: kartu putih `rounded-xl` berjudul "Jadwal Seleksi Pengadaan Calon Pegawai Negeri Sipil TA 2026" dan jumlah tahap, kepala biru tua (`korpri-800`) yang menempel saat digulir, garis antarbaris saja, kolom **No | Kegiatan | Jadwal**, dan tanggal lengkap seperti pengumuman resmi ("25 November s.d. 09 Desember 2026", `rentang` di `client/lib/jadwal.js`, selalu patah rapi setelah "s.d."). Teksnya ukuran biasa (`text-sm`) dan ikut pengaturan ukuran teks. Status ditulis di barisnya sendiri, jadi tidak ada keterangan warna: nomor tahap yang sudah lewat berganti centang dan barisnya diredupkan, tahap berjalan bernomor hijau, berlatar hijau muda, dan berpil "Berlangsung", baris pelaksanaan SKD bernomor emas, berlatar emas muda, tebal, dan berpil sisa hari ("55 hari lagi"). Catatan perubahan tanggal ada di kaki kartu. Tabel harus muat di HP tanpa geser ke samping: kartunya `@container`, dan bila lebarnya di bawah 25em (em = ukuran teks kartu; mis. HP 320px, atau teks diperbesar) kolom Jadwal disembunyikan dan tanggal pindah ke bawah nama kegiatan (kepala menjadi "Kegiatan & jadwal"). Saat dibuka, modal langsung menggulir ke tahap yang sedang/akan berjalan, tepat di bawah kepala tabel. Status "Berlangsung" dihitung otomatis di browser dari tanggal hari ini di HP (jadi tetap benar di WITA/WIT lewat tengah malam). Jika jadwal resmi berubah, cukup ubah tanggalnya di file ini.

## Pratinjau tautan & ikon

Saat tautan dibagikan (WhatsApp, Telegram, dll.), semua alamat dialihkan ke halaman masuk, dan pratinjaunya diambil dari tag Open Graph halaman itu (`views/layout.eta`, aktif lewat `og: true`):

- `public/assets/img/og-image.png` (1200×630): logo header dan tulisan "Ruang SKD / CPNS 2026" di atas latar biru batik. Bisa diganti PNG lain berukuran sama.
- URL gambar dan halaman ditulis absolut dari `SITUS.url` di `server/config.js` (`https://ruangskd.ilmifaizan.cloud`). Jika domain berubah, cukup ganti di sana.
- Ikon: `public/favicon.ico` dan `public/assets/img/logo-pns.svg` (tab browser), `public/apple-touch-icon.png` (layar utama iPhone), `public/site.webmanifest` + `public/assets/img/ikon-*.png` (layar utama dan layar pembuka Android). Ikon HP (`ikon-*.png`, `apple-touch-icon.png`) bertuliskan "RUANG SKD" di bawah emblem, menggantikan "ABDI NEGARA" di `logo-pns.svg`: hurufnya Arial Bold ±109 unit yang melengkung mengikuti busur tulisan asli. `favicon.ico` dan `logo-pns.svg/webp` (header) tetap logo asli.

WhatsApp menyimpan pratinjau lama cukup lama. Untuk memaksa pratinjau baru, bagikan tautan dengan tambahan seperti `https://ruangskd.ilmifaizan.cloud/?v=2`.

## Aplikasi (PWA)

Situs bisa dipasang sebagai aplikasi: di Chrome/Edge lewat tombol **Pasang aplikasi** di menu akun (atau menu browser → *Instal aplikasi*), di iPhone lewat Safari → Bagikan → *Tambahkan ke Layar Utama*.

### Saran pasang setelah masuk

Selain tombol di menu akun, situs menampilkan saran memasang aplikasi (`client/komponen/SaranPasang.jsx`) **setiap kali masuk (login)**: kartu mengambang yang langsung muncul di halaman mana pun yang terbuka setelah masuk. Kartunya bukan modal: halaman di belakangnya tetap bisa dipakai dan fokus tidak dipindahkan.

- **Kapan muncul:** langsung setelah masuk, begitu browser siap memasang (Chrome/Edge sudah memberi event `beforeinstallprompt`, atau perangkatnya iPhone/iPad), dan hanya bila situs belum terpasang. Di aplikasi yang sudah terpasang saran tidak pernah muncul.
- **Sampai kapan:** kartu **tetap ada saat pindah halaman** dan saat halaman dimuat ulang, dan baru hilang setelah salah satu tombolnya ditekan (atau Escape ditekan ketika fokus di dalamnya). Sesudah ditutup, saran baru muncul lagi setelah masuk berikutnya (keluar lalu masuk, sesi habis, atau akun dipakai masuk di perangkat lain lalu masuk lagi di sini). Kartu dipasang di `Akar` (`client/halaman/Akar.jsx`), pembungkus semua halaman yang butuh masuk, jadi tidak dibuat ulang saat pindah halaman.
- **Cara kerjanya:** halaman masuk menaruh tanda di localStorage (`cpns2026.saranPasang` = `masuk`) saat form masuk dikirim (`public/assets/js/masuk.js`). Aplikasi membaca tanda itu saat dimuat (`usePerluSaranPasang` di `client/lib/pwa.js`) dan menghapusnya saat saran ditutup (`tutupSaranPasang`); menutup di satu tab menutup juga di tab lain. Kunci dan nilai tanda harus sama di kedua file itu. Bila localStorage tidak bisa dipakai (mode privat), saran tidak ditampilkan.
- **Isi:** di Chrome/Edge tombol **Pasang** (memanggil dialog pasang browser, lalu menutup kartu) dan **Nanti saja**; di iPhone/iPad petunjuk Bagikan → *Tambahkan ke Layar Utama* dengan tombol **Mengerti**.
- **Letak** (`.saran-pasang` di `src/css/app.css`): di HP tepat di atas navigasi bawah; mulai 768px di pojok kanan bawah. Di halaman bertombol **Isi halaman** kartu naik ke atas tombol itu, supaya tombolnya tetap bisa dipakai.
- **Selama ujian Mini Tryout berjalan kartu disembunyikan** (`.sedang-ujian` di `LatihanBerwaktu.jsx`), karena menutupi pilihan jawaban saat waktu berjalan. Kartu tidak ditutup: ia tampil lagi begitu ujian selesai.
- Bilah pasang bawaan Chrome di Android ditahan (`preventDefault` pada `beforeinstallprompt`), supaya tidak ada dua ajakan yang bertumpuk di bawah layar. Menu browser → *Instal aplikasi* tetap ada.
- Untuk melihat sarannya lagi saat menguji: keluar lalu masuk lagi.

- `public/site.webmanifest`: nama, ikon, warna. `background_color` biru tua (`#183A67`) dipakai sebagai layar pembuka (splash) supaya tidak putih menyilaukan. Aplikasi yang sudah terpasang memperbarui warnanya sendiri dalam beberapa hari; pasang ulang untuk melihatnya langsung.
- `views/sw.js`: service worker, disajikan di `/sw.js` dengan versi aset sehingga tiap deploy memasang cache baru. Halaman materi **tidak** disimpan (privat, butuh masuk); yang disimpan hanya CSS/JS/font/logo dan halaman `/offline` (`views/offline.eta`) yang tampil saat tanpa jaringan.
- `client/lib/pwa.js` (aplikasi) dan `public/assets/js/pwa.js` (halaman masuk): mendaftarkan service worker dan menampilkan tombol pasang / petunjuk iPhone. `client/lib/pwa.js` juga memuat aturan kapan saran pasang tampil dan ditutup (`usePerluSaranPasang`, `tutupSaranPasang`).
- Endpoint `/data/...` juga tidak disimpan service worker. Subbab yang sudah dibuka tetap bisa dibaca saat offline selama tab belum ditutup (disimpan di memori aplikasi); subbab lain menampilkan "Sedang offline" dengan tombol **Coba lagi**.

## Deploy

Situs berjalan di server sendiri, https://ruangskd.ilmifaizan.cloud, dari folder `/var/www/ruangskd`. Setelah push ke `main`, jalankan di server:

```bash
cd /var/www/ruangskd && git pull && docker compose -f compose.prod.yml up -d --build
```

- `compose.prod.yml` menjalankan dua kontainer: `app` (image dari `Dockerfile`, hanya bisa dihubungi dari server itu sendiri di port 8020) dan `db` (Postgres 18, datanya di volume `dbdata`).
- nginx (`deploy/nginx.conf`) menghadap internet dan mengurus HTTPS.
- `deploy/cron` (disalin ke `/etc/cron.d/ruangskd`) memperpanjang sertifikat HTTPS. Timer bawaan certbot di server itu dimatikan, jadi tanpa ini sertifikatnya habis setelah 90 hari.
- Rahasia ada di `/var/www/ruangskd/.env`: `DB_PASSWORD`, dan bila perlu `DRIVE_API_KEY`.

Selama proyek Vercel lama belum dilepas, push ke `main` juga masih ter-deploy ke https://materi-skd.vercel.app (`vercel.json`, `api/index.js`), dengan database Neon.

CSS dan JS (`/assets/css`, `/assets/js`, `/assets/spa`) diberi `?v=<versi>` (waktu build, `VERSI_ASET` di `server/config.js`) dan cache 1 tahun, jadi tiap deploy otomatis memakai versi baru. Gambar materi (`/materi/gambar`, cache 1 hari) juga diberi `?v=<versi>` oleh `srcGambar` di `client/lib/teks.js`, jadi gambar yang diubah tanpa ganti nama langsung tampil versi barunya.

> Repo GitHub ini berstatus publik, sehingga file materi tetap bisa dibaca di GitHub. Jadikan repo **private** agar materi benar-benar hanya bisa dibuka lewat situs setelah masuk.
>
> `materi/sumber/strategi-twk.pdf` sengaja tidak di-commit (tercantum di `.gitignore`): PDF itu melarang penyebarluasan tanpa izin, sedangkan repo ini publik. File itu hanya ada di komputer lokal.
