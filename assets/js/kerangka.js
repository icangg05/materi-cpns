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
    if (data && data.v === 1 && data.item) item = data.item;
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
  if (!snap) {
    // Tampilan sejenis (ringkasan / subbab) dari subtes yang sama, yang paling baru
    var terbaik = null;
    Object.keys(item).forEach(function (k) {
      if (k.indexOf(awalan) !== 0 || (k.indexOf('/') > 0) !== subbab) return;
      if (!terbaik || item[k].t > item[terbaik].t) terbaik = k;
    });
    if (terbaik) snap = item[terbaik];
  }
  if (snap) {
    pasang(snap);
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
    return '<li class="' + cls + ' items-center gap-1.5">' + (pemisah || '') + '<span class="inline-flex min-h-[32px] items-center">' + sk(teks) + '</span></li>';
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
          crumb(label(bagian[1]), 'flex', chev) +
        '</ol>' + kisiTombol('px-3') +
      '</div>';
    var chipPutih = function (t) {
      return '<span class="inline-flex items-center gap-1.5 rounded bg-white px-3 py-1 text-sm font-semibold ring-1 ring-slate-200">' + sk(t) + '</span>';
    };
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
          '<div class="mt-4 flex flex-wrap gap-2">' +
            chipPutih('Lambang: Bintang') + chip('Tonton di YouTube', ikon('h-4 w-[1.4rem]'), 'gap-2 px-3.5') + chip('7 latihan soal', ikon('h-4 w-4'), 'gap-1.5 px-3') +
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
            '<div class="min-w-0"><p class="text-lg font-extrabold leading-tight sm:text-xl">' + sk(NAMA) + '</p><p class="text-sm">' + sk(TOTAL + ' soal di ujian · ' + TOPIK + ' topik') + '</p></div>' +
          '</div>' + kisiTombol('hidden sm:inline-flex') +
        '</div>' + kisiTombol('mt-4 flex w-full sm:hidden') +
      '</div>';
    var chipR = function (t) { return '<span class="inline-flex items-center rounded bg-white px-3 py-1 text-sm font-semibold ring-1 ring-slate-200">' + sk(t) + '</span>'; };
    var baris = function (judul, sub, soal) {
      return '<li><div class="flex min-h-[56px] items-center gap-3 px-4 py-2.5 sm:px-5"><div class="min-w-0 flex-1"><p class="font-semibold">' + sk(judul) + '</p><p class="truncate text-sm">' + sk(sub) + '</p></div>' +
        (soal ? '<span class="sk-kotak shrink-0 rounded px-2.5 py-1 text-xs font-bold">' + soal + ' soal</span>' + ikon('h-4 w-4') : '<span class="sk-kotak shrink-0 rounded px-2.5 py-1 text-xs font-semibold">Segera hadir</span>') +
        '</div></li>';
    };
    var barisKisi = '';
    for (var j = 0; j < TOPIK; j++) {
      barisKisi += '<tr class="align-baseline"><td class="py-2.5 pl-3 pr-2 sm:pl-4"><span class="font-semibold">' + sk('Topik kisi-kisi ' + (j + 1)) + '</span><span class="mt-0.5 block text-sm leading-snug md:hidden">' + sk('Bentuk soal topik ini') + '</span></td><td class="hidden py-2.5 pr-2 text-sm leading-snug md:table-cell">' + sk('Bentuk soal topik ini') + '</td><td class="py-2.5 pl-2 pr-3 text-right font-bold tabular-nums sm:pr-4">' + sk('±4') + '</td></tr>';
    }
    var tanpaBab =
      '<section>' +
        '<div class="rounded border border-slate-200 bg-white px-4 py-4 sm:px-5"><h2 class="flex items-center gap-2 text-lg font-bold">' + ikon('h-5 w-5') + sk('Materi ' + KODE + ' sedang disiapkan') + '</h2><p class="mt-1">' + sk('Rangkuman dan latihan soal ditambahkan bertahap. Sementara itu, ini cakupan kisi-kisinya:') + '</p></div>' +
        '<div class="mt-4 overflow-hidden rounded border border-slate-200 bg-white"><table class="w-full text-left">' +
          '<thead class="border-b border-slate-200 bg-slate-50 text-sm"><tr><th class="py-2 pl-3 pr-2 font-semibold sm:pl-4 md:w-[38%]">' + sk('Topik') + '</th><th class="hidden py-2 pr-2 font-semibold md:table-cell">' + sk('Bentuk soal') + '</th><th class="w-px whitespace-nowrap py-2 pl-2 pr-3 text-right font-semibold sm:pr-4">' + sk('Perkiraan') + '</th></tr></thead>' +
          '<tbody class="divide-y divide-slate-100">' + barisKisi + '</tbody>' +
          '<tfoot class="border-t border-slate-200 bg-slate-50 font-bold"><tr><th class="py-2.5 pl-3 pr-2 text-left sm:pl-4">' + sk('Jumlah') + '</th><td class="hidden md:table-cell"></td><td class="py-2.5 pl-2 pr-3 text-right tabular-nums sm:pr-4">' + sk(String(TOTAL)) + '</td></tr></tfoot>' +
        '</table></div>' +
      '</section>';
    isi =
      '<div class="kerangka kerangka-abu"' + A + '>' +
        '<header class="mb-8">' +
          '<h1 class="text-2xl font-extrabold tracking-tight sm:text-3xl">' + sk('Materi ' + KODE) + '</h1>' +
          '<p class="mt-2 max-w-baca leading-relaxed">' + sk((info && info.desk) || 'Mengukur pemahaman nasionalisme, bela negara, integritas, empat konsensus kebangsaan, dan Bahasa Indonesia.') + '</p>' +
          '<div class="mt-4 flex flex-wrap gap-2">' + (adaBab ? chipR('2 dari 5 materi tersedia') + chipR('12 latihan soal') : '') + chipR(TOTAL + ' soal di ujian') + '</div>' +
          (adaBab ? '<span class="sk-kotak mt-5 inline-flex min-h-[44px] items-center gap-2 rounded px-4 py-2 text-sm font-bold">Mulai: Sila ke-1 ' + ikon('h-4 w-4') + '</span>' : '') +
        '</header>' +
        '<div class="space-y-6">' + (adaBab ? '' : tanpaBab + '</div></div>') + (!adaBab ? '' : '<section class="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">' +
          '<div class="flex items-start gap-4 border-b border-slate-100 p-4 sm:p-5"><span class="sk-kotak grid h-10 w-10 shrink-0 rounded"></span><div class="min-w-0"><h2 class="text-lg font-bold">' + sk('Pancasila') + '</h2><p class="mt-0.5 text-[13.5px]">' + sk('Makna, pengamalan, dan hubungan antarsila Pancasila beserta latihan soalnya.') + '</p><p class="mt-2 text-xs font-semibold">' + sk('Kisi-kisi: ') + '<span class="rounded px-2 py-0.5 ring-1 ring-slate-200">' + sk('4 konsensus kebangsaan · ±8 soal') + '</span></p></div></div>' +
          '<ul class="divide-y divide-slate-100">' +
            baris('Sila ke-1', 'Ketuhanan Yang Maha Esa', 7) + baris('Sila ke-2', 'Kemanusiaan yang Adil dan Beradab') + baris('Sila ke-3', 'Persatuan Indonesia') +
            baris('Sila ke-4', 'Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan') + baris('Sila ke-5', 'Keadilan Sosial bagi Seluruh Rakyat Indonesia', 5) +
          '</ul>' +
        '</section></div>' +
      '</div>');
  }

  // Daftar materi (sidebar, mulai lg)
  var aktif = subbab ? 0 : -1;
  var tocBaris = '';
  var lencana = ['7 soal', 'Segera hadir', 'Segera hadir', 'Segera hadir', '5 soal'];
  for (var i = 0; i < 5; i++) {
    tocBaris += '<li><div class="' + (i === aktif ? 'sk-kotak ' : '') + 'flex min-h-[44px] items-center justify-between gap-2 rounded px-3 py-2">' + sk('Sila ke-' + (i + 1)) + '<span class="sk-kotak shrink-0 rounded px-2 py-0.5 text-xs font-semibold">' + lencana[i] + '</span></div></li>';
  }
  var sidebar =
    '<div class="kerangka kerangka-abu sticky top-24 pb-6 pr-1"' + A + '>' +
      '<div class="space-y-6 text-[13.5px]">' +
        '<div class="' + (subbab ? '' : 'sk-kotak ') + 'flex min-h-[44px] items-center gap-2 rounded px-3 py-2 font-semibold">' + ikon('h-4 w-4') + sk('Ringkasan ' + KODE) + '</div>' +
        '<div><p class="mb-1.5 px-3 text-xs font-bold uppercase tracking-[0.12em]">' + sk('A. Pancasila') + '</p><ul class="space-y-0.5 border-l border-slate-200 pl-2">' + tocBaris + '</ul></div>' +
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
