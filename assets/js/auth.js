/*
 * Gerbang masuk (sisi klien).
 * - Hanya nama terdaftar yang boleh masuk (disimpan sebagai hash, bukan teks asli).
 * - 3x salah → dikunci 60 detik (bertahan walau halaman di-refresh).
 * - "Ingat saya" → sesi disimpan 3 hari (localStorage). Tanpa ceklis → hanya selama tab terbuka (sessionStorage).
 *
 * CATATAN: ini pengaman ringan untuk situs statis, bukan keamanan sungguhan.
 * Siapa pun yang paham teknis tetap bisa membuka file JSON secara langsung.
 *
 * Menambah pengguna: buka console browser, jalankan  cpnsAuth.hash('nama')  lalu
 * tempel hasilnya ke array TERDAFTAR di bawah.
 *
 * File ini sengaja berupa script biasa (bukan module) dan dimuat sinkron di <head>
 * supaya konten tidak sempat tampil sebelum dicek.
 */
(function () {
  'use strict';

  var TERDAFTAR = ['rd6rabr5cx', '4g0nzyar4e']; // icang, imam
  var SEED = 2026;
  var MAKS_PERCOBAAN = 3;
  var DURASI_KUNCI_MS = 60 * 1000;
  var DURASI_INGAT_MS = 3 * 24 * 60 * 60 * 1000;
  var KEY_SESI = 'cpns2026.sesi';
  var KEY_GAGAL = 'cpns2026.gagal';

  function cyrb53(str, seed) {
    var h1 = 0xdeadbeef ^ seed;
    var h2 = 0x41c6ce57 ^ seed;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
    h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
    h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  function normal(nama) {
    return String(nama || '').trim().toLowerCase();
  }

  function hashNama(nama) {
    return cyrb53('cpns2026:' + normal(nama), SEED);
  }

  function tandaTangan(u, exp) {
    return cyrb53('sesi|' + u + '|' + exp, SEED);
  }

  function baca(store, key) {
    try {
      return JSON.parse(store.getItem(key) || 'null');
    } catch (e) {
      return null;
    }
  }

  function tulis(store, key, val) {
    try {
      store.setItem(key, JSON.stringify(val));
    } catch (e) { /* storage penuh / diblokir */ }
  }

  function hapus(store, key) {
    try { store.removeItem(key); } catch (e) { /* abaikan */ }
  }

  function sesiValid(s) {
    if (!s || typeof s.u !== 'string') return false;
    if (TERDAFTAR.indexOf(hashNama(s.u)) === -1) return false;
    if (s.sig !== tandaTangan(s.u, s.exp)) return false;
    if (s.exp !== 0 && Date.now() > s.exp) return false;
    return true;
  }

  function ambilSesi() {
    var lokal = baca(localStorage, KEY_SESI);
    if (sesiValid(lokal)) return lokal;
    if (lokal) hapus(localStorage, KEY_SESI);
    var tab = baca(sessionStorage, KEY_SESI);
    if (sesiValid(tab)) return tab;
    if (tab) hapus(sessionStorage, KEY_SESI);
    return null;
  }

  function simpanSesi(u, ingat) {
    var exp = ingat ? Date.now() + DURASI_INGAT_MS : 0;
    var sesi = { u: u, exp: exp, sig: tandaTangan(u, exp) };
    if (ingat) {
      tulis(localStorage, KEY_SESI, sesi);
      hapus(sessionStorage, KEY_SESI);
    } else {
      tulis(sessionStorage, KEY_SESI, sesi);
      hapus(localStorage, KEY_SESI);
    }
    return sesi;
  }

  function statusGagal() {
    var g = baca(localStorage, KEY_GAGAL) || { n: 0, sampai: 0 };
    if (g.sampai && Date.now() >= g.sampai) {
      g = { n: 0, sampai: 0 };
      tulis(localStorage, KEY_GAGAL, g);
    }
    return g;
  }

  function namaTampil(u) {
    return u.charAt(0).toUpperCase() + u.slice(1);
  }

  // ---------- API publik ----------
  var selesai;
  var api = {
    user: null,
    ready: new Promise(function (resolve) { selesai = resolve; }),
    hash: hashNama,
    keluar: function () {
      hapus(localStorage, KEY_SESI);
      hapus(sessionStorage, KEY_SESI);
      hapus(localStorage, 'cpns2026.kerangka'); // kerangka muat memuat nama pengguna di header
      location.reload();
    },
  };
  window.cpnsAuth = api;

  var sesi = ambilSesi();
  if (sesi) {
    api.user = { id: sesi.u, nama: namaTampil(sesi.u), ingat: sesi.exp !== 0, sampai: sesi.exp };
    selesai(api.user);
    return;
  }

  // Belum masuk: sembunyikan halaman dan tampilkan gerbang.
  document.documentElement.classList.add('terkunci');

  function tampilkanGerbang() {
    var el = document.createElement('div');
    el.id = 'gerbang';
    // Bukan lapisan fixed dan guliran tidak dikunci (overflow:hidden mematikan tarik-untuk-refresh
    // di Chrome HP). Tingginya pas satu layar saat bilah alamat tampil (svh), jadi halaman tidak
    // bisa digulir; hanya menggulir bila isinya memang tidak muat (mis. HP mendatar).
    el.className = 'bg-batik flex items-center justify-center px-4 py-8';
    el.style.minHeight = '100vh';
    el.style.minHeight = '100svh';
    el.innerHTML =
      '<main class="w-full max-w-sm">' +
        '<div class="mb-6 flex flex-col items-center text-center text-white">' +
          '<img src="assets/img/logo-pns.webp" alt="Logo PNS" width="88" height="88" class="mb-4 h-[88px] w-[88px] drop-shadow">' +
          '<h1 class="text-2xl font-extrabold">Materi SKD CPNS 2026</h1>' +
          '<p class="mt-2 text-sm text-korpri-100">Masukkan nama pengguna yang terdaftar untuk melanjutkan.</p>' +
        '</div>' +
        '<form id="gerbang-form" class="rounded bg-white p-6 shadow-2xl ring-1 ring-black/5" novalidate>' +
          '<label for="gerbang-nama" class="block text-sm font-semibold text-slate-800">Masuk sebagai</label>' +
          '<input id="gerbang-nama" name="nama" type="text" required autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" ' +
            'class="mt-2 block w-full rounded border border-slate-300 bg-white px-4 py-3 text-[16px] text-slate-900 placeholder:text-slate-500 focus:border-korpri-500 focus:outline-none focus:ring-2 focus:ring-korpri-500/30 disabled:cursor-not-allowed disabled:bg-slate-100" ' +
            'placeholder="Nama pengguna" aria-describedby="gerbang-pesan">' +
          '<label class="mt-4 flex cursor-pointer items-start gap-3 text-sm text-slate-700">' +
            '<input id="gerbang-ingat" type="checkbox" class="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 accent-korpri-600">' +
            '<span><span class="font-semibold text-slate-800">Ingat saya</span> di perangkat ini</span>' +
          '</label>' +
          '<p id="gerbang-pesan" class="mt-4 hidden rounded px-3 py-2 text-sm" role="alert" aria-live="assertive"></p>' +
          '<button id="gerbang-tombol" type="submit" class="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded bg-korpri-700 px-4 py-3 text-base font-bold text-white shadow-sm transition enabled:hover:bg-korpri-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-korpri-300 disabled:cursor-not-allowed disabled:opacity-60">Masuk</button>' +
        '</form>' +
        '<p class="mt-6 text-center text-xs text-korpri-100">Tanpa ceklis "Ingat saya", nama perlu dimasukkan lagi setiap kali situs dibuka.</p>' +
      '</main>';
    document.body.appendChild(el);

    var form = el.querySelector('#gerbang-form');
    var input = el.querySelector('#gerbang-nama');
    var ingat = el.querySelector('#gerbang-ingat');
    var tombol = el.querySelector('#gerbang-tombol');
    var pesan = el.querySelector('#gerbang-pesan');
    var timer = null;
    var sedangCek = false;
    var JEDA_CEK_MS = 700;
    var SPINNER = '<svg class="h-5 w-5 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.3" stroke-width="3"></circle>' +
      '<path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round"></path></svg>';

    // Status memeriksa: tombol nonaktif & redup dengan spinner, isian dikunci sementara
    function setMemeriksa(aktif) {
      sedangCek = aktif;
      input.readOnly = aktif;
      ingat.disabled = aktif;
      tombol.disabled = aktif;
      tombol.style.cursor = aktif ? 'progress' : '';
      if (aktif) {
        tombol.setAttribute('aria-busy', 'true');
        tombol.innerHTML = SPINNER + '<span>Memeriksa…</span>';
      } else {
        tombol.removeAttribute('aria-busy');
        tombol.textContent = 'Masuk';
      }
    }

    function tampilPesan(teks, jenis) {
      pesan.textContent = teks;
      pesan.className = 'mt-4 rounded px-3 py-2 text-sm ' + (jenis === 'kunci'
        ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
        : jenis === 'info'
          ? 'bg-korpri-50 text-korpri-800 ring-1 ring-korpri-200'
          : 'bg-red-50 text-red-800 ring-1 ring-red-200');
    }

    function setKunci(aktif) {
      input.disabled = aktif;
      ingat.disabled = aktif;
      tombol.disabled = aktif;
    }

    function cekKunci() {
      var g = statusGagal();
      if (!g.sampai) return false;
      clearInterval(timer);
      setKunci(true);
      tampilPesan('Terlalu banyak percobaan gagal. Coba lagi dalam ' + Math.ceil((g.sampai - Date.now()) / 1000) + ' detik.', 'kunci');
      var tick = function () {
        var sisa = Math.ceil((g.sampai - Date.now()) / 1000);
        if (sisa <= 0) {
          clearInterval(timer);
          statusGagal(); // reset
          setKunci(false);
          tombol.textContent = 'Masuk';
          tampilPesan('Silakan coba lagi.', 'info');
          input.focus();
          return;
        }
        tombol.textContent = 'Tunggu ' + sisa + ' detik';
      };
      tick();
      timer = setInterval(tick, 1000);
      return true;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sedangCek || cekKunci()) return;
      var nama = normal(input.value);
      if (!nama) {
        tampilPesan('Nama pengguna wajib diisi.', 'error');
        input.focus();
        return;
      }
      pesan.className = 'mt-4 hidden rounded px-3 py-2 text-sm';
      setMemeriksa(true);
      setTimeout(function () {
        setMemeriksa(false);
        periksa(nama);
      }, JEDA_CEK_MS);
    });

    function periksa(nama) {
      if (TERDAFTAR.indexOf(hashNama(nama)) !== -1) {
        hapus(localStorage, KEY_GAGAL);
        var s = simpanSesi(nama, ingat.checked);
        api.user = { id: s.u, nama: namaTampil(s.u), ingat: s.exp !== 0, sampai: s.exp };
        el.remove();
        document.documentElement.classList.remove('terkunci');
        selesai(api.user);
        return;
      }
      var g = statusGagal();
      g.n += 1;
      if (g.n >= MAKS_PERCOBAAN) {
        g = { n: 0, sampai: Date.now() + DURASI_KUNCI_MS };
        tulis(localStorage, KEY_GAGAL, g);
        input.value = '';
        cekKunci();
        return;
      }
      tulis(localStorage, KEY_GAGAL, g);
      var sisa = MAKS_PERCOBAAN - g.n;
      tampilPesan('Nama belum dikenali. Cek ejaan lalu coba lagi (sisa ' + sisa + ' percobaan).', 'error');
      input.select();
    }

    if (!cekKunci()) input.focus();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tampilkanGerbang);
  } else {
    tampilkanGerbang();
  }
})();
