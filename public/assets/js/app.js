// Perilaku halaman setelah masuk (beranda, subtes, subbab). HTML-nya sudah lengkap dari server
// (views/*.eta); file ini hanya menambah interaksi: modal kisi-kisi & jadwal, drawer daftar materi,
// posisi gulir daftar materi, dan latihan soal.

// Sisa situs statis lama (sesi, kunci, kerangka muat di localStorage) tidak dipakai lagi
for (const k of ['cpns2026.sesi', 'cpns2026.gagal', 'cpns2026.kerangka']) {
  try {
    localStorage.removeItem(k);
  } catch {}
}

const halaman = document.body.dataset.halaman || '';
const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);

const bacaSesi = (k) => {
  try {
    return JSON.parse(sessionStorage.getItem(k)) || {};
  } catch {
    return {};
  }
};
const tulisSesi = (k, v) => {
  try {
    sessionStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

// Ikon yang diganti-ganti di kartu soal (path sama dengan ICON di server/helpers.js)
const svg = (d, cls) => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  cek: (c) => svg('<path d="m5 12 5 5 9-10"/>', c),
  silang: (c) => svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', c),
  mata: (c) => svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', c),
  mataTutup: (c) => svg('<path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1"/><path d="M6.6 6.6A17.6 17.6 0 0 0 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>', c),
};

// ---------------------------------------------------------------------------
// Dialog + riwayat browser
// ---------------------------------------------------------------------------
let nomorDialog = 0;

/**
 * Hubungkan <dialog> dengan riwayat browser. Membuka dialog menambah satu entri riwayat,
 * sehingga tombol/gestur Kembali (HP maupun browser) menutup dialog, bukan meninggalkan halaman.
 * Menutup dari dalam (tombol Tutup, Esc, klik latar) membuang entri itu lagi.
 * Tautan di dalam dialog menunggu entri dialog dibuang dulu baru berpindah, jadi Kembali dari
 * halaman tujuan langsung ke halaman semula tanpa mampir ke "dialog yang sudah tertutup".
 * @returns {{ buka: () => void, tutup: () => Promise<void> }}
 */
function dialogBerriwayat(dlg) {
  const token = `dialog-${++nomorDialog}`;
  let aktif = false; // entri riwayat milik dialog ini masih ada
  let menunggu = null; // dipanggil setelah history.back() dari kita sendiri selesai
  let modeGulir = 'auto';

  function selesaikan() {
    history.scrollRestoration = modeGulir;
    const lalu = menunggu;
    menunggu = null;
    lalu?.();
  }

  // Mundur satu langkah untuk membuang entri dialog
  function buang(lalu = () => {}) {
    aktif = false;
    menunggu = lalu;
    setTimeout(() => menunggu === lalu && selesaikan(), 1000); // cadangan bila popstate tak datang
    history.back();
  }

  window.addEventListener('popstate', (e) => {
    if (e.state?.dialog === token) return;
    if (menunggu) {
      selesaikan();
    } else if (aktif) {
      // Pengguna menekan Kembali saat dialog terbuka
      aktif = false;
      history.scrollRestoration = modeGulir;
      if (dlg.open) dlg.close();
    }
  });

  dlg.addEventListener('close', () => aktif && buang());

  // ---- Animasi tutup ----
  // Semua jalan menutup memanggil dlg.close(); versi ini memberi kelas .menutup dulu (lihat app.css),
  // lalu benar-benar menutup dialog setelah animasinya selesai.
  const tutupAsli = HTMLDialogElement.prototype.close;
  let menutup = null; // Promise selama animasi tutup berjalan

  function tutupBeranimasi(nilai) {
    if (!dlg.open) return Promise.resolve();
    if (menutup) return menutup;
    if (kurangiGerak.matches) {
      tutupAsli.call(dlg, nilai);
      return Promise.resolve();
    }
    menutup = new Promise((selesai) => {
      let beres = false;
      const akhiri = () => {
        if (beres) return;
        beres = true;
        dlg.removeEventListener('animationend', saatAkhir);
        dlg.classList.remove('menutup');
        menutup = null;
        if (dlg.open) tutupAsli.call(dlg, nilai);
        selesai();
      };
      // Hanya animasi dialog itu sendiri (bukan ::backdrop atau elemen di dalamnya)
      const saatAkhir = (e) => e.target === dlg && !e.pseudoElement && akhiri();
      dlg.addEventListener('animationend', saatAkhir);
      setTimeout(akhiri, 400); // cadangan bila animationend tidak datang
      dlg.classList.add('menutup');
    });
    return menutup;
  }

  dlg.close = (nilai) => {
    tutupBeranimasi(nilai);
  };
  // Esc: tahan penutupan bawaan agar ikut beranimasi
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
    tutupBeranimasi();
  });

  function tutup() {
    // Buang entri riwayat dulu (aktif = false), baru animasikan; selesai setelah keduanya beres
    const riwayat = new Promise((resolve) => {
      if (aktif) buang(resolve);
      else resolve();
    });
    return Promise.all([riwayat, tutupBeranimasi()]).then(() => {});
  }

  dlg.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    e.preventDefault();
    const tujuan = a.href;
    tutup().then(() => location.assign(tujuan));
  });

  dlg.querySelectorAll('[data-tutup]').forEach((b) => b.addEventListener('click', () => dlg.close()));

  return {
    buka() {
      // Dibuka lagi saat animasi tutup belum selesai: tunggu dulu
      if (menutup) {
        menutup.then(() => this.buka());
        return;
      }
      if (dlg.open) return;
      // Entri halaman di bawah dialog tidak perlu dipulihkan posisi gulirnya saat kembali:
      // halaman tidak bergerak selama dialog terbuka, dan pemulihan bisa membatalkan gulir
      // yang baru dimulai (mis. lompat ke bagian dari panel Isi halaman).
      modeGulir = history.scrollRestoration;
      history.scrollRestoration = 'manual';
      dlg.showModal();
      history.pushState({ ...(history.state || {}), dialog: token }, '');
      aktif = true;
    },
    tutup,
  };
}

