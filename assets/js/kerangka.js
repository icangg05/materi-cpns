// Kerangka muat (skeleton). Dimuat sinkron di akhir <body>, sebelum modul halaman berjalan.
// 1) Bila tampilan yang sama pernah dibuka di perangkat ini, pasang salinan kerangkanya
//    (dibuat simpanKerangka() di core.js dari hasil render asli) → tata letaknya persis sama.
// 2) Bila belum, pakai kerangka bawaan: beranda di index.html, subtes di bawah ini.
//    Kerangka bawaan meniru markup subtes.js; ubah bersama bila tampilannya berubah.
(function () {
  'use strict';

  var item = {};
  try {
    var data = JSON.parse(localStorage.getItem('cpns2026.kerangka'));
    if (data && data.v === 6 && data.item) item = data.item; // = VERSI_KERANGKA di core.js
  } catch (e) {}

  function pasang(snap) {
    Object.keys(snap.isi || {}).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.innerHTML = snap.isi[id];
    });
    var x = snap.x || {};
    if (x.tanpaSidebar) {
      var t = document.getElementById('tata-letak');
      if (t) t.classList.remove('lg:grid');
    }
  }

  var halaman = document.body.getAttribute('data-halaman');

  if (halaman === 'beranda') {
    if (item.beranda) pasang(item.beranda);
    return;
  }
  if (halaman !== 'subtes') return;

  var id = (new URLSearchParams(location.search).get('id') || '').toLowerCase();
  var hash = '';
  try {
    hash = decodeURIComponent(location.hash.slice(1));
  } catch (e) {}
  var subbab = hash.indexOf('/') > 0;
  var awalan = 'subtes:' + id + '#';
  var snap = item[awalan + (subbab ? hash : 'ringkasan')];
  var pinjam = false;
  if (!snap) {
    // Tampilan sejenis (ringkasan / subbab) dari subtes yang sama, yang paling baru
    var terbaik = null;
    Object.keys(item).forEach(function (k) {
      if (k.indexOf(awalan) !== 0 || (k.indexOf('/') > 0) !== subbab) return;
      if (!terbaik || item[k].t > item[terbaik].t) terbaik = k;
    });
    if (terbaik) {
      snap = item[terbaik];
      pinjam = true;
    }
  }
  if (snap) {
    pasang(snap);
    // Salinan pinjaman dari subbab lain: isinya (gambar, tabel, kutipan) belum tentu mirip, jadi
    // bagian materi diganti paragraf umum. Header dan daftar materi tetap dari salinan.
    var materi = pinjam && subbab && document.querySelector('#isi .materi');
    if (materi) {
      var par = '<p class="my-3 max-w-baca font-baca leading-relaxed"><span class="sk">Materi sedang dimuat, isi paragraf ini akan segera diganti dengan rangkuman yang sebenarnya.</span></p>';
      materi.innerHTML = '<h2 class="mb-4 mt-0 flex items-center gap-3 text-xl font-extrabold tracking-tight sm:text-2xl"><span class="sk-kotak h-6 w-1.5 shrink-0 rounded"></span><span class="sk">Judul bagian materi</span></h2>' + par + par + par;
    }
    return;
  }

  // ---------- Kerangka bawaan halaman subtes ----------
  var KODE = id.toUpperCase() || 'TWK';
  // Ringkasan data dari kunjungan beranda (bila ada): ada materi atau belum, nama, jumlah topik
  var info = (item.beranda && item.beranda.x && item.beranda.x.subtes && item.beranda.x.subtes[id]) || null;
  var adaBab = info ? info.bab : true;
  var NAMA = (info && info.nama) || 'Tes Wawasan Kebangsaan';
  var TOTAL = (info && info.total) || 30;
  var TOPIK = (info && info.topik) || 5;
  var bagian = hash.split('/');
  var label = function (s) {
    s = String(s || '').replace(/-/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var sk = function (t) { return '<span class="sk">' + esc(t) + '</span>'; };
  var A = ' inert aria-hidden="true"';
  var ikon = function (cls) { return '<span class="block shrink-0 ' + cls + '"></span>'; };
  var kisiTombol = function (cls) {
    if (!adaBab) return '';
    return '<span class="sk-kotak inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded px-4 py-2 text-sm font-bold ' + cls + '">' + ikon('h-4 w-4') + ' Kisi-Kisi</span>';
  };
  var crumb = function (teks, cls, pemisah) {
    return '<li class="' + cls + ' items-center gap-1.5">' + (pemisah || '') + '<span class="-my-1.5 inline-flex min-h-[44px] items-center">' + sk(teks) + '</span></li>';
  };
  var chev = ikon('h-3.5 w-3.5');

  var pita, isi;
  if (subbab) {
    pita =
      '<div class="kerangka kerangka-abu kerangka-gelap mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6"' + A + '>' +
        '<ol class="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">' +
          crumb('Beranda', 'hidden sm:flex') +
          crumb(KODE, 'flex', '<span class="hidden sm:inline">' + chev + '</span>') +
          crumb(label(bagian[0]), 'flex', chev) +
          crumb(label(bagian[1]), 'hidden sm:flex', chev) +
        '</ol>' + kisiTombol('px-3') +
      '</div>';
    var chip = function (t, extra, cls) {
      return '<span class="sk-kotak inline-flex min-h-[44px] items-center rounded py-1 text-sm font-bold ' + cls + '">' + (extra || '') + esc(t) + '</span>';
    };
    var p = function (t) { return '<p class="my-3 max-w-baca font-baca leading-relaxed">' + sk(t) + '</p>'; };
    var h2 = function (t, cls) {
      return '<h2 class="mb-4 ' + (cls || 'mt-12') + ' flex items-center gap-3 text-xl font-extrabold tracking-tight sm:text-2xl"><span class="sk-kotak h-6 w-1.5 shrink-0 rounded"></span>' + sk(t) + '</h2>';
    };
    isi =
      '<article class="kerangka kerangka-abu"' + A + '>' +
        '<header class="mb-8 border-b border-slate-200 pb-6">' +
          '<h1 class="text-[1.575rem] font-extrabold leading-tight tracking-tight sm:text-4xl">' + sk(label(bagian[1])) + '</h1>' +
          '<p class="mt-2 text-lg leading-snug">' + sk('Ketuhanan Yang Maha Esa') + '</p>' +
          '<p class="mt-2 text-sm">' + sk('Lambang: Bintang') + '</p>' +
          '<div class="mt-4 flex flex-wrap gap-2">' +
            '<span class="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-white px-3 py-1 text-sm font-semibold ring-1 ring-slate-200">' + ikon('h-4 w-4') + sk('Kisi-kisi poin 4 · 4 konsensus kebangsaan') + '</span>' +
            chip('Tonton di YouTube', ikon('h-4 w-[1.4rem]'), 'gap-2 px-3.5') + chip('7 latihan soal', ikon('h-4 w-4'), 'gap-1.5 px-3') +
          '</div>' +
        '</header>' +
        '<div class="materi">' +
          h2('Makna Filosofis Sila Pertama', 'mt-0') +
          '<div class="sk-latar my-5 rounded border px-5 py-3 font-baca text-lg font-semibold italic">' + sk('“Ketuhanan Yang Maha Esa”') + '</div>' +
          '<div class="my-6 grid gap-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start">' +
            '<figure class="mx-auto w-36 sm:w-full"><div class="rounded border border-slate-200 bg-white p-3 shadow-sm"><span class="sk-kotak block aspect-[273/300] w-full rounded"></span></div><figcaption class="mt-2 text-center text-xs font-medium">' + sk('Lambang bintang emas') + '</figcaption></figure>' +
            '<div class="min-w-0">' +
              '<p class="mb-3 max-w-baca font-baca leading-relaxed">' + sk('Sila pertama dilambangkan dengan Bintang Emas dengan latar belakang hitam. Lambang ini bukan sekadar hiasan, melainkan memiliki makna mendalam sebagai berikut:') + '</p>' +
              p('Cahaya Kerohanian: Bintang menggambarkan cahaya kerohanian bagi setiap manusia, sebagai penuntun hidup.') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
  } else {
    pita =
      '<div class="kerangka kerangka-abu kerangka-gelap mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6"' + A + '>' +
        '<ol class="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">' + crumb('Beranda', 'flex') + crumb(KODE, 'flex', chev) + '</ol>' +
        '<div class="mt-3 flex items-center justify-between gap-3">' +
          '<div class="flex min-w-0 items-center gap-3">' +
            '<span class="sk-kotak grid h-12 w-12 shrink-0 rounded"></span>' +
            '<div class="min-w-0"><p class="text-lg font-extrabold leading-tight sm:text-xl">' + sk(NAMA) + '</p><p class="text-sm">' + sk(TOTAL + ' soal di ujian · ' + TOPIK + ' poin kisi-kisi') + '</p></div>' +
          '</div>' + kisiTombol('hidden sm:inline-flex') +
        '</div>' + kisiTombol('mt-4 flex w-full sm:hidden') +
      '</div>';
    var baris = function (judul, sub, soal) {
      return '<li><div class="flex min-h-[56px] items-center gap-3 px-4 py-2.5 sm:px-5"><div class="min-w-0 flex-1"><p class="font-semibold">' + sk(judul) + '</p><p class="line-clamp-2 text-sm leading-snug">' + sk(sub) + '</p></div>' +
        (soal ? '<span class="shrink-0 text-xs">' + sk(soal + ' soal') + '</span>' + ikon('h-4 w-4') : soal === 0 ? ikon('h-4 w-4') : '<span class="shrink-0 text-xs">' + sk('Segera hadir') + '</span>') +
        '</div></li>';
    };
    // Kartu bab bernomor (mis. 4.1) di bawah bagian poin kisi-kisinya.
    // judul null = poin tunggal (satu bab bernama sama dengan poinnya): kartu langsung dibuka deskripsi.
    var babSk = function (judul, desk, isiBaris) {
      return '<section class="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">' +
        (judul
          ? '<div class="flex items-start gap-4 border-b border-slate-100 p-4 sm:p-5"><span class="sk-kotak grid h-10 min-w-10 shrink-0 rounded"></span><div class="min-w-0"><h3 class="text-lg font-bold leading-snug">' + sk(judul) + '</h3><p class="mt-0.5 text-[13.5px]">' + sk(desk) + '</p></div></div>'
          : '<p class="border-b border-slate-100 px-4 py-3.5 text-[13.5px] sm:px-5">' + sk(desk) + '</p>') +
        '<ul class="divide-y divide-slate-100">' + isiBaris + '</ul>' +
      '</section>';
    };
    // Bagian satu poin kisi-kisi: nomor, nama, perkiraan soal + bentuk soal; tanpa kartu = Segera hadir
    var poinSk = function (nama, meta, kartu) {
      return '<section><div class="flex items-start gap-3"><span class="sk-kotak grid h-8 w-8 shrink-0 rounded"></span>' +
        '<div class="min-w-0 flex-1"><h2 class="text-xl font-extrabold leading-8 tracking-tight">' + sk(nama) + '</h2><p class="text-sm leading-snug">' + sk(meta) + '</p></div>' +
        (kartu ? '' : '<span class="sk-kotak mt-1 shrink-0 rounded px-2.5 py-1 text-xs font-semibold">Segera hadir</span>') + '</div>' +
        (kartu ? '<div class="mt-4 space-y-4 sm:ml-11">' + kartu + '</div>' : '') +
      '</section>';
    };
    // Subtes tanpa materi: kisi-kisi berupa daftar poin bernomor (renderKisiSubtes)
    var barisKisi = '';
    for (var j = 0; j < TOPIK; j++) {
      barisKisi += '<li class="flex items-start gap-3 px-3 py-3 sm:px-4"><span class="sk-kotak grid h-7 w-7 shrink-0 rounded"></span><span class="min-w-0 flex-1"><span class="block font-semibold leading-snug">' + sk('Topik kisi-kisi ' + (j + 1)) + '</span><span class="mt-0.5 block text-sm leading-snug">' + sk('Bentuk soal topik ini') + '</span></span><span class="shrink-0 pt-px font-bold tabular-nums">' + sk('±4') + '</span><span class="w-5 shrink-0"></span></li>';
    }
    var tanpaBab =
      '<section>' +
        '<div class="rounded border border-slate-200 bg-white px-4 py-4 sm:px-5"><h2 class="flex items-center gap-2 text-lg font-bold">' + ikon('h-5 w-5') + sk('Materi ' + KODE + ' sedang disiapkan') + '</h2><p class="mt-1">' + sk('Rangkuman dan latihan soal ditambahkan bertahap. Sementara itu, ini cakupan kisi-kisinya:') + '</p></div>' +
        '<div class="mt-4 overflow-hidden rounded border border-slate-200 bg-white">' +
          '<div class="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold sm:px-4"><span class="flex-1">' + sk('Poin kisi-kisi ' + KODE) + '</span>' + sk('Perkiraan') + '<span class="w-5 shrink-0"></span></div>' +
          '<ol class="divide-y divide-slate-100">' + barisKisi + '</ol>' +
          '<div class="flex items-center gap-3 border-t border-slate-200 bg-slate-50 px-3 py-2.5 font-bold sm:px-4"><span class="flex-1">' + sk('Jumlah') + '</span>' + sk(String(TOTAL)) + '<span class="w-5 shrink-0"></span></div>' +
        '</div>' +
      '</section>';
    var denganBab =
      '<p class="mb-8 max-w-baca text-sm leading-relaxed">' + sk('Materi disusun mengikuti 5 poin kisi-kisi TWK. Nomor materi menunjukkan poinnya: 4.1 Pancasila adalah materi pertama poin 4 (4 konsensus kebangsaan). Poin yang materinya hanya satu bab langsung berisi subbab, tanpa nomor tambahan.') + '</p>' +
      '<div class="space-y-10">' +
        poinSk('Nasionalisme', '±6 soal di ujian · Bentuk soal: Studi kasus implementasi tantangan era digital',
          babSk(null, 'Sejarah perkembangan nasionalisme Indonesia, makna dan prinsipnya, identitas nasional, serta sikap nasionalisme beserta latihan soalnya.',
            baris('Masa Pergerakan', 'Lahirnya nasionalisme Indonesia, organisasi pergerakan, dan Sumpah Pemuda', 2) + baris('Kemerdekaan hingga Reformasi', 'Corak nasionalisme pada awal kemerdekaan, Orde Lama, Orde Baru, dan Reformasi', 3) +
            baris('Arti Nasionalisme', 'Makna, faktor pendorong, tujuan, dan nasionalisme Pancasila', 2) + baris('Bentuk dan Pilar Nasionalisme', 'Jenis-jenis dan prinsip-prinsip nasionalisme', 2) +
            baris('Identitas Nasional', 'Pengertian, jenis, fungsi, dan unsur identitas nasional', 2) + baris('Sikap Nasionalisme', 'Perilaku nasionalisme dan sikap yang bertentangan dengannya', 4))) +
        poinSk('Bela Negara', '±5 soal di ujian · Bentuk soal: Sikap dasar bela negara',
          babSk(null, 'Makna dan landasan hukum bela negara, lima nilai dasarnya, spektrum bela negara, pertahanan negara, serta ketahanan nasional dan ATHG beserta latihan soalnya.',
            baris('Makna dan Landasan Hukum', 'Pengertian bela negara, dasar hukumnya, serta tujuan, fungsi, dan jalur keikutsertaan warga negara', 2) + baris('Nilai Dasar Bela Negara', 'Lima nilai dasar menurut UU No. 23 Tahun 2019 beserta indikator sikap dan perilakunya', 3) +
            baris('Spektrum dan Wujud Bela Negara', 'Bela negara lunak dan keras, bedanya dengan nasionalisme, cinta tanah air, dan patriotisme, serta contoh sehari-hari', 4) + baris('Pertahanan Negara', 'Pasal 30 UUD 1945, sistem pertahanan semesta, tujuan, fungsi, ciri, dan komponennya', 3) +
            baris('Ketahanan Nasional dan ATHG', 'Kewaspadaan nasional, Astagatra, serta ancaman, tantangan, hambatan, dan gangguan di setiap bidang', 3))) +
        poinSk('Integritas', '±6 soal di ujian · Bentuk soal: 9 nilai antikorupsi, sikap teladan pahlawan',
          babSk(null, 'Makna integritas, sembilan nilai antikorupsi KPK dalam aspek inti, etos kerja, dan sikap, nilai dasar ASN BerAKHLAK, serta trisula antikorupsi dan jenis norma beserta latihan soalnya.',
            baris('Makna Integritas', 'Tujuan tes integritas, pengertian menurut KPK, manfaat, dan sembilan nilai antikorupsi', 2) + baris('Aspek Inti: Jujur, Disiplin, Tanggung Jawab', 'Tiga nilai dasar pribadi berintegritas: indikator, kata kunci, dan teladannya', 5) +
            baris('Aspek Etos Kerja: Kerja Keras, Mandiri, Sederhana', 'Cara bekerja dan menjalani hidup yang menjauhkan diri dari korupsi', 3) + baris('Aspek Sikap: Adil, Berani, Peduli', 'Cara orang berintegritas bersikap terhadap orang lain dan keadaan sekitarnya', 3) +
            baris('Integritas ASN: BerAKHLAK', 'Tujuh nilai dasar ASN, panduan perilakunya, dan contoh kode perilaku', 2) + baris('Trisula Antikorupsi dan Jenis Norma', 'Tiga strategi pemberantasan korupsi KPK dan empat norma dalam masyarakat', 0))) +
        poinSk('4 konsensus kebangsaan', '±8 soal di ujian · Bentuk soal: Implementasi Pancasila & UUD, lembaga negara, NKRI, Bhinneka Tunggal Ika',
          babSk('Pancasila', 'Makna, pengamalan, dan hubungan antarsila Pancasila beserta latihan soalnya.',
            baris('Sila ke-1', 'Ketuhanan Yang Maha Esa', 7) + baris('Sila ke-2', 'Kemanusiaan yang Adil dan Beradab', 6) + baris('Sila ke-3', 'Persatuan Indonesia', 6) +
            baris('Sila ke-4', 'Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan', 6) + baris('Sila ke-5', 'Keadilan Sosial bagi Seluruh Rakyat Indonesia', 5))) +
        poinSk('Bahasa Indonesia', '±5 soal di ujian · Bentuk soal: Ide pokok, kesimpulan, kalimat efektif') +
      '</div>';
    isi =
      '<div class="kerangka kerangka-abu"' + A + '>' +
        '<header class="mb-8">' +
          '<h1 class="text-[1.575rem] font-extrabold leading-tight tracking-tight sm:text-4xl">' + sk('Materi ' + KODE) + '</h1>' +
          '<p class="mt-2 max-w-baca leading-relaxed">' + sk((info && info.desk) || 'Mengukur pemahaman nasionalisme, bela negara, integritas, empat konsensus kebangsaan, dan Bahasa Indonesia.') + '</p>' +
          (adaBab ? '<p class="mt-3 text-sm leading-relaxed">' + sk('4 dari 5 poin kisi-kisi terisi · 22 subbab · 75 latihan soal') + '</p>' : '') +
          (adaBab ? '<span class="sk-kotak mt-5 inline-flex min-h-[44px] items-center gap-2 rounded px-4 py-2 text-sm font-bold">Materi pertama ' + ikon('h-4 w-4') + '</span>' : '') +
        '</header>' +
        (adaBab ? denganBab : '<div class="space-y-6">' + tanpaBab + '</div>') +
      '</div>';
  }

  // Daftar materi (sidebar, mulai lg): dikelompokkan per poin kisi-kisi, dipisah garis horizontal,
  // subbab menjorok sejajar nama bab. Bab tertutup, kecuali bab yang sedang dibaca.
  var ubin = '<span class="sk-kotak grid h-6 w-6 shrink-0 rounded"></span>';
  var labelPoin = function (nama, ada) {
    return '<p class="flex min-h-[44px] items-center gap-2 px-3 py-2 font-bold leading-snug">' + ubin + '<span class="min-w-0 flex-1">' + sk(nama) + '</span>' +
      (ada ? '' : '<span class="shrink-0 text-xs font-normal">' + sk('Segera hadir') + '</span>') + '</p>';
  };
  // poin null = poin tunggal: baris babnya memakai ubin nomor poin; selain itu kode "4.1" di depan
  var grupToc = function (poin, babId, kode, judul, daftar) {
    var buka = subbab && bagian[0] === babId;
    var baris = '';
    if (buka) {
      daftar.forEach(function (d) {
        baris += '<li><div class="' + (d[0] === bagian[1] ? 'sk-kotak ' : '') + 'flex min-h-[44px] items-center justify-between gap-3 rounded px-3 py-2 leading-snug"><span class="min-w-0">' + sk(d[1]) + '</span>' +
          (d[2] ? '<span class="shrink-0 text-xs">' + sk(d[2] + ' soal') + '</span>' : '') + '</div></li>';
      });
    }
    var bab =
      '<div class="flex min-h-[44px] items-center gap-2 rounded px-3 py-2 font-bold leading-snug">' + (poin ? '<span class="min-w-6 shrink-0 text-xs">' + sk(kode) + '</span>' : ubin) + '<span class="min-w-0 flex-1">' + sk(judul) + '</span><span class="shrink-0 text-xs font-normal">' + sk(daftar.length + ' subbab') + '</span>' + ikon('h-4 w-4') + '</div>' +
      (buka ? '<ul class="mt-0.5 space-y-0.5 pb-1 pl-8">' + baris + '</ul>' : '');
    return poin ? '<div class="py-1.5">' + labelPoin(poin, true) + '<div class="space-y-0.5 pl-8">' + bab + '</div></div>' : '<div class="py-1.5">' + bab + '</div>';
  };
  var poinKosong = function (nama) { return '<div class="py-1.5">' + labelPoin(nama, false) + '</div>'; };
  var tocBab =
    grupToc(null, 'nasionalisme', '', 'Nasionalisme', [['masa-pergerakan', 'Masa Pergerakan', 2], ['kemerdekaan-hingga-reformasi', 'Kemerdekaan hingga Reformasi', 3], ['arti-nasionalisme', 'Arti Nasionalisme', 2], ['bentuk-dan-pilar', 'Bentuk dan Pilar Nasionalisme', 2], ['identitas-nasional', 'Identitas Nasional', 2], ['sikap-nasionalisme', 'Sikap Nasionalisme', 4]]) +
    grupToc(null, 'bela-negara', '', 'Bela Negara', [['makna-dan-landasan', 'Makna dan Landasan Hukum', 2], ['nilai-dasar', 'Nilai Dasar Bela Negara', 3], ['spektrum-bela-negara', 'Spektrum dan Wujud Bela Negara', 4], ['pertahanan-negara', 'Pertahanan Negara', 3], ['ketahanan-nasional', 'Ketahanan Nasional dan ATHG', 3]]) +
    grupToc(null, 'integritas', '', 'Integritas', [['makna-integritas', 'Makna Integritas', 2], ['aspek-inti', 'Aspek Inti: Jujur, Disiplin, Tanggung Jawab', 5], ['aspek-etos-kerja', 'Aspek Etos Kerja: Kerja Keras, Mandiri, Sederhana', 3], ['aspek-sikap', 'Aspek Sikap: Adil, Berani, Peduli', 3], ['integritas-asn', 'Integritas ASN: BerAKHLAK', 2], ['trisula-dan-norma', 'Trisula Antikorupsi dan Jenis Norma', 0]]) +
    grupToc('4 konsensus kebangsaan', 'pancasila', '4.1', 'Pancasila', [['sila-1', 'Sila ke-1', 7], ['sila-2', 'Sila ke-2', 6], ['sila-3', 'Sila ke-3', 6], ['sila-4', 'Sila ke-4', 6], ['sila-5', 'Sila ke-5', 5]]) +
    poinKosong('Bahasa Indonesia');
  var sidebar =
    '<div class="kerangka kerangka-abu sticky top-24 pb-6 pr-1"' + A + '>' +
      '<div class="divide-y divide-slate-200 text-[13.5px]">' +
        '<div class="pb-1.5"><div class="' + (subbab ? '' : 'sk-kotak ') + 'flex min-h-[44px] items-center gap-2 rounded px-3 py-2 font-semibold"><span class="grid w-6 shrink-0 place-items-center">' + ikon('h-4 w-4') + '</span>' + sk('Ringkasan ' + KODE) + '</div></div>' +
        tocBab +
      '</div>' +
    '</div>';

  var elPita = document.getElementById('pita');
  var elIsi = document.getElementById('isi');
  var elSidebar = document.getElementById('sidebar');
  if (elPita) elPita.innerHTML = pita;
  if (elIsi) elIsi.innerHTML = isi;
  if (elSidebar && adaBab) elSidebar.innerHTML = sidebar;
  if (!adaBab) {
    var tl = document.getElementById('tata-letak');
    if (tl) tl.classList.remove('lg:grid');
  }
})();
