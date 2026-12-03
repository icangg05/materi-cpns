# Materi SKD CPNS 2026

Website statis berisi kisi-kisi dan rangkuman materi SKD CPNS 2026 (TWK, TIU, TKP) beserta latihan soal. Stack: HTML + Tailwind CDN + vanilla JS, data di JSON.

## Menjalankan

Data dimuat lewat `fetch()`, jadi situs harus dibuka lewat server lokal (bukan `file://`):

```bash
python3 -m http.server 8000
# buka http://localhost:8000
```

Bisa juga memakai ekstensi **Live Server** di VS Code.

## Akses masuk

Hanya nama terdaftar yang bisa masuk. Salah 3x → dikunci 60 detik. Centang **Ingat saya** agar tidak perlu masuk lagi selama 3 hari.
Menambah nama: jalankan `cpnsAuth.hash('nama')` di console browser, lalu tempel hasilnya ke `TERDAFTAR` di `assets/js/auth.js`.

> Ini pengaman sisi klien (penghalang ringan), bukan keamanan sungguhan: file JSON tetap bisa dibuka langsung lewat URL-nya.

## Struktur

Kode situs dan isi materi dipisah: semua materi ada di folder `materi/`.

```
index.html               Beranda: kisi-kisi + pilih subtes
subtes.html              Halaman materi (?id=twk|tiu|tkp)
assets/                  Kode situs: css/ dan js/ (auth, core, blocks, home, subtes, tailwind.config)
materi/
├── kisi-kisi.json       Daftar subtes & topik kisi-kisi
├── jadwal.json          Jadwal seleksi CPNS (modal + hitung mundur SKD di beranda)
├── twk.json, tiu.json, tkp.json   Materi per subtes: bab → subbab → konten + soal
├── gambar/              Gambar yang dipakai di materi
└── sumber/              File sumber asli (PDF), tidak ditampilkan di situs
```

## Menambah materi

Materi disusun mengikuti kisi-kisi. Setiap bab di `materi/<subtes>.json` wajib punya `topik` berisi `id` poin kisi-kisi di `materi/kisi-kisi.json`. Nomor bab dihitung otomatis menjadi `<nomor poin>.<urutan bab di poin itu>`, misalnya Pancasila (`"topik": "4-konsensus"`) menjadi **4.1**. Jangan menulis nomor bab sendiri. Untuk menambah bab UUD 1945, cukup tulis `"topik": "4-konsensus"` dan letakkan setelah Pancasila; nomornya otomatis 4.2. Bab yang `topik`-nya tidak cocok tampil di "Materi lainnya".

Pengecualian: jika satu poin hanya berisi **satu bab yang judulnya sama dengan nama poin** (mis. bab "Nasionalisme" di poin Nasionalisme), bab itu tidak diberi nomor dan subbabnya langsung tampil di bawah poin, tanpa baris "1.1 Nasionalisme" yang hanya mengulang nama poin. Begitu poin itu mendapat bab kedua, semua babnya kembali bernomor (`1.1`, `1.2`). Aturannya ada di `strukturKisi()` di `assets/js/core.js`.

```json
{ "id": "pancasila", "judul": "Pancasila", "deskripsi": "…", "topik": "4-konsensus", "subbab": [ … ] }
```

Ringkasan subtes, daftar materi, dan modal kisi-kisi dikelompokkan per poin kisi-kisi. Poin yang belum punya bab tampil "Segera hadir". Di modal kisi-kisi, setiap poin yang sudah punya materi bisa dibuka untuk melihat daftar isinya. Tautan `subtes.html?id=twk#poin-4-konsensus` langsung menuju bagian poin itu di ringkasan.

Tambahkan subbab di `materi/<subtes>.json`. Gambar taruh di `materi/gambar/` (path `src`: `materi/gambar/...`). Jika `konten` dan `soal` kosong, subbab otomatis diberi label "Segera hadir".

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

Tipe blok lain: `quote`, `image` (`src`, `alt`, `caption`, `width`, `height`), `media` (gambar + `content` di sampingnya). Untuk soal TKP, ganti `jawaban` dengan `"skor": { "A": 5, "B": 4, … }`.