// ---------------------------------------------------------------------------
// Menu akun di header: tutup saat klik di luar / tekan Esc
// ---------------------------------------------------------------------------
const menu = document.getElementById('menu-pengguna');
if (menu) {
  document.addEventListener('click', (e) => {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
}

// ---------------------------------------------------------------------------
// Satu akun satu perangkat: bila akun ini masuk di perangkat lain, halaman yang masih terbuka di sini
// pindah ke halaman masuk. Dicek saat tab dibuka lagi, saat kembali lewat tombol Kembali (bfcache),
// dan tiap menit selama tab terlihat. Hanya di halaman yang sudah masuk (ada menu akun).
// ---------------------------------------------------------------------------
async function cekSesiServer() {
  if (document.hidden) return;
  try {
    const res = await fetch('/sesi', { cache: 'no-store' });
    if (!res.ok) return;
    const { ok, alasan } = await res.json();
    if (ok) return;
    const q = new URLSearchParams();
    if (alasan) q.set('alasan', alasan);
    const lanjut = location.pathname + location.search + location.hash;
    if (lanjut !== '/') q.set('lanjut', lanjut);
    const s = q.toString();
    location.replace(s ? `/masuk?${s}` : '/masuk');
  } catch {
    // Jaringan putus: biarkan, dicek lagi nanti
  }
}
if (menu) {
  document.addEventListener('visibilitychange', cekSesiServer);
  addEventListener('pageshow', (e) => e.persisted && cekSesiServer());
  setInterval(cekSesiServer, 60 * 1000);
}

// Waktu dari server ditulis dalam WIB; ganti dengan waktu lokal perangkat (mis. WITA).
// <time data-waktu="ms" data-format="waktu | jam | tanggal | relatif">
const FORMAT_JAM = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
const FORMAT_TGL = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const FORMAT_TGL_TAHUN = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const RELATIF = new Intl.RelativeTimeFormat('id', { numeric: 'auto' });
const awalHari = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

function teksTanggal(ms) {
  const d = new Date(ms);
  const kini = new Date();
  const selisih = Math.round((awalHari(kini) - awalHari(d)) / 86400000);
  if (selisih === 0) return 'Hari ini';
  if (selisih === 1) return 'Kemarin';
  if (selisih === -1) return 'Besok';
  return (d.getFullYear() === kini.getFullYear() ? FORMAT_TGL : FORMAT_TGL_TAHUN).format(d);
}

function teksRelatif(ms) {
  const detik = Math.round((ms - Date.now()) / 1000);
  for (const [satuan, n] of [['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (Math.abs(detik) >= n) return RELATIF.format(Math.round(detik / n), satuan);
  }
  return 'baru saja';
}

const TEKS_WAKTU = {
  jam: (ms) => FORMAT_JAM.format(ms),
  tanggal: teksTanggal,
  waktu: (ms) => `${teksTanggal(ms)}, ${FORMAT_JAM.format(ms)}`,
  relatif: teksRelatif,
};
for (const el of document.querySelectorAll('time[data-waktu]')) {
  const ms = Number(el.dataset.waktu);
  if (ms) el.textContent = (TEKS_WAKTU[el.dataset.format] || TEKS_WAKTU.waktu)(ms);
}

// ---------------------------------------------------------------------------
// Kisi-kisi: tombol "Buka semua" + modal layar penuh dengan tab per subtes
// ---------------------------------------------------------------------------
/** Samakan label "Buka semua / Tutup semua" dengan keadaan poin kisi-kisi di wadahnya. */
function sinkronTombolKisi(wadah) {
  const btn = wadah.querySelector('[data-aksi="kisi-semua"]');
  if (!btn) return;
  const semua = [...wadah.querySelectorAll('details.kisi-poin')];
  btn.textContent = semua.length && semua.every((d) => d.open) ? 'Tutup semua' : 'Buka semua';
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-aksi="kisi-semua"]');
  const wadah = btn?.closest('[data-kisi]');
  if (!wadah) return;
  const semua = [...wadah.querySelectorAll('details.kisi-poin')];
  const buka = !semua.every((d) => d.open);
  semua.forEach((d) => (d.open = buka));
  sinkronTombolKisi(wadah);
});
// Event toggle tidak menggelembung; tangkap di fase capture
document.addEventListener('toggle', (e) => {
  const wadah = e.target.closest?.('[data-kisi]');
  if (wadah) sinkronTombolKisi(wadah);
}, true);

const bukaKisi = (() => {
  const dlg = document.getElementById('kisi-dialog');
  if (!dlg) return null;
  const tabs = [...dlg.querySelectorAll('.kisi-tab')];
  const panel = [...dlg.querySelectorAll('[data-panel]')];
  const gulir = dlg.querySelector('[data-kisi-gulir]');

  function pilih(id, fokus = false) {
    const tab = tabs.find((t) => t.dataset.tab === id) || tabs[0];
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && fokus) t.focus();
    });
    panel.forEach((p) => (p.hidden = p.dataset.panel !== tab.dataset.tab));
    gulir.scrollTop = 0;
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pilih(t.dataset.tab));
    t.addEventListener('keydown', (e) => {
      const arah = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!arah) return;
      e.preventDefault();
      pilih(tabs[(i + arah + tabs.length) % tabs.length].dataset.tab, true);
    });
  });
  const riwayat = dialogBerriwayat(dlg);

  /** Buka modal pada tab `id`; `topik` = poin yang langsung dibuka dan digulir ke sana. */
  return (id, { topik = '' } = {}) => {
    pilih(id);
    riwayat.buka();
    const li = topik && panel.find((p) => !p.hidden)?.querySelector(`[data-topik="${CSS.escape(topik)}"]`);
    if (!li) return;
    // Dibuka tanpa animasi tinggi (.langsung) agar tingginya sudah penuh saat digulir
    const d = li.querySelector('details');
    d.classList.add('langsung');
    d.open = true;
    requestAnimationFrame(() => {
      // Gulir wadah isinya saja: scrollIntoView ikut menggulir <dialog> dan menyembunyikan header
      gulir.scrollTop += li.getBoundingClientRect().top - gulir.getBoundingClientRect().top - 12;
      d.classList.remove('langsung');
    });
  };
})();

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-aksi="kisi"]');
  if (btn && bukaKisi) bukaKisi(btn.dataset.subtes, { topik: btn.dataset.topik });
});

