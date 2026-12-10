// Tata letak halaman subtes (ringkasan & subbab): header, pita, sidebar daftar materi, drawer seluler.
// Tata letak ini tetap terpasang selama berpindah subbab, jadi daftar materi tidak melompat dan
// keadaan buka-tutupnya terjaga; hanya isi di kanan (Outlet) yang berganti.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, Navigate, Outlet, useLocation, useNavigate, useOutletContext, useParams } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { Header, Footer, Pita, LewatiKonten } from '../komponen/Bingkai.jsx';
import { Toc } from '../komponen/Toc.jsx';
import { Dialog, useDialog } from '../komponen/Dialog.jsx';
import { KisiSubtes, IsiPoin, StatusPoin, GRID_POIN } from '../komponen/KisiDialog.jsx';
import { SegeraHadir, Rangkai, CentangDibaca } from '../komponen/Label.jsx';
import { useDibaca } from '../lib/dibaca.js';
import { useAwal } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { bacaSesi, tulisSesi, bacaTerakhir } from '../lib/penyimpanan.js';
import { html } from '../lib/teks.js';
import { url, aksen, adaIsi, jumlahSoal, strukturKisi, statsMateri, bagianJumlah, namaPoin, kelompokkanPoin } from '../../shared/materi.js';
import { rentangDurasi } from '../../shared/latihan.js';

const KUNCI_TOC = 'cpns2026.toc'; // { buka: {idBab | "poin:<id>": bool}, gulir: {sidebar|drawer: {atas}} }

/** Kunci menu daftar materi: anggota tingkat atas, dan untuk bab di dalam poin: induk + saudaranya. */
function keluargaToc(struktur) {
  const atas = [];
  const anak = new Map();
  const grup = (k, daftar) => {
    atas.push(k);
    const ids = daftar.map((e) => e.bab.id);
    for (const id of ids) anak.set(id, { induk: k, saudara: ids });
  };
  for (const p of struktur.poin) {
    if (p.tunggal) atas.push(p.bab[0].bab.id);
    else if (p.bab.length) grup(`poin:${p.topik.id}`, p.bab);
  }
  if (struktur.lain.length) grup('poin:lain', struktur.lain);
  for (const e of struktur.khusus) atas.push(e.bab.id);
  return {
    induk: (k) => anak.get(k)?.induk || '',
    saudara: (k) => (anak.get(k)?.saudara || atas).filter((x) => x !== k),
  };
}

export default function SubtesLayout() {
  const { id } = useParams();
  const { kisi } = useAwal();
  const location = useLocation();
  // /subtes/TWK → /subtes/twk
  if (id !== id.toLowerCase()) {
    return <Navigate replace to={location.pathname.replace(id, id.toLowerCase()) + location.search + location.hash} />;
  }
  const subtes = kisi.subtes.find((s) => s.id === id);
  if (!subtes) return <SubtesTidakAda />;
  return <TataLetakSubtes key={subtes.id} subtes={subtes} />;
}