**Gambar materi pakai WebP** di `materi/gambar/<bab>/`. Isi `width` dan `height` dengan ukuran asli gambar (piksel), supaya ruangnya sudah disiapkan sebelum gambar termuat dan teks di bawahnya tidak melompat. Konversi dari PNG/JPG, misalnya: `python3 -c "from PIL import Image; Image.open('a.png').convert('RGB').save('a.webp', quality=90, method=6)"`.

Pengecualian format: `og-image.png`, `apple-touch-icon.png`, ikon `site.webmanifest`, dan `favicon.ico` tetap PNG/ICO karena WhatsApp, iPhone, dan Android memerlukannya.

`referensi` (opsional) tampil sebagai bagian **Referensi Materi** di akhir materi. Sumbernya dikenali otomatis dari URL: tautan YouTube tampil dengan thumbnail video dan tombol merah **Tonton di YouTube**, tautan Google Drive/Docs dengan logo Drive dan tombol **Buka di Google Drive** (jenisnya, misalnya folder atau file, ikut terbaca). Tautan lain tampil netral. Tombol cepat di bawah judul subbab dibuat untuk tautan YouTube dan Drive pertama.

Latihan soal ditampilkan satu per satu dengan deret nomor soal dan tombol Sebelumnya/Berikutnya. Saat dicetak, semua soal tampil berurutan.

## Kerangka muat (skeleton)

Selama data dimuat, halaman menampilkan kerangka dengan tata letak yang sama dengan tampilan akhir:

- Setiap kali sebuah tampilan selesai dirender, salinannya disimpan sebagai kerangka (`simpanKerangka()` di `assets/js/core.js`, maksimal 12 tampilan di `localStorage`). Teks diganti balok abu-abu, warna dinetralkan, dan tidak bisa disentuh.
- `assets/js/kerangka.js` memasang salinan itu saat tampilan yang sama dibuka lagi. Bila belum ada salinan (kunjungan pertama), dipakai kerangka bawaan: beranda di `index.html`, halaman subtes di `kerangka.js`. Kerangka bawaan meniru markup `home.js`/`subtes.js` dan data saat ini; sesuaikan bila tampilannya berubah.
- Kerangka dihapus saat pengguna keluar (berisi nama pengguna di header).
- Bila markup tampilan berubah besar, naikkan `VERSI_KERANGKA` di `core.js` dan angka yang sama di `kerangka.js`, supaya salinan lama tidak dipakai.

## Font

Urbanist untuk antarmuka dan judul, Atkinson Hyperlegible Next untuk teks bacaan materi. Keduanya variable font yang di-host sendiri di `assets/fonts/` (`@font-face` di `assets/css/styles.css`, nama keluarga di `assets/js/tailwind.config.js`).

## Jadwal CPNS

`materi/jadwal.json` berisi daftar kegiatan (`no`, `nama`, `mulai`, `selesai` dalam format `YYYY-MM-DD`) dan `skd` = nomor kegiatan pelaksanaan SKD. Beranda menghitung mundur ke tanggal `mulai` kegiatan itu, dan status "Berlangsung" dihitung otomatis dari tanggal hari ini. Jika jadwal resmi berubah, cukup ubah tanggalnya di file ini.

## Pratinjau tautan & ikon

Saat tautan dibagikan (WhatsApp, Telegram, dll.), pratinjaunya diambil dari tag Open Graph di `<head>` `index.html` dan `subtes.html`:

- `assets/img/og-image.png` (1200×630): logo header di atas latar biru batik. Bisa diganti PNG lain berukuran sama.
- URL gambar dan halaman ditulis absolut ke `https://materi-skd.vercel.app/`. Jika domain berubah, ganti di kedua file HTML.
- Ikon: `favicon.ico` dan `assets/img/logo-pns.svg` (tab browser), `apple-touch-icon.png` (layar utama iPhone), `site.webmanifest` + `assets/img/ikon-*.png` (layar utama Android).

WhatsApp menyimpan pratinjau lama cukup lama. Untuk memaksa pratinjau baru, bagikan tautan dengan tambahan seperti `https://materi-skd.vercel.app/?v=2`.