// ---------------------------------------------------------------------------
// Beranda: hitung mundur SKD + modal jadwal
// ---------------------------------------------------------------------------
if (halaman === 'beranda') {
  const tombol = document.querySelector('[data-aksi="jadwal"]');
  const dlg = document.getElementById('jadwal-dialog');

  // Server menghitung hari menurut WIB; koreksi ke tanggal di perangkat (mis. WITA/WIT lewat tengah malam)
  const angka = tombol?.querySelector('[data-hm="angka"]');
  if (angka && tombol.dataset.mulai) {
    const [y, m, d] = tombol.dataset.mulai.split('-').map(Number);
    const n = new Date();
    const hari = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000);
    if (hari > 0 && String(hari) !== angka.textContent.trim()) {
      angka.textContent = hari;
      dlg?.querySelectorAll('[data-hm="angka-kecil"], [data-hm="angka-sr"]').forEach((el) => {
        el.textContent = el.dataset.hm === 'angka-sr' ? `${hari} ` : hari;
      });
    }
  }

  if (tombol && dlg) {
    const riwayat = dialogBerriwayat(dlg);
    tombol.addEventListener('click', () => {
      riwayat.buka();
      // Gulir ke tahap yang sedang/akan berjalan bila sudah jauh dari atas
      const isi = dlg.querySelector('.jadwal-isi');
      const rows = [...dlg.querySelectorAll('tbody tr')];
      const idx = rows.findIndex((r) => r.dataset.status !== 'selesai');
      isi.scrollTop = 0;
      if (idx > 3) isi.scrollTop = rows[idx].getBoundingClientRect().top - isi.getBoundingClientRect().top - 24;
    });
  }

  // Tautan lama ke /#kisi-kisi → buang hash-nya, lalu buka modal
  // (Kembali menutup modal dan tetap di beranda; muat ulang tidak membuka modal lagi)
  if (location.hash === '#kisi-kisi' && bukaKisi) {
    history.replaceState(history.state, '', location.pathname + location.search);
    bukaKisi();
  }
}