function SubtesTidakAda() {
  const { kisi } = useAwal();
  useJudul(`Subtes tidak ditemukan | ${SITUS}`);
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 px-4 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <h1 tabIndex={-1} className="text-2xl font-extrabold text-korpri-900 focus:outline-hidden">Subtes tidak ditemukan</h1>
          <p className="mt-2 text-slate-700">Pilih salah satu subtes berikut:</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {kisi.subtes.map((s) => (
              <Link key={s.id} to={url.subtes(s.id)} className={`inline-flex min-h-[48px] items-center justify-center rounded-full px-4 font-display font-bold ${aksen(s.id).tombol}`}>{s.kode}</Link>
            ))}
          </div>
          <Link to="/" className="mt-6 inline-block text-sm font-semibold text-korpri-700 hover:underline">Kembali ke beranda</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function TataLetakSubtes({ subtes }) {
  const { materi, latihan } = useAwal();
  const params = useParams();
  const m = materi[subtes.id];
  const gagal = Boolean(m?.gagal);
  const struktur = useMemo(() => strukturKisi(subtes, m), [subtes, m]);
  const keluarga = useMemo(() => keluargaToc(struktur), [struktur]);
  // Urutan datar semua subbab mengikuti kisi-kisi (navigasi Sebelumnya/Berikutnya)
  const urutan = useMemo(() => struktur.urutan.flatMap((e) => (e.bab.subbab || []).map((sub) => ({ bab: e.bab, sub }))), [struktur]);
  const pertamaIsi = urutan.find((u) => adaIsi(u.sub)) || null;
  const adaBab = struktur.urutan.length > 0;

  // Halaman yang sedang tampil menurut alamat (dicocokkan dengan kerangka materi)
  const b = params.bab ? (m?.bab || []).find((x) => x.id === params.bab) : null;
  const s = b && params.sub ? (b.subbab || []).find((x) => x.id === params.sub) : null;
  const tidakDitemukan = Boolean(params.bab) && (params.sub ? !s : !b);
  // /subtes/<id>/referensi dan /subtes/<id>/latihan (rute tetap, bukan :bab)
  const jalur = useLocation().pathname.replace(/\/+$/, '');
  const diReferensi = jalur === url.referensi(subtes.id);
  const diLatihan = jalur === url.latihan(subtes.id);
  const aktifKey = s ? `${b.id}/${s.id}` : diReferensi ? 'referensi' : diLatihan ? 'latihan' : 'ringkasan';
  const poin = s ? struktur.info(b)?.poin || null : null;
  const kisiTopik = poin?.topik.id || '';

  // ---- Daftar materi: akordeon, diingat selama tab terbuka ----
  const toc = useRef(null);
  if (!toc.current) {
    const t = bacaSesi(KUNCI_TOC);
    toc.current = { buka: t.buka || {}, gulir: t.gulir || {} };
  }
  const [buka, setBuka] = useState(toc.current.buka);
  const [langsung, setLangsung] = useState(true);
  const [aktifLalu, setAktifLalu] = useState(null);
  if (aktifKey !== aktifLalu) {
    // Poin & bab yang sedang dibaca dibuka (saudaranya ditutup), tanpa animasi
    setAktifLalu(aktifKey);
    const babAktif = s ? b.id : '';
    if (babAktif) {
      const baru = { ...buka };
      for (const k of [keluarga.induk(babAktif), babAktif].filter(Boolean)) {
        baru[k] = true;
        for (const x of keluarga.saudara(k)) baru[x] = false;
      }
      setBuka(baru);
    }
    setLangsung(true);
  }
  useEffect(() => {
    if (!langsung) return;
    const r = requestAnimationFrame(() => setLangsung(false));
    return () => cancelAnimationFrame(r);
  }, [langsung]);
  const simpanToc = () => tulisSesi(KUNCI_TOC, toc.current);
  useEffect(() => {
    toc.current.buka = buka;
    simpanToc();
  }, [buka]);
  useEffect(() => {
    addEventListener('pagehide', simpanToc);
    return () => removeEventListener('pagehide', simpanToc);
  }, []);

  function ubahToc(k, summary) {
    if (buka[k]) {
      setBuka({ ...buka, [k]: false });
      return;
    }
    // Saudara di atas ditutup seketika dan daftar digulir balik, supaya menu yang diklik tidak
    // melompat dari bawah kursor; saudara di bawahnya menutup dengan animasi biasa
    const baru = { ...buka, [k]: true };
    const w = summary.closest('[data-toc-gulir]');
    const atas = summary.getBoundingClientRect().top;
    const instan = [];
    for (const x of keluarga.saudara(k)) {
      if (!buka[x]) continue;
      baru[x] = false;
      const el = w?.querySelector(`details[data-toc="${CSS.escape(x)}"]`);
      if (el && el.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING) {
        el.classList.add('langsung');
        instan.push(el);
      }
    }
    flushSync(() => setBuka(baru));
    if (w) w.scrollTop += summary.getBoundingClientRect().top - atas;
    requestAnimationFrame(() => instan.forEach((el) => el.classList.remove('langsung')));
  }

  // ---- Posisi gulir daftar materi ----
  // Menu aktif yang tidak terlihat (baru membuka halaman, atau pindah lewat tombol Berikutnya)
  // digulir sampai berada di sepertiga atas wadahnya. Drawer yang tertutup diatur saat dibuka.
  const sidebar = useRef(null);
  const isiDrawer = useRef(null);
  const posisikan = (w, pulihkan) => {
    if (!w || !w.getClientRects().length) return;
    const nama = w.dataset.tocGulir;
    if (pulihkan) w.scrollTop = toc.current.gulir[nama]?.atas || 0;
    const aktif = w.querySelector('a[aria-current="page"]');
    if (aktif) {
      const t = aktif.getBoundingClientRect().top - w.getBoundingClientRect().top;
      if (t < 0 || t + aktif.offsetHeight > w.clientHeight) w.scrollTop += t - w.clientHeight / 3;
    }
    toc.current.gulir[nama] = { atas: w.scrollTop };
  };
  const pertama = useRef(true);
  useLayoutEffect(() => {
    posisikan(sidebar.current, pertama.current);
    pertama.current = false;
  }, [aktifKey]);
  const catatGulir = (e) => {
    const w = e.currentTarget;
    if (w.getClientRects().length) toc.current.gulir[w.dataset.tocGulir] = { atas: w.scrollTop };
  };

  // ---- Drawer daftar materi (seluler) ----
  const drawer = useDialog('drawer');
  const tutupDrawer = useRef(drawer.tutup);
  tutupDrawer.current = drawer.tutup;
  useEffect(() => {
    // Tutup otomatis jika layar melebar ke mode desktop
    const mq = matchMedia('(min-width: 1024px)');
    const saatUbah = (e) => e.matches && tutupDrawer.current();
    mq.addEventListener('change', saatUbah);
    return () => mq.removeEventListener('change', saatUbah);
  }, []);

  const konteks = { subtes, materi: m, gagal, struktur, urutan, pertamaIsi, adaBab, b, s, poin, tidakDitemukan };
  const tocProps = { subtes, struktur, aktifKey, buka, onUbah: ubahToc, langsung, referensi: m?.referensi, nLatihan: (latihan?.[subtes.id] || []).length };
  const jejak = s ? [{ label: b.judul, href: url.bab(subtes.id, b.id) }, { label: s.judul }] : diReferensi ? [{ label: 'Referensi' }] : diLatihan ? [{ label: 'Mini Tryout' }] : [];

  return (
    // Kolom setinggi layar: di halaman pendek (mis. daftar Mini Tryout) footer tetap di dasar layar
    <div className="flex min-h-screen flex-col">
      <LewatiKonten ke="isi" />
      {/* Di HP, "Daftar Materi" ada di header yang menempel, jadi selalu terjangkau saat membaca */}
      <Header aktif={subtes.id} kisiSubtes={subtes.id} kisiTopik={kisiTopik} onDaftar={adaBab ? () => drawer.buka() : undefined} />
      <main className="flex-1">
        <Pita subtes={subtes} jejak={jejak} />
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
          <div className={adaBab ? 'lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[18.5rem_minmax(0,1fr)]' : ''}>
            {adaBab && (
              <aside className="hidden lg:block" aria-label="Daftar materi">
                <div ref={sidebar} data-toc-gulir="sidebar" onScroll={catatGulir} className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
                  <Toc {...tocProps} />
                </div>
              </aside>
            )}
            <div id="isi" className="min-w-0 focus:outline-hidden" tabIndex={-1}>
              <Outlet context={konteks} />
            </div>
          </div>
        </div>
      </main>
      <Footer />
      {adaBab && (
        <Dialog
          terbuka={drawer.terbuka}
          onTutup={drawer.tutup}
          onBuka={() => posisikan(isiDrawer.current, true)}
          latar
          labelledBy="drawer-judul"
          className="drawer m-0 h-[100dvh] max-h-[100dvh] w-[min(88vw,22rem)] max-w-none overflow-hidden bg-white p-0 text-slate-800 shadow-2xl"
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <p id="drawer-judul" className="font-display text-base font-extrabold text-korpri-900">Daftar Materi</p>
              <button type="button" onClick={drawer.tutup} className="grid h-11 w-11 place-items-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup daftar materi">
                <Ikon n="tutup" />
              </button>
            </div>
            <div ref={isiDrawer} data-toc-gulir="drawer" onScroll={catatGulir} className="flex-1 overflow-y-auto overscroll-contain p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Toc {...tocProps} />
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/** Data tata letak subtes untuk halaman di dalamnya (ringkasan, subbab). */
export const useSubtes = () => useOutletContext();

/** Pesan "materi gagal dimuat" untuk subtes yang file materinya rusak (judul h1 halaman ada di pita). */
function MateriGagal({ kode }) {
  return (
    <div className="max-w-xl rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900 sm:p-6" role="alert">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Ikon n="penting" className="h-5 w-5 shrink-0" /> Materi {kode} gagal dimuat</h2>
      <p className="mt-1">Coba muat ulang halaman. Kalau masih gagal, file materinya rusak atau tidak ada di server dan perlu diperiksa.</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={() => window.location.reload()} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-red-800 ring-1 ring-inset ring-red-300 transition hover:bg-red-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-red-400">
          <Ikon n="ulang" className="h-4 w-4" /> Muat ulang
        </button>
        <Link to="/" className="inline-flex min-h-[44px] items-center rounded-full text-sm font-semibold text-red-800 underline-offset-4 hover:underline">Ke beranda</Link>
      </div>
    </div>
  );
}

const KUNCI_RINGKASAN = 'cpns2026.ringkasan'; // { [location.key]: [id poin yang terbuka] }

/** Kunci kartu bab materi khusus di ringkasan (id section: poin-khusus-<id bab>). */
const kunciKhusus = (bab) => `khusus-${bab.id}`;

/**
 * Kartu yang dituju alamat: #poin-<id>, atau kartu tempat bab #bab-<id> berada ('lain' = Materi
 * lainnya, 'khusus-<id bab>' = kartu materi khusus).
 */
function poinDariHash(hash, struktur) {
  let h = '';
  try {
    h = decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
  if (h.startsWith('poin-')) {
    const id = h.slice(5);
    if (struktur.poin.some((p) => p.topik.id === id && p.bab.length)) return id;
    if (id === 'lain' && struktur.lain.length) return id;
    return struktur.khusus.some((e) => kunciKhusus(e.bab) === id) ? id : '';
  }
  if (h.startsWith('bab-')) {
    const id = h.slice(4);
    const p = struktur.poin.find((x) => x.bab.some((e) => e.bab.id === id));
    if (p) return p.topik.id;
    if (struktur.lain.some((e) => e.bab.id === id)) return 'lain';
    const k = struktur.khusus.find((e) => e.bab.id === id);
    if (k) return kunciKhusus(k.bab);
  }
  return '';
}

/**
 * Ringkasan subtes: awalnya hanya daftar poin kisi-kisi (nomor, nama, perkiraan soal, bentuk soal,
 * jumlah materi). Poin yang diketuk terbuka menampilkan rincian materinya: subbab (poin tunggal)
 * atau bab-bab beserta subbabnya (mis. 4 konsensus → Pancasila, UUD 1945, ...).
 * Poin yang terbuka diingat per entri riwayat, jadi Kembali dari subbab memulihkan daftar dan posisi
 * gulirnya; membuka subtes lewat tautan biasa selalu mulai dari daftar poin saja. Alamat #poin-<id>
 * dan #bab-<id> membuka poinnya lebih dulu, lalu digulir ke sana (PengelolaGulir).
 */
export function Ringkasan() {
  const { subtes, materi, gagal, struktur, pertamaIsi, adaBab, tidakDitemukan } = useSubtes();
  const { kisi, materi: semua, latihan } = useAwal();
  const location = useLocation();
  const navigate = useNavigate();
  useJudul(`${subtes.kode} | ${subtes.nama} · ${SITUS}`);
  const dibaca = useDibaca(subtes.id);

  // ---- Poin yang terbuka ----
  // Kunci "default" = entri tanpa state (alamat diketik/dibuka dari luar), bisa dipakai bersama
  // beberapa entri, jadi tidak disimpan (sama seperti posisi gulir di PengelolaGulir)
  const [buka, setBuka] = useState(() => {
    const simpan = location.key !== 'default' ? bacaSesi(KUNCI_RINGKASAN)[location.key] : null;
    const awal = new Set(Array.isArray(simpan) ? simpan : []);
    const t = poinDariHash(location.hash, struktur);
    if (t) awal.add(t);
    return awal;
  });
  // Pindah ke #bab-/#poin- di halaman ini (mis. dari modal kisi-kisi): poinnya dibuka tanpa animasi,
  // supaya posisinya sudah benar saat digulir ke sana
  const [hashLalu, setHashLalu] = useState(location.hash);
  const [langsung, setLangsung] = useState(false);
  if (location.hash !== hashLalu) {
    setHashLalu(location.hash);
    const t = poinDariHash(location.hash, struktur);
    if (t && !buka.has(t)) {
      setBuka(new Set([...buka, t]));
      setLangsung(true);
    }
  }
  useEffect(() => {
    if (!langsung) return;
    const r = requestAnimationFrame(() => setLangsung(false));
    return () => cancelAnimationFrame(r);
  }, [langsung]);
  useEffect(() => {
    if (location.key === 'default') return;
    const simpan = bacaSesi(KUNCI_RINGKASAN);
    delete simpan[location.key]; // pindah ke urutan terakhir; 50 entri terakhir cukup
    simpan[location.key] = [...buka];
    tulisSesi(KUNCI_RINGKASAN, Object.fromEntries(Object.entries(simpan).slice(-50)));
  }, [buka, location.key]);
  const ubah = (k) => {
    const baru = new Set(buka);
    if (baru.has(k)) baru.delete(k);
    else baru.add(k);
    setBuka(baru);
  };

  // Alamat lama: subtes.html?id=twk#<bab>/<subbab> dialihkan server ke /subtes/twk#<bab>/<subbab>
  useEffect(() => {
    if (!location.hash || tidakDitemukan) return;
    let h = '';
    try {
      h = decodeURIComponent(location.hash.slice(1));
    } catch {
      return;
    }
    const [babId, subId] = h.split('/');
    if (h === 'ringkasan') navigate(location.pathname, { replace: true });
    else if (babId && subId) navigate(url.subbab(subtes.id, babId, subId), { replace: true });
    else if (babId && !document.getElementById(babId) && document.getElementById(`bab-${babId}`)) navigate(`#bab-${babId}`, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gagal) return <MateriGagal kode={subtes.kode} />;

  const st = statsMateri(materi);
  // Dihitung per poin kisi-kisi, bukan per subbab: "22 dari 22 materi" terbaca lengkap padahal
  // ada poin yang belum punya materi sama sekali
  const poinTerisi = struktur.poin.filter((p) => p.bab.length).length;
  const statistik = [`${poinTerisi} dari ${struktur.poin.length} poin kisi-kisi terisi`, ...(st.subbab ? bagianJumlah(st) : [])];
  // Subtes yang belum punya materi menawarkan subtes lain yang sudah berisi, supaya tidak buntu
  const subtesLain = adaBab ? [] : kisi.subtes.filter((x) => x.id !== subtes.id && (semua[x.id]?.bab || []).length);

  // Tombol utama: lanjutkan subbab berisi yang terakhir dibuka di perangkat ini, atau mulai dari awal
  const t = bacaTerakhir(subtes.id);
  const babT = t ? (materi?.bab || []).find((x) => x.id === t.bab) : null;
  const subT = babT ? (babT.subbab || []).find((x) => x.id === t.sub) : null;
  const terakhir = subT && adaIsi(subT) ? { bab: babT, sub: subT } : null;
  const tujuan = terakhir || pertamaIsi;
  const dariAwal = terakhir && pertamaIsi && !(terakhir.bab.id === pertamaIsi.bab.id && terakhir.sub.id === pertamaIsi.sub.id);

  // Kunci kartu yang bisa dibuka (poin berisi materi, Materi lainnya bila ada, lalu materi khusus)
  const bisaBuka = [
    ...struktur.poin.filter((p) => p.bab.length).map((p) => p.topik.id),
    ...(struktur.lain.length ? ['lain'] : []),
    ...struktur.khusus.map((e) => kunciKhusus(e.bab)),
  ];
  const semuaBuka = bisaBuka.length > 0 && bisaBuka.every((k) => buka.has(k));

  // Baris subbab di dalam kartu putih bab (lihat blokBab). Subbab di dalam bab (poin berisi beberapa
  // bab, mis. Empat Konsensus → Pancasila): menjorok sejajar judul bab, dengan garis cabang dari ubin
  // bab, supaya jelas mana judul bab dan mana isinya. Subbab yang belum berisi bukan tautan: tidak ada
  // halaman kosong untuk dibuka. Ringkas: subjudul satu baris (terpotong …), tinggi baris 48px.
  const barisSub = (b, s, cabang = null) => {
    const isi = adaIsi(s);
    const nSoal = jumlahSoal(s);
    const teks = (
      <div className="min-w-0 flex-1">
        <p className={`text-sm leading-snug ${cabang ? 'font-medium' : 'font-semibold'} ${isi ? 'text-slate-900' : 'text-slate-600'}`}>{s.judul}</p>
        {s.subjudul && <p className="truncate text-sm leading-snug text-slate-600">{s.subjudul}</p>}
      </div>
    );
    // Garis cabang: tegak di tengah ubin bab (24px dari tepi kartu), dengan cabang mendatar ke tiap
    // baris; baris terakhir hanya setengah tinggi (└). Pemisah antarbaris mulai dari kolom teks.
    const garis = cabang && (
      <>
        <span className={`absolute left-6 top-0 w-px bg-slate-300 ${cabang.akhir ? 'h-1/2' : 'bottom-0'}`} aria-hidden="true" />
        <span className="absolute left-6 top-1/2 h-px w-3 bg-slate-300" aria-hidden="true" />
      </>
    );
    const tata = cabang
      ? `relative flex min-h-12 items-center gap-3 py-1.5 pl-11 pr-3 ${cabang.awal ? '' : 'after:absolute after:left-11 after:right-0 after:top-0 after:h-px after:bg-slate-200'}`
      : 'flex min-h-12 items-center gap-3 px-3 py-1.5';
    if (!isi) {
      return (
        <li key={s.id} className={tata}>
          {garis}
          {teks}
          <SegeraHadir />
        </li>
      );
    }
    return (
      <li key={s.id}>
        <Link to={url.subbab(subtes.id, b.id, s.id)} className={`${tata} transition hover:bg-korpri-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400`}>
          {garis}
          {teks}
          {nSoal > 0 && <span className="shrink-0 text-sm tabular-nums text-slate-600">{nSoal} soal</span>}
          {dibaca.ada(b.id, s.id) && <CentangDibaca className="h-5 w-5" />}
          <Ikon n="chevron" className="h-4 w-4 shrink-0 text-slate-500" />
        </Link>
      </li>
    );
  };

  // Satu bab di dalam panel poin: kartu putih di atas latar panel yang abu-abu, supaya daftar subbab
  // (yang bisa diklik) jelas terpisah dari keterangan poin. Poin tunggal: judul poin sudah menjadi
  // judul materinya, jadi kartunya langsung berisi subbab. Poin berisi beberapa bab: satu kartu per bab,
  // judul bab sebagai kepala kartu (ubin buku, huruf tebal, jumlah subbab, garis bawah) dan
  // subbabnya bercabang di bawahnya.
  const blokBab = (b, tunggal, idJudulPoin) => {
    const subs = b.subbab || [];
    return (
      <section key={b.id} id={`bab-${b.id}`} className="kartu-sorot scroll-mt-24 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs" aria-labelledby={tunggal ? idJudulPoin : `judul-bab-${b.id}`}>
        {!tunggal && (
          <div className="relative border-b border-slate-200 px-3 py-2">
            {/* Sambungan garis cabang dari bawah ubin bab ke subbab pertama */}
            {subs.length > 0 && <span className="absolute bottom-0 left-6 top-8 w-px bg-slate-300" aria-hidden="true" />}
            <div className="flex items-start gap-2">
              <span className="relative grid h-6 w-6 shrink-0 place-items-center rounded-md bg-korpri-100 text-korpri-700 ring-1 ring-inset ring-korpri-200" aria-hidden="true">
                <Ikon n="buku" className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h4 id={`judul-bab-${b.id}`} className="font-display text-sm font-extrabold leading-6 text-korpri-900">{b.judul}</h4>
                  <span className={`shrink-0 pt-0.5 text-xs tabular-nums ${subs.length && dibaca.jumlah(b) === subs.length ? 'font-semibold text-green-700' : 'text-slate-600'}`}>
                    {dibaca.jumlah(b) ? <>{dibaca.jumlah(b)}/{subs.length}<span className="sr-only"> subbab</span> dibaca</> : `${subs.length} subbab`}
                  </span>
                </div>
                {b.deskripsi && <p className="line-clamp-2 text-sm leading-snug text-slate-700 sm:line-clamp-none" dangerouslySetInnerHTML={html(b.deskripsi)} />}
              </div>
            </div>
          </div>
        )}
        <ul role="list" className={tunggal ? 'divide-y divide-slate-200' : 'pb-1'}>
          {subs.map((s, i) => barisSub(b, s, tunggal ? null : { awal: i === 0, akhir: i === subs.length - 1 }))}
        </ul>
      </section>
    );
  };

  /**
   * Baris satu poin kisi-kisi di dalam kartu daftar poin (semua poin satu kartu, dipisah garis, supaya
   * hemat tempat). Isi barisnya sama dengan modal kisi-kisi (IsiPoin): ubin nomor, nama, jumlah materi,
   * dan perkiraan soal di kanan. Bentuk soal dan deskripsi materi ada di kepala panel saat poin dibuka.
   * Materi khusus: ubin bintang emas. Poin tanpa materi: ubin abu-abu, pil Segera hadir + bentuk soal.
   */
  const kartuPoin = ({ kunci, no, nama, topik, daftarBab, tunggal, khusus = false, Judul = 'h3' }) => {
    const idJudul = `judul-poin-${kunci}`;
    const isiBaris = {
      no,
      ikon: khusus ? 'bintang' : 'buku',
      nama,
      Judul,
      idJudul,
      jumlah: topik ? topik.jumlah : null,
      jenis: khusus ? 'khusus' : daftarBab.length ? 'isi' : 'kosong',
    };
    const pad = 'px-4 py-2.5';
    const bentuk = topik ? topik.bentuk.join('; ') : '';

    if (!daftarBab.length) {
      return (
        <section key={kunci} id={`poin-${kunci}`} className="kartu-sorot scroll-mt-24" aria-labelledby={idJudul}>
          <div className={`${GRID_POIN} ${pad}`}>
            <IsiPoin {...isiBaris} status={<SegeraHadir />} keterangan={bentuk} />
          </div>
        </section>
      );
    }

    // Panel (latar abu-abu): keterangan poin, yaitu deskripsi materi (poin tunggal & materi khusus) dan
    // bentuk soal, menjorok sejajar nama poin; lalu kartu putih daftar subbab yang mulai sejajar ubin
    // nomor (lebih lebar), jadi keterangan dan subbab tidak sejajar dan tidak tertukar. Sama di semua
    // lebar layar.
    const deskripsi = tunggal ? daftarBab[0]?.bab.deskripsi : '';
    return (
      <section key={kunci} id={`poin-${kunci}`} className="kartu-sorot scroll-mt-24" aria-labelledby={idJudul}>
        <details className={`ringkasan-poin group/poin ${langsung ? 'langsung' : ''}`} open={buka.has(kunci)}>
          <summary
            onClick={(e) => {
              // Buka-tutup diatur state (diingat per entri riwayat), bukan perilaku bawaan <details>
              e.preventDefault();
              ubah(kunci);
            }}
            className={`${GRID_POIN} ${pad} cursor-pointer transition hover:bg-slate-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400`}
          >
            <IsiPoin {...isiBaris} status={<StatusPoin daftarBab={daftarBab} tunggal={tunggal} />} panah />
          </summary>
          <div className="space-y-2 border-t border-slate-200 bg-slate-100 px-4 pb-3 pt-2.5">
            {(deskripsi || bentuk) && (
              <div className="space-y-1 pl-10 text-sm leading-snug">
                {deskripsi && <p className="line-clamp-2 text-slate-700 sm:line-clamp-none" dangerouslySetInnerHTML={html(deskripsi)} />}
                {bentuk && (
                  <p className="text-slate-600">
                    <span className="font-semibold text-slate-700">Bentuk soal:</span> {bentuk}
                  </p>
                )}
              </div>
            )}
            {daftarBab.map((e) => blokBab(e.bab, tunggal, idJudul))}
          </div>
        </details>
      </section>
    );
  };

  /** Kartu berisi beberapa baris poin, dipisah garis. */
  const kartu = (isi, kunci) => (
    <div key={kunci} className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {isi}
    </div>
  );

  const kartuDariPoin = (p, Judul) =>
    kartuPoin({
      kunci: p.topik.id,
      no: p.no,
      // Poin tunggal memakai ejaan judul babnya ("Bela Negara"), sama dengan daftar materi
      nama: p.tunggal ? p.bab[0].bab.judul : namaPoin(p.topik),
      topik: p.topik,
      daftarBab: p.bab,
      tunggal: p.tunggal,
      Judul,
    });
  const grup = kelompokkanPoin(struktur.poin);
  const adaReferensi = (materi?.referensi?.video || 0) + (materi?.referensi?.teks || 0) > 0;

  // Pintu ke Mini Tryout subtes ini (daftar Latihan 1, 2, ...). Tampil juga saat belum ada
  // latihannya (berlabel Segera hadir), supaya fiturnya tetap ditemukan dari tiap subtes.
  // Begitu ada latihannya, kartu disorot emas (seperti kartu Kisi-Kisi di beranda) dengan ilustrasi
  // stopwatch latar-tryout.svg; selama belum ada, kartunya netral supaya tidak menonjolkan pintu yang
  // isinya kosong. Ilustrasi punya tempat sendiri di antara teks dan panah, dan disembunyikan saat
  // kartu terlalu sempit (ambang em, ikut ukuran teks) supaya teks tidak terdesak.
  const nLatihan = (latihan?.[subtes.id] || []).length;
  const durasiLatihan = rentangDurasi(subtes.waktu);
  const kartuLatihan = (
    <div className="@container max-w-md">
      <Link
        to={url.latihan(subtes.id)}
        data-latar={nLatihan ? 'tryout' : undefined}
        className={`group flex w-full items-center gap-3 overflow-hidden rounded-xl border py-3 pl-3 pr-4 shadow-xs transition focus:outline-hidden focus-visible:ring-4 ${nLatihan ? 'kartu-latar border-emas-300 bg-emas-50 hover:border-emas-400 hover:bg-emas-100 focus-visible:ring-korpri-300' : 'border-slate-200 bg-white hover:border-korpri-300 hover:shadow-md focus-visible:ring-korpri-200'}`}
      >
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${nLatihan ? 'bg-emas-500 text-korpri-950' : 'bg-korpri-50 text-korpri-700 ring-1 ring-inset ring-korpri-200'}`} aria-hidden="true">
          <Ikon n="pewaktu" className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display font-bold leading-snug text-slate-900">Mini Tryout {subtes.kode} {!nLatihan && <SegeraHadir />}</span>
          <span className={`block text-sm ${nLatihan ? 'text-slate-700' : 'text-slate-600'}`}><Rangkai bagian={[nLatihan ? `${nLatihan} latihan` : '', durasiLatihan].filter(Boolean)} /></span>
        </span>
        {nLatihan > 0 && <img src="/assets/img/latar-tryout.svg" alt="" width="100" height="120" className="-my-3 h-[4.25em] w-auto shrink-0 @max-[21.75em]:hidden" />}
        <Ikon n="panahKanan" className={`h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none ${nLatihan ? 'text-emas-800' : 'text-korpri-700'}`} />
      </Link>
    </div>
  );

  return (
    <>
      {tidakDitemukan && (
        <p className="mb-5 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900" role="status">
          <Ikon n="info" className="h-5 w-5 shrink-0" /> Bagian yang dicari tidak ditemukan. Berikut ringkasan materi {subtes.kode}.
        </p>
      )}
      {adaBab && (
        <div className="mb-6">
          <p className="text-sm text-slate-600"><Rangkai bagian={statistik} /></p>
          {tujuan && (
            <div className="mt-3 flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-4">
              <Link to={url.subbab(subtes.id, tujuan.bab.id, tujuan.sub.id)} className="group flex w-full max-w-md items-center gap-3 rounded-xl bg-korpri-700 py-3 pl-3 pr-4 text-white shadow-xs transition hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/10 ring-1 ring-inset ring-white/15" aria-hidden="true">
                  <Ikon n={terakhir ? 'buku' : 'bendera'} className="h-5 w-5 text-emas-300" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display font-bold leading-snug">{terakhir ? 'Lanjutkan' : 'Mulai belajar'}</span>
                  <span className="line-clamp-2 text-sm text-korpri-100">{tujuan.bab.judul} · {tujuan.sub.judul}</span>
                </span>
                <Ikon n="panahKanan" className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </Link>
              {dariAwal && (
                <Link to={url.subbab(subtes.id, pertamaIsi.bab.id, pertamaIsi.sub.id)} className="inline-flex min-h-[44px] items-center rounded-full px-1 text-sm font-bold text-korpri-700 underline-offset-4 hover:text-korpri-900 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
                  Mulai dari awal
                </Link>
              )}
            </div>
          )}
          <div className="mt-3">{kartuLatihan}</div>
        </div>
      )}
      {adaBab ? (
        <div>
          <section aria-labelledby="judul-poin">
            {/* Judul dan "Buka semua" sebaris; keterangan ± di bawahnya selebar penuh. Tombol 44px
                ditarik -my-2 agar tidak menambah tinggi baris judul. */}
            <div className="mb-3">
              <div className="flex items-center justify-between gap-3">
                <h2 id="judul-poin" className="text-xl font-extrabold tracking-tight text-korpri-900">Poin kisi-kisi</h2>
                {bisaBuka.length > 1 && (
                  <button type="button" onClick={() => setBuka(semuaBuka ? new Set() : new Set(bisaBuka))} className="-my-2 -mr-2 inline-flex min-h-[44px] shrink-0 items-center rounded-full px-2 text-sm font-bold text-korpri-700 transition hover:bg-korpri-50 hover:text-korpri-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
                    {semuaBuka ? 'Tutup semua' : 'Buka semua'}
                  </button>
                )}
              </div>
              <p className="mt-0.5 text-sm text-slate-600">± = perkiraan jumlah soal di ujian</p>
            </div>
            <div className="space-y-4">
              {grup.map((g) =>
                g.kelompok ? (
                  // Poin berkelompok (TIU: Verbal, Numerik, Figural): satu kartu per kelompok
                  <section key={g.kelompok} aria-labelledby={`kelompok-${g.kelompok}`}>
                    <h3 id={`kelompok-${g.kelompok}`} className="mb-1.5 flex items-baseline gap-2 text-base font-bold text-slate-800">
                      {g.kelompok} <span className="text-sm font-semibold tabular-nums text-slate-600">±{g.soal} soal</span>
                    </h3>
                    {kartu(g.poin.map((p) => kartuDariPoin(p, 'h4')))}
                  </section>
                ) : (
                  kartu(g.poin.map((p) => kartuDariPoin(p, 'h3')), 'tanpa-kelompok')
                )
              )}
              {struktur.lain.length > 0 && kartu(kartuPoin({ kunci: 'lain', no: 0, nama: 'Materi lainnya', topik: null, daftarBab: struktur.lain, tunggal: false }), 'lain')}
            </div>
          </section>
          {struktur.khusus.length > 0 && (
            // Materi di luar poin kisi-kisi (strategi, teknik menjawab): satu kartu per bab
            <section aria-labelledby="judul-khusus" className="mt-10">
              <h2 id="judul-khusus" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-korpri-900">
                <Ikon n="bintang" className="h-5 w-5 shrink-0 text-emas-600" /> Materi khusus
              </h2>
              <p className="mb-3 mt-0.5 text-sm text-slate-600">Strategi dan latihan tambahan di luar poin kisi-kisi.</p>
              {kartu(struktur.khusus.map((e) => kartuPoin({ kunci: kunciKhusus(e.bab), no: 0, nama: e.bab.judul, topik: null, daftarBab: [e], tunggal: true, khusus: true })))}
            </section>
          )}
          {/* Halaman khusus semua referensi subtes ini (video dan PDF/teks dipisah), bila ada */}
          {adaReferensi && (
            <Link to={url.referensi(subtes.id)} className="group mt-10 flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-korpri-300 hover:shadow-md focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-200 sm:p-5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-korpri-50 text-korpri-700 ring-1 ring-inset ring-korpri-200" aria-hidden="true">
                <Ikon n="pustaka" className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-bold leading-snug text-slate-900">Semua referensi {subtes.kode}</span>
                <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-700">
                  <span className="inline-flex items-center gap-1.5"><Ikon n="video" className="h-4 w-4 shrink-0 text-korpri-600" />{materi.referensi.video} video</span>
                  <span className="inline-flex items-center gap-1.5"><Ikon n="dokumen" className="h-4 w-4 shrink-0 text-korpri-600" />{materi.referensi.teks} PDF &amp; teks</span>
                </span>
              </span>
              <Ikon n="panahKanan" className="h-5 w-5 shrink-0 text-korpri-700 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {kartuLatihan}
          <section aria-labelledby="judul-kosong">
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-4 sm:px-5">
              <h2 id="judul-kosong" className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-lg font-bold text-slate-900">
                Materi {subtes.kode} sedang disiapkan <SegeraHadir />
              </h2>
              <p className="mt-1 text-slate-700">Rangkuman dan latihan soal ditambahkan bertahap. Sementara itu, ini cakupan kisi-kisinya:</p>
              {subtesLain.length > 0 && (
                <>
                  <p className="mt-4 text-sm font-semibold text-slate-800">Materi yang sudah bisa dipelajari:</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {subtesLain.map((x) => (
                      <Link key={x.id} to={url.subtes(x.id)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-korpri-700 px-4 py-2 font-display text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300">
                        {x.kode}: {x.nama} <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="mt-4">
              <KisiSubtes subtes={subtes} materi={materi} />
            </div>
          </section>
        </div>
      )}
    </>
  );
}

/** /subtes/:id/:bab → bagian bab itu di ringkasan (#bab-<id>); bab yang tidak ada → ringkasan + pemberitahuan. */
export function BabAlih() {
  const { subtes, b } = useSubtes();
  if (b) return <Navigate replace to={url.bab(subtes.id, b.id)} />;
  return <Ringkasan />;
}
