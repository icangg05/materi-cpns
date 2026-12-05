# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dua orang, icang dan imam, yang sedang bersiap menghadapi SKD CPNS 2026. Mereka belajar mandiri dan **utamanya lewat HP**, di sela waktu (perjalanan, jeda, sebelum tidur); laptop hanya sesekali. Tugas mereka: memahami materi tiap subtes sesuai kisi-kisi, lalu menguji diri lewat latihan soal.

## Product Purpose

Situs belajar privat yang berisi kisi-kisi SKD CPNS 2026 (TWK, TIU, TKP), rangkuman materi per bab dan subbab, serta latihan soal yang jawaban dan pembahasannya tersembunyi sampai dibuka.

Berhasil artinya: keduanya bisa membaca materi dan mengerjakan latihan dengan nyaman di HP, dan cakupan materi terus bertambah sampai semua topik kisi-kisi terisi.

## Positioning

Bukan platform bimbel umum. Situs ini dibuat khusus untuk dua orang, dan isinya disusun dari materi yang mereka kumpulkan sendiri, dilengkapi materi dan soal yang ditulis mengikuti kisi-kisi. Strukturnya mengikuti kisi-kisi CPNS 2026 persis, tanpa iklan, pendaftaran akun, atau paywall.

## Operating Context

- Dibuka di browser HP; laptop sesekali.
- Masuk dengan nama pengguna + kata sandi yang diperiksa di server (`server/auth.js`, data di `server/pengguna.json`, dikelola dengan `npm run sandi`). Semua halaman, JSON materi, dan gambar materi hanya bisa dibuka setelah masuk. "Ingat saya" menyimpan sesi 3 hari (tanpa ceklis: sampai browser ditutup, paling lama 12 jam), dan salah 3 kali mengunci 60 detik. Satu akun hanya masuk di satu perangkat: masuk di perangkat baru mengeluarkan perangkat lama (sesi aktif disimpan di Upstash Redis, `server/sesi.js`). Riwayat masuk tiap akun (waktu, nama perangkat, kota perkiraan, status sesi) tampil di `/info-login`, yang sengaja bisa dibuka tanpa masuk dan tidak menampilkan alamat IP.
- Alur: Beranda (hitung mundur menuju SKD + modal jadwal CPNS, kartu subtes TWK/TIU/TKP, tombol kisi-kisi; kisi-kisi tampil di modal layar penuh, tiap poin bisa dibuka untuk melihat daftar materinya) → `/subtes/twk|tiu|tkp` (ringkasan berupa kartu poin kisi-kisi; rincian bab dan subbab muncul setelah poin diketuk) → bab → subbab `/subtes/<id>/<bab>/<subbab>` → baca konten → kerjakan soal satu per satu (deret nomor gaya CAT + Sebelumnya/Berikutnya) → buka jawaban dan pembahasan. Warna nomor (dijawab/benar/kurang tepat/kunci dilihat) hanya berlaku selama subbab itu terbuka, tidak disimpan.
- Materi baru datang sebagai PDF, sebagian besar tangkapan layar video kelas, yang diketik ulang menjadi blok JSON di `materi/<subtes>.json`. PDF sumber disimpan di `materi/sumber/` dan tidak ditampilkan di situs.
- Di lokal dijalankan dengan `npm run dev` (http://localhost:3000). Live di Vercel: https://materi-skd.vercel.app/ (auto-deploy dari `main` repo GitHub `icangg05/materi-cpns`; Express berjalan sebagai fungsi `api/index.js`).
- Tautan sering dibagikan lewat WhatsApp, jadi pratinjau tautan (Open Graph: judul, deskripsi, `public/assets/img/og-image.png` dengan logo header) harus selalu ada. Karena semua alamat dialihkan ke `/masuk`, tag Open Graph ada di halaman masuk. Situs tetap `noindex` karena privat; mesin pencari hanya akan melihat layar masuk.

## Capabilities and Constraints

- Aplikasi satu halaman (SPA) React 19 + React Router 8, di-build Vite (`client/` → `public/assets/spa/app.js`); Express 5 menjadi API JSON (`/data/...`) dan penyaji kerangka HTML. Pindah halaman, modal, dan latihan soal tanpa memuat ulang; modal dan drawer tercatat di riwayat sehingga tombol Kembali di HP menutupnya. Halaman masuk, offline, dan galat tetap template Eta dari server (masuk jalan tanpa JavaScript). Tailwind CSS v4 di-build (`npm run build` membuat CSS dan JS). Data tetap di file JSON, tanpa database. Dipilih pengguna 2026-12-05, menggantikan Eta + JS vanilla untuk semua halaman. Target browser mengikuti Tailwind v4: Chrome/Edge 111+, Safari 16.4+, Firefox 128+.
- Struktur mengikuti kisi-kisi: tiap bab punya `topik` = id poin kisi-kisi, dan nomornya dihitung otomatis `<poin>.<urutan>` (Pancasila = 4.1, UUD 1945 = 4.2, Lembaga Negara = 4.3, NKRI = 4.4, Bhinneka Tunggal Ika = 4.5 di poin 4 "4 konsensus kebangsaan"). Poin yang materinya hanya satu bab dengan judul sama dengan nama poinnya (Nasionalisme, Bela Negara, Integritas) tidak diberi nomor "1.1": subbabnya langsung tampil di bawah poin. Nomor muncul lagi otomatis begitu poin itu mendapat bab kedua. Ringkasan subtes, daftar materi, dan modal kisi-kisi menampilkan semua poin, termasuk yang masih "Segera hadir"; halaman subbab menampilkan chip poin kisi-kisinya.
- Tipografi: Inter (teks biasa, termasuk materi dan soal) dan Plus Jakarta Sans (judul, tombol, logo, lencana, angka), pemakaiannya mengikuti cpnslab.id; di-host sendiri di `public/assets/fonts/`. Dipilih pengguna 2026-12-05, menggantikan Urbanist + Atkinson Hyperlegible Next.
- Model isi: subtes → bab → subbab → `konten` (blok `heading`, `paragraph`, `list`, `table`, `callout`, `quote`, `image`, `media`) + `soal`. Soal TWK/TIU memakai `jawaban` (A–E); soal TKP memakai `skor` per opsi. Subbab tanpa konten dan soal otomatis berlabel "Segera hadir".
- Lingkup fitur sengaja tetap: baca materi + latihan soal per subbab. Tryout berwaktu, pelacak progres, dan catatan pribadi **tidak direncanakan**. Pekerjaan diarahkan ke menambah dan merapikan isi.
- Privasi: `noindex, nofollow`. Gerbang masuk di server (scrypt, cookie `HttpOnly`, CSP ketat), dan `materi/sumber/` tidak ikut di-deploy. Selama repo GitHub publik, isi `materi/` tetap terbaca di GitHub.
- Istilah tetap: SKD, TWK, TIU, TKP, kisi-kisi, subtes, bab, subbab, soal, pembahasan, "Segera hadir".

## Brand Commitments

- Nama: "Materi SKD CPNS 2026" (header dua baris: "Materi SKD" / "CPNS 2026").
- Semua teks antarmuka dan isi berbahasa Indonesia.

## Evidence on Hand

Status per 2026-12-05:

- `materi/kisi-kisi.json`: 3 subtes, daftar topik, perkiraan jumlah soal, dan bentuk soal per topik. Jumlah soal ditandai sebagai perkiraan.
- `materi/twk.json`: bab Nasionalisme (poin 1 kisi-kisi, `nasionalisme`) dari `materi/sumber/nasionalisme.pdf`: 6 subbab (Masa Pergerakan, Kemerdekaan hingga Reformasi, Arti Nasionalisme, Bentuk dan Pilar Nasionalisme, Identitas Nasional, Sikap Nasionalisme) dengan total 15 soal, masing-masing berreferensi PDF Google Drive dari pengguna. Fakta keliru di PDF sumber dikoreksi (Gerakan 3A buatan Jepang, pendiri SDI Haji Samanhudi, kemenangan Jepang atas Rusia, teks Sumpah Pemuda, Pasal 35–36C), dan kunci soal 13 mengikuti pembahasannya (A, bukan B seperti tertulis di PDF). Semua subbab juga punya referensi video Google Drive dari pengguna.
- `materi/twk.json`: bab Bela Negara (poin 2 kisi-kisi, `bela-negara`) dari `materi/sumber/bela-negara.pdf`: 5 subbab (Makna dan Landasan Hukum, Nilai Dasar Bela Negara, Spektrum dan Wujud Bela Negara, Pertahanan Negara, Ketahanan Nasional dan ATHG) dengan total 15 soal (`twk-bn-01`–`15`, dibagi ke subbab sesuai topiknya), masing-masing berreferensi PDF Google Drive dari pengguna. Koreksi dari PDF sumber: bunyi Pasal 30 ayat (1) dan (2) di slide Makna Bela Negara, definisi hambatan/gangguan ATHG dilengkapi rumusan Lemhannas (hambatan dari dalam, gangguan dari luar), salah ketik (AGHT → ATHG, Leminisme, Inflansi), dan indikator cinta tanah air ke-7 yang terpotong dihapus. Ditambahkan dari undang-undang: Pasal 9 ayat (2) UU 3/2002 (empat jalur keikutsertaan), Pasal 7 ayat (3) UU 23/2019 (lima nilai dasar), Pasal 7 UU 3/2002 (komponen utama/cadangan/pendukung). Soal 4 diberi catatan: pernyataan 2 juga indikator kemampuan awal, tetapi E tetap satu-satunya opsi yang semua nomornya benar. Semua subbab juga punya referensi video Google Drive dari pengguna.
- `materi/twk.json`: bab Integritas (poin 3 kisi-kisi, `integritas`) dari `materi/sumber/integritas.pdf`: 6 subbab (Makna Integritas, Aspek Inti, Aspek Etos Kerja, Aspek Sikap, Integritas ASN: BerAKHLAK, Trisula Antikorupsi dan Jenis Norma) dengan total 15 soal (`twk-int-01`–`15`, dibagi ke subbab sesuai nilai yang diuji; subbab terakhir tanpa soal), berreferensi PDF Google Drive dari pengguna (subbab BerAKHLAK juga UU 20/2023). Koreksi dari PDF sumber: "ketanggihan" → ketangguhan, kata kunci kerja keras yang tersalin dari nilai mandiri, nama Brigadir Royadin (bukan Royidin) dan akhir kisahnya yang terpotong, tagline Kolaboratif "sinergis" (bukan strategis) serta tagline BerAKHLAK resmi menggantikan versi instansi, sanksi norma kesusilaan (dari dalam diri, bukan hukum pidana), tahun pertemuan Kahin–Natsir (1946) tidak dicantumkan, dan Hatta menikah sekitar tiga bulan (18 November 1945), bukan dua bulan, setelah proklamasi. Kode perilaku BerAKHLAK ditandai sebagai contoh turunan instansi. Semua subbab juga punya referensi video Google Drive dari pengguna.
- `materi/twk.json`: bab 4.1 Pancasila (poin 4 kisi-kisi, `4-konsensus`; Sila ke-1 sampai ke-5). Yang sudah terisi: Sila ke-1 (16 blok, 7 soal, dari `materi/sumber/sila-1.pdf`), Sila ke-2 (17 blok, 6 soal, dari `materi/sumber/sila-2.pdf`), Sila ke-3 (16 blok, 6 soal, dari `materi/sumber/sila-3.pdf`), Sila ke-4 (16 blok, 6 soal, dari `materi/sumber/sila-4.pdf`), dan Sila ke-5 (16 blok, 5 soal). Bab Pancasila lengkap; semuanya punya referensi video YouTube dari pengguna. Dari `materi/sumber/pancasila.pdf` ditambahkan 3 subbab umum sebelum Sila ke-1 (Sejarah dan Rumusan Pancasila, Kedudukan dan Fungsi Pancasila, Nilai Pancasila dan Ideologi Terbuka) dan, di tiap sila, hanya bagian yang belum ada (pasal pelengkap dan hak asasi per sila, disisipkan sebelum Butir Pengamalan), agar tidak dobel dengan isi sila yang sudah ada. Soal dari PDF itu menjadi `twk-pcs-01`–`14` (soal 8 PDF dilewati karena sama dengan `twk-sila2-03`); subbab yang bertambah berreferensi PDF Google Drive dari pengguna. Koreksi: Pancasila disahkan PPKI (bukan BPUPKI), Pasal 2 ayat (1) memakai bunyi pasca-amandemen, Pasal 28E ayat (2) "berhak atas"; kunci soal "sifat imperatif" mengikuti pembahasan PDF (dasar negara sekaligus ideologi negara, bukan perjanjian luhur), opsi ganda "Pertama/Kesatu" diganti "Keempat", dan kalimat soal nilai dasar diperjelas. Tombol referensi mengikuti gaya sumbernya: YouTube (merah + thumbnail video), Google Drive (putih + logo Drive), lainnya netral.
- `materi/twk.json`: bab 4.2 UUD 1945 dan 4.3 Lembaga Negara (poin 4, `4-konsensus`) dari `materi/sumber/uud-1945-lembaga-negara.pdf`. UUD 1945: 5 subbab (Sejarah dan Pengertian UUD, Makna Pembukaan, Pokok Pikiran Pembukaan, Amandemen UUD 1945, Pasal-Pasal yang Sering Muncul) dengan 12 soal. Lembaga Negara: 5 subbab (Kedudukan dan Struktur, Presiden, MPR/DPR/DPD, MA/MK/KY, BPK) dengan 10 soal. Total 22 soal (`twk-uud-01`–`22`): 1–15 dari PDF, 16–22 buatan sendiri. Semua subbab berreferensi PDF dan video Google Drive dari pengguna. Koreksi dari PDF sumber dicatat di callout "Catatan koreksi": tanggal Perubahan III (9 November 2001) dan IV (10 Agustus 2002), Pasal 3 ayat (2), jumlah anggota MPR 2024–2029 (732, bukan 711), Pasal 33 lima ayat, Pasal 28H ayat (4), BPK (bukan HPK), DPD (bukan DPR dua kali), Pasal 11 ayat (2), Pasal 14 ayat (2), BPK Pasal 23E–23G; kunci soal 14 mengikuti pembahasannya (A, bukan C seperti tertulis di PDF).
- `materi/twk.json`: bab 4.4 NKRI dan 4.5 Bhinneka Tunggal Ika (poin 4, `4-konsensus`) dari `materi/sumber/nkri-bti.pdf`. NKRI: 4 subbab (Sejarah dan Pengertian NKRI, Wawasan Nusantara, Implementasi dan Tantangan Wawasan Nusantara, Paradigma Nasional) dengan 8 soal (`twk-nkri-01`–`08`). Bhinneka Tunggal Ika: 4 subbab (Makna, Sifat, Integrasi Nasional, Pendorong dan Penghambat Integrasi) dengan 7 soal (`twk-bti-01`–`07`). Semua subbab berreferensi PDF Google Drive dari pengguna (belum ada video). Koreksi dicatat di callout "Catatan koreksi": kutipan alinea 2 dan 4 Pembukaan serta Pasal 25A, bunyi Sumpah Pemuda, dasar NKRI tidak diubah (Pasal 37 ayat (5)), Jepang menyerah kepada Sekutu, unsur isi wawasan nusantara "aspirasi", asas keenam (kesetiaan) yang hilang, GBHN diganti perencanaan pembangunan nasional, dasar hukum semboyan (PP 66/1951, ditetapkan 17 Oktober 1951, berlaku sejak 17 Agustus 1950; bukan 18 Agustus 1950), enam agama (bukan lima), NII 7 Agustus 1949 (bukan 1946). Kunci soal wawasan nusantara mengikuti pembahasannya (D, bukan B), dan opsi E soal "kecuali" diganti karena di PDF opsi itu termasuk hal yang harus diwujudkan; soal tambahan tanpa nomor dan tanpa kunci di akhir PDF tidak dipakai.
- `materi/tiu.json`, `materi/tkp.json`: belum ada bab.
- `materi/gambar/pancasila/sila-1-bintang.webp`, `sila-2-rantai.webp`, `sila-3-beringin.webp`, `sila-4-banteng.webp`, `sila-5-padi-kapas.webp` (semua gambar situs WebP; hanya ikon/pratinjau tautan PNG/ICO); `materi/sumber/materi-cpns-2026.pdf`, `sila-1.pdf`, `sila-2.pdf`, `sila-3.pdf`, `sila-4.pdf`, `nasionalisme.pdf`, `bela-negara.pdf`, `integritas.pdf`, `uud-1945-lembaga-negara.pdf`, `nkri-bti.pdf`, `pancasila.pdf`.
- `materi/jadwal.json`: 27 kegiatan seleksi CPNS 2026 (25 November 2026 s.d. 22 Mei 2027), diketik dari tangkapan layar jadwal yang dikirim pengguna. Pelaksanaan SKD: 02 s.d. 21 Februari 2027.
- Jumlah soal per subtes (TWK 30, TIU 35, TKP 45) pasti; jumlah per topik kisi-kisi hanya perkiraan dan ditampilkan dengan tanda ±.
- Sumber isi: selain dari PDF kiriman, Claude boleh menulis materi dan soal sendiri sesuai kisi-kisi (dikonfirmasi 2026-12-02).
- Tidak ada soal resmi BKN, data nilai ambang batas, atau hasil tryout di repo. Soal buatan sendiri tidak boleh disebut soal asli atau bocoran.

## Product Principles

1. **HP dulu.** Setiap halaman harus nyaman dibaca dan dikerjakan di layar kecil dengan satu tangan; layar laptop adalah tambahan.
2. **Kisi-kisi adalah tulang punggung.** Setiap materi dan soal terpetakan ke topik kisi-kisi CPNS 2026, dan urutan bab mengikutinya.
3. **Isi di atas fitur.** Waktu dipakai untuk menambah dan merapikan materi, bukan membuat fitur baru, kecuali diminta.
4. **Akurat di atas banyak.** Materi boleh ditulis sendiri, tetapi fakta (Pancasila, UUD 1945, lembaga negara, dan sebagainya), kunci jawaban, dan skor TKP harus benar, dan pembahasan menjelaskan alasannya.
5. **Coba dulu, baru lihat jawaban.** Kunci dan pembahasan tetap tersembunyi sampai dibuka sendiri.