// ---------------------------------------------------------------------------
// Halaman subtes & subbab
// ---------------------------------------------------------------------------
if (halaman === 'subtes') {
  // ---- Alamat lama: subtes.html?id=twk#<bab>/<subbab> dialihkan server ke /subtes/twk#<bab>/<subbab> ----
  const segmen = location.pathname.split('/').filter(Boolean);
  if (segmen.length === 2 && location.hash) {
    let h = '';
    try {
      h = decodeURIComponent(location.hash.slice(1));
    } catch {}
    const [babId, subId] = h.split('/');
    if (h === 'ringkasan') {
      history.replaceState(history.state, '', location.pathname);
    } else if (babId && subId) {
      location.replace(`${location.pathname}/${encodeURIComponent(babId)}/${encodeURIComponent(subId)}`);
    } else if (babId && !document.getElementById(babId) && document.getElementById(`bab-${babId}`)) {
      location.replace(`#bab-${babId}`);
    }
  }

  // ---- Daftar materi: poin & bab yang dibuka/ditutup sendiri diingat selama tab terbuka ----
  const KUNCI_TOC = 'cpns2026.toc';
  const toc = bacaSesi(KUNCI_TOC); // { buka: {idBab | "poin:<id>": bool}, gulir: {sidebar|drawer: {atas, href?, t?}} }
  toc.buka ||= {};
  toc.gulir ||= {};
  const simpanToc = () => tulisSesi(KUNCI_TOC, toc);
  const SEL_TOC = 'details.toc-poin, details.toc-bab';
  const kunciToc = (d) => (d.dataset.poin ? `poin:${d.dataset.poin}` : d.dataset.bab);
  const salinanToc = (d) => (d.dataset.poin
    ? `details.toc-poin[data-poin="${CSS.escape(d.dataset.poin)}"]`
    : `details.toc-bab[data-bab="${CSS.escape(d.dataset.bab)}"]`);

  // Akordeon: per tingkat hanya satu menu terbuka. Saudara = poin/bab lain dengan induk yang sama
  // (daftar teratas, atau poin yang memuat bab-bab itu); bab di dalam poin tidak menutup poinnya.
  const indukToc = (d) => d.parentElement.closest('details, nav');
  const saudaraToc = (d) => {
    const induk = indukToc(d);
    return induk ? [...induk.querySelectorAll(SEL_TOC)].filter((x) => x !== d && indukToc(x) === induk) : [];
  };
  // Catat keadaan menu, dan samakan salinannya di sidebar/drawer
  const setelToc = (d, buka) => {
    toc.buka[kunciToc(d)] = buka;
    document.querySelectorAll(salinanToc(d)).forEach((x) => x !== d && (x.open = buka));
  };
  const bukaLangsung = (d, buka) => {
    d.classList.add('langsung');
    d.open = buka;
    requestAnimationFrame(() => d.classList.remove('langsung'));
  };

  // Menu yang diingat dibuka lagi, kecuali saudaranya sudah terbuka (menu yang sedang dibaca menang)
  document.querySelectorAll(SEL_TOC).forEach((d) => {
    if (toc.buka[kunciToc(d)] !== true || d.open) return;
    if (saudaraToc(d).some((x) => x.open)) toc.buka[kunciToc(d)] = false;
    else bukaLangsung(d, true);
  });
  document.addEventListener('click', (e) => {
    const ringkasan = e.target.closest(':is(details.toc-poin, details.toc-bab) > summary');
    if (!ringkasan) return;
    // Saat event click, <details> belum berganti keadaan: keadaan barunya kebalikan dari sekarang
    const d = ringkasan.parentElement;
    const buka = !d.open;
    setelToc(d, buka);
    if (buka) {
      // Saudara di atas ditutup seketika dan daftar digulir balik, supaya menu yang diklik tidak
      // melompat dari bawah kursor; saudara di bawahnya menutup dengan animasi biasa
      const w = d.closest('[data-toc-gulir]');
      const atas = ringkasan.getBoundingClientRect().top;
      for (const s of saudaraToc(d)) {
        if (!s.open) continue;
        if (s.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING) bukaLangsung(s, false);
        else s.open = false;
        setelToc(s, false);
      }
      if (w) w.scrollTop += ringkasan.getBoundingClientRect().top - atas;
    }
    simpanToc();
  });

  // ---- Posisi gulir daftar materi ----
  // Tiap pindah subbab, halaman dimuat ulang. Supaya daftar tidak melompat ke atas, menu yang diklik
  // dijaga di posisi layar yang sama seperti saat diklik. Bila menu aktif tidak terlihat (baru
  // membuka halaman, atau pindah lewat tombol Berikutnya), daftar digulir sampai menu itu berada
  // di sepertiga atas wadahnya. Drawer yang tertutup diatur saat dibuka.
  const tampil = (el) => el.getClientRects().length > 0;

  function posisikanToc(w) {
    if (!tampil(w)) return;
    const nama = w.dataset.tocGulir;
    const k = toc.gulir[nama] || {};
    w.scrollTop = k.atas || 0;
    const aktif = w.querySelector('a[aria-current="page"]');
    if (aktif) {
      const t = aktif.getBoundingClientRect().top - w.getBoundingClientRect().top;
      if (k.href === aktif.getAttribute('href') && typeof k.t === 'number') w.scrollTop += t - k.t;
      else if (t < 0 || t + aktif.offsetHeight > w.clientHeight) w.scrollTop += t - w.clientHeight / 3;
    }
    toc.gulir[nama] = { atas: w.scrollTop };
  }

  const wadahToc = [...document.querySelectorAll('[data-toc-gulir]')];
  wadahToc.forEach((w) => {
    w.addEventListener('scroll', () => tampil(w) && (toc.gulir[w.dataset.tocGulir] = { atas: w.scrollTop }), { passive: true });
  });
  // Catat posisi menu yang diklik (fase capture: sebelum dialog bereaksi)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    const w = a?.closest('[data-toc-gulir]');
    if (!w || a.getAttribute('href').startsWith('#')) return;
    toc.gulir[w.dataset.tocGulir] = { atas: w.scrollTop, href: a.getAttribute('href'), t: a.getBoundingClientRect().top - w.getBoundingClientRect().top };
    simpanToc();
  }, true);
  addEventListener('pagehide', simpanToc);
  wadahToc.forEach(posisikanToc);

  // ---- Drawer daftar materi (seluler) ----
  const drawerEl = document.getElementById('drawer');
  const drawer = drawerEl ? dialogBerriwayat(drawerEl) : null;
  if (drawer) {
    document.querySelector('[data-aksi="daftar"]')?.addEventListener('click', () => drawer.buka());
    // Klik latar → tutup. Tautan materi & tombol Kembali ditangani dialogBerriwayat.
    drawerEl.addEventListener('click', (e) => e.target === drawerEl && drawerEl.close());
    // Tutup otomatis jika layar melebar ke mode desktop
    matchMedia('(min-width: 1024px)').addEventListener('change', (e) => e.matches && drawerEl.open && drawerEl.close());
    // Tiap kali drawer terbuka (termasuk yang tertunda menunggu animasi tutup), arahkan ke menu aktif
    const isi = drawerEl.querySelector('[data-toc-gulir]');
    new MutationObserver(() => drawerEl.open && posisikanToc(isi)).observe(drawerEl, { attributes: true, attributeFilter: ['open'] });
  }

  // ---- Isi halaman subbab (tombol mengambang) ----
  const isiEl = document.getElementById('isi-halaman');
  if (isiEl) {
    const isiPanel = dialogBerriwayat(isiEl);
    const tautanIsi = [...isiEl.querySelectorAll('a[data-bagian]')];
    document.querySelector('[data-aksi="isi-halaman"]')?.addEventListener('click', () => {
      // Sorot bagian yang sedang dibaca: judul terakhir yang sudah sampai di bawah header menempel
      let aktif = null;
      for (const a of tautanIsi) {
        const el = document.getElementById(a.getAttribute('href').slice(1));
        if (el && el.getBoundingClientRect().top <= 120) aktif = a;
      }
      tautanIsi.forEach((a) => (a === aktif ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
      isiPanel.buka();
      if (aktif) {
        aktif.focus();
        aktif.scrollIntoView({ block: 'nearest' });
      }
    });
    // Klik latar → tutup. Tautan bagian & tombol Kembali ditangani dialogBerriwayat.
    isiEl.addEventListener('click', (e) => e.target === isiEl && isiEl.close());
  }

  // ---- Thumbnail YouTube gagal dimuat (offline/diblokir): sisakan kotak gelap + logo ----
  document.querySelectorAll('img[data-thumb]').forEach((img) => {
    if (img.complete && !img.naturalWidth) img.remove();
    else img.addEventListener('error', () => img.remove(), { once: true });
  });

  // ---- Latihan soal ----
  const daftarSoal = document.getElementById('daftar-soal');
  if (daftarSoal) pasangLatihan(daftarSoal);
}

// ---------------------------------------------------------------------------
// Latihan soal: satu soal per layar, deret nomor gaya CAT, kunci tersembunyi sampai dibuka
// ---------------------------------------------------------------------------
function pasangLatihan(wadah) {
  // Tombol di bawah opsi. Sebelum memilih tampil sekunder agar tidak mengundang mengintip; setelah
  // memilih menjadi tombol utama "Cek jawaban"; setelah dibuka "Sembunyikan". Kunci yang pernah
  // terlihat tidak bisa "dijawab ulang": pilihan tetap terkunci walau pembahasan disembunyikan.
  const TOMBOL_BUKA = {
    dasar: 'inline-flex min-h-[48px] items-center justify-center gap-2 rounded px-4 py-2.5 text-sm font-bold transition focus:outline-hidden focus-visible:ring-4',
    intip: 'border border-slate-300 bg-white text-slate-700 hover:border-korpri-300 hover:text-korpri-800 focus-visible:ring-korpri-200',
    cek: 'bg-emas-500 text-korpri-950 shadow-xs hover:bg-emas-400 focus-visible:ring-emas-200',
    tutup: 'bg-slate-100 text-slate-800 hover:bg-slate-200 focus-visible:ring-slate-300',
  };
  const LABEL_STATUS = { dijawab: 'sudah dijawab', benar: 'benar', salah: 'kurang tepat', intip: 'kunci dilihat', dicek: 'sudah dicek' };
  const PETUNJUK_TUTUP = 'Pilih jawabanmu, lalu tekan <strong class="font-semibold text-slate-800">Cek jawaban</strong>. Kunci dan pembahasan tersembunyi sampai kamu membukanya.';
  const PETUNJUK_BUKA = 'Semua kunci dan pembahasan sedang ditampilkan. Jawaban yang sudah kamu pilih ikut dicek.';
  const LABEL_SEMUA = {
    buka: `${ICON.mata('h-4 w-4 shrink-0')}<span>Buka semua kunci</span>`,
    tutup: `${ICON.mataTutup('h-4 w-4 shrink-0')}<span>Sembunyikan semua pembahasan</span>`,
  };

  const maksSkor = (skor) => Math.max(...Object.values(skor).map(Number));

  /** Keadaan satu soal, dipakai untuk warna tombol nomor di navigasi. */
  function statusSoal(card) {
    const { dilihat, pilihan, jawaban, skor } = card.dataset;
    if (dilihat !== '1') return pilihan ? 'dijawab' : 'kosong';
    if (!pilihan) return 'intip';
    if (skor) {
      const s = JSON.parse(skor);
      return Number(s[pilihan]) === maksSkor(s) ? 'benar' : 'dicek';
    }
    return pilihan === jawaban ? 'benar' : 'salah';
  }

  /** Sinkronkan kartu soal (dan tombol nomornya) dengan state di data-attribute. */
  function perbaruiSoal(card) {
    perbaruiKartu(card);
    const paket = card.closest('.paket-soal');
    const nomor = paket?.querySelector(`.nomor-soal[aria-controls="${CSS.escape(card.id)}"]`);
    if (!nomor) return;
    const st = statusSoal(card);
    nomor.dataset.status = st;
    nomor.setAttribute('aria-label', `Soal ${card.dataset.nomor}${LABEL_STATUS[st] ? `, ${LABEL_STATUS[st]}` : ''}`);
    perbaruiRekap(paket);
  }

  function perbaruiKartu(card) {
    const terbuka = card.dataset.terbuka === '1';
    const dilihat = card.dataset.dilihat === '1';
    const pilihan = card.dataset.pilihan;
    const jawaban = card.dataset.jawaban;
    const skor = card.dataset.skor ? JSON.parse(card.dataset.skor) : null;
    const terbaik = skor ? maksSkor(skor) : null;

    card.querySelectorAll('.opsi').forEach((btn) => {
      const k = btn.dataset.opsi;
      btn.setAttribute('aria-checked', String(k === pilihan));
      if (dilihat) btn.setAttribute('aria-disabled', 'true');
      else btn.removeAttribute('aria-disabled');
      let hasil = '';
      if (dilihat) {
        if (skor) hasil = Number(skor[k]) === terbaik ? 'benar' : '';
        else if (k === jawaban) hasil = 'benar';
        else if (k === pilihan) hasil = 'salah';
      }
      if (hasil) btn.dataset.hasil = hasil;
      else delete btn.dataset.hasil;

      const tanda = btn.querySelector('.opsi-tanda');
      let isi = '';
      if (dilihat && skor) {
        isi = `<span class="rounded bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-slate-700 ring-1 ring-slate-200">Skor ${esc(skor[k] ?? 0)}</span>`;
      } else if (hasil === 'benar') {
        isi = `<span class="text-green-700">${ICON.cek('h-5 w-5')}</span><span class="sr-only">Jawaban benar</span>`;
      } else if (hasil === 'salah') {
        isi = `<span class="text-red-700">${ICON.silang('h-5 w-5')}</span><span class="sr-only">Pilihanmu, kurang tepat</span>`;
      }
      tanda.innerHTML = isi;
      tanda.classList.toggle('hidden', !isi);
    });

    const tombol = card.querySelector('.soal-buka');
    tombol.setAttribute('aria-expanded', String(terbuka));
    const keadaan = terbuka ? 'tutup' : dilihat ? 'lagi' : pilihan ? 'cek' : 'intip';
    tombol.className = `soal-buka ${TOMBOL_BUKA.dasar} ${TOMBOL_BUKA[keadaan === 'lagi' ? 'intip' : keadaan]}`;
    tombol.querySelector('.soal-buka-teks').textContent =
      { tutup: 'Sembunyikan pembahasan', lagi: 'Lihat pembahasan lagi', cek: 'Cek jawaban', intip: 'Lihat kunci tanpa menjawab' }[keadaan];
    tombol.querySelector('.soal-buka-ikon').innerHTML =
      keadaan === 'tutup' ? ICON.mataTutup('h-5 w-5') : keadaan === 'cek' ? ICON.cek('h-5 w-5') : ICON.mata('h-5 w-5');

    card.querySelector('.soal-hint').classList.toggle('hidden', dilihat || !!pilihan);
    card.querySelector('.pembahasan').hidden = !terbuka;

    const hasilEl = card.querySelector('.soal-hasil');
    if (!dilihat) {
      hasilEl.innerHTML = '';
      return;
    }
    if (skor) {
      hasilEl.innerHTML = pilihan
        ? `<span class="rounded bg-white px-3 py-1 text-sm font-bold text-korpri-800 ring-1 ring-korpri-200">Skor pilihanmu: ${esc(skor[pilihan] ?? 0)} dari ${terbaik}</span>`
        : `<span class="text-sm font-semibold text-slate-700">Skor tertinggi: ${terbaik}</span>`;
      return;
    }
    if (pilihan === jawaban) {
      hasilEl.innerHTML = `<p class="flex items-center gap-2 text-base font-bold text-green-800">${ICON.cek('h-5 w-5 shrink-0')} Benar, kuncinya ${esc(jawaban)}.</p>`;
    } else if (pilihan) {
      hasilEl.innerHTML = `<p class="flex items-center gap-2 text-base font-bold text-red-700">${ICON.silang('h-5 w-5 shrink-0')} Kurang tepat. Kamu memilih ${esc(pilihan)}, kuncinya ${esc(jawaban)}.</p>`;
    } else {
      hasilEl.innerHTML = `<p class="text-base font-bold text-slate-800">Kunci: ${esc(jawaban)}</p>`;
    }
  }

  /** Rekap sesi: tampil setelah kunci semua soal di paket terlihat. Tidak disimpan (lihat PRODUCT.md). */
  function perbaruiRekap(paket) {
    const rekap = paket.querySelector('.paket-rekap');
    if (!rekap) return;
    const kartu = [...paket.querySelectorAll('.paket-kartu > .soal')];
    const st = kartu.map(statusSoal);
    const selesai = st.every((x) => ['benar', 'salah', 'intip', 'dicek'].includes(x));
    const muncul = selesai && rekap.hidden;
    rekap.hidden = !selesai;
    if (!selesai) return;
    const hitung = (x) => st.filter((y) => y === x).length;
    const benar = hitung('benar');
    const belum = kartu.length - benar;
    rekap.querySelector('.paket-rekap-angka').textContent = `${benar} dari ${kartu.length} soal benar`;
    const rinci = [hitung('salah') && `${hitung('salah')} kurang tepat`, hitung('intip') && `${hitung('intip')} kunci dilihat tanpa menjawab`, hitung('dicek') && `${hitung('dicek')} sudah dicek`].filter(Boolean);
    rekap.querySelector('.paket-rekap-rinci').textContent = rinci.length ? `${rinci.join(', ')}. Hasil ini hanya untuk sesi ini.` : 'Semua benar. Hasil ini hanya untuk sesi ini.';
    rekap.querySelector('[data-aksi="ulangi"]').hidden = belum === 0;
    rekap.querySelector('.paket-ulangi-teks').textContent = `Ulangi yang belum benar (${belum})`;
    // Rekap baru muncul: umumkan lewat live region yang selalu ada (rekapnya sendiri baru tampil)
    if (muncul) paket.querySelector('.paket-umum').textContent = `Rekap latihan: ${benar} dari ${kartu.length} soal benar.`;
  }

  /** Tampilkan soal ke-`ke` (0-based) dalam paket. */
  function tampilkanSoal(paket, ke, { gulir = false } = {}) {
    const kartu = [...paket.querySelectorAll('.paket-kartu > .soal')];
    if (!kartu.length) return;
    ke = Math.max(0, Math.min(kartu.length - 1, ke));
    paket.dataset.aktif = String(ke);
    kartu.forEach((c, i) => (c.hidden = i !== ke));
    paket.querySelectorAll('.nomor-soal').forEach((b, i) => {
      if (i === ke) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    paket.querySelector('[data-geser="-1"]').disabled = ke === 0;
    paket.querySelector('[data-geser="1"]').disabled = ke === kartu.length - 1;
    paket.querySelector('.paket-ke').textContent = String(ke + 1);
    // Bila awal paket sudah tergulir lewat (mis. setelah membaca pembahasan panjang), naikkan lagi
    if (gulir && paket.getBoundingClientRect().top < 72) paket.scrollIntoView({ block: 'start' });
  }

  /** Kosongkan soal yang belum benar dan tampilkan yang pertama, untuk dikerjakan lagi. */
  function ulangiBelumBenar(paket) {
    const kartu = [...paket.querySelectorAll('.paket-kartu > .soal')];
    let pertama = -1;
    kartu.forEach((card, i) => {
      if (statusSoal(card) === 'benar') return;
      Object.assign(card.dataset, { pilihan: '', terbuka: '0', dilihat: '0' });
      perbaruiSoal(card);
      if (pertama < 0) pertama = i;
    });
    if (pertama >= 0) tampilkanSoal(paket, pertama, { gulir: true });
    aturSemua(false);
  }

  // Tombol "Buka semua kunci"
  const tombolSemua = document.querySelector('[data-aksi="semua"]');
  const petunjuk = document.getElementById('petunjuk-latihan');
  function aturSemua(buka) {
    if (!tombolSemua) return;
    tombolSemua.dataset.terbuka = buka ? '1' : '0';
    tombolSemua.innerHTML = buka ? LABEL_SEMUA.tutup : LABEL_SEMUA.buka;
    if (petunjuk) petunjuk.innerHTML = buka ? PETUNJUK_BUKA : PETUNJUK_TUTUP;
  }
  tombolSemua?.addEventListener('click', () => {
    const buka = tombolSemua.dataset.terbuka !== '1';
    wadah.querySelectorAll('.soal').forEach((card) => {
      card.dataset.terbuka = buka ? '1' : '0';
      if (buka) card.dataset.dilihat = '1';
      perbaruiSoal(card);
    });
    aturSemua(buka);
  });

  wadah.addEventListener('click', (e) => {
    const paket = e.target.closest('.paket-soal');
    const nomor = e.target.closest('.nomor-soal');
    const geser = e.target.closest('[data-geser]');
    if (paket && nomor) return tampilkanSoal(paket, Number(nomor.dataset.ke));
    if (paket && geser) return tampilkanSoal(paket, Number(paket.dataset.aktif) + Number(geser.dataset.geser), { gulir: true });
    if (paket && e.target.closest('[data-aksi="ulangi"]')) return ulangiBelumBenar(paket);

    const opsi = e.target.closest('.opsi');
    const buka = e.target.closest('.soal-buka');
    const card = e.target.closest('.soal');
    if (!card) return;
    if (opsi) {
      if (card.dataset.dilihat === '1') return; // pilihan dikunci setelah kunci terlihat
      card.dataset.pilihan = card.dataset.pilihan === opsi.dataset.opsi ? '' : opsi.dataset.opsi;
      perbaruiSoal(card);
    } else if (buka) {
      const bukaSekarang = card.dataset.terbuka !== '1';
      card.dataset.terbuka = bukaSekarang ? '1' : '0';
      if (bukaSekarang) card.dataset.dilihat = '1';
      perbaruiSoal(card);
      // Hasil cek tepat di bawah opsi: pastikan terlihat tanpa harus menggulir sendiri
      const hasil = card.querySelector('.soal-hasil');
      if (bukaSekarang && hasil.getBoundingClientRect().bottom > innerHeight - 16) {
        hasil.scrollIntoView({ block: 'center', behavior: kurangiGerak.matches ? 'auto' : 'smooth' });
      }
    }
  });
}
