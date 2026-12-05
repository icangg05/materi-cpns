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
import { KisiSubtes } from '../komponen/KisiDialog.jsx';
import { useAwal } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { bacaSesi, tulisSesi } from '../lib/penyimpanan.js';
import { html } from '../lib/teks.js';
import { url, aksen, adaIsi, jumlahSoal, strukturKisi, statsMateri } from '../../shared/materi.js';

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
  const { materi } = useAwal();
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
  // /subtes/<id>/referensi (rute tetap, bukan :bab)
  const diReferensi = useLocation().pathname.replace(/\/+$/, '') === url.referensi(subtes.id);
  const aktifKey = s ? `${b.id}/${s.id}` : diReferensi ? 'referensi' : 'ringkasan';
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
  const tocProps = { subtes, struktur, aktifKey, buka, onUbah: ubahToc, langsung, referensi: m?.referensi };
  const jejak = s ? [{ label: b.judul, href: url.bab(subtes.id, b.id) }, { label: s.judul }] : diReferensi ? [{ label: 'Referensi' }] : [];

  return (
    <div className="min-h-screen">
      <LewatiKonten ke="isi" />
      {/* Di HP, "Daftar Materi" ada di header yang menempel, jadi selalu terjangkau saat membaca */}
      <Header aktif={subtes.id} kisiSubtes={subtes.id} kisiTopik={kisiTopik} onDaftar={adaBab ? () => drawer.buka() : undefined} />
      <main>
        <Pita subtes={subtes} adaBab={adaBab} jejak={jejak} kisiTopik={kisiTopik} />
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
          <div className={adaBab ? 'lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-10' : ''}>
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

/** Pesan "materi gagal dimuat" untuk subtes yang file materinya rusak. */
function MateriGagal() {
  return (
    <div className="max-w-xl rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900 sm:p-6" role="alert">
      <h1 tabIndex={-1} className="flex items-center gap-2 text-lg font-bold focus:outline-hidden"><Ikon n="penting" className="h-5 w-5 shrink-0" /> Materi gagal dimuat</h1>
      <p className="mt-1">File materinya rusak atau tidak ditemukan di server, jadi tidak bisa ditampilkan. File materinya perlu diperiksa.</p>
      <Link to="/" className="mt-4 inline-flex min-h-[44px] items-center rounded-full text-sm font-semibold text-red-800 underline-offset-4 hover:underline">Ke beranda</Link>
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
  const { kisi, materi: semua } = useAwal();
  const location = useLocation();
  const navigate = useNavigate();
  const a = aksen(subtes.id);
  useJudul(`${subtes.kode} | ${subtes.nama} · ${SITUS}`);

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

  if (gagal) return <MateriGagal />;

  const st = statsMateri(materi);
  // Dihitung per poin kisi-kisi, bukan per subbab: "22 dari 22 materi" terbaca lengkap padahal
  // ada poin yang belum punya materi sama sekali
  const poinTerisi = struktur.poin.filter((p) => p.bab.length).length;
  const statistik = [
    `${poinTerisi} dari ${struktur.poin.length} poin kisi-kisi terisi`,
    st.tersedia < st.subbab ? `${st.tersedia} dari ${st.subbab} subbab tersedia` : `${st.subbab} subbab`,
    st.soal ? `${st.soal} latihan soal` : '',
  ].filter(Boolean).join(' · ');
  // Subtes yang belum punya materi menawarkan subtes lain yang sudah berisi, supaya tidak buntu
  const subtesLain = adaBab ? [] : kisi.subtes.filter((x) => x.id !== subtes.id && (semua[x.id]?.bab || []).length);

  // Kunci kartu yang bisa dibuka (poin berisi materi, Materi lainnya bila ada, lalu materi khusus)
  const bisaBuka = [
    ...struktur.poin.filter((p) => p.bab.length).map((p) => p.topik.id),
    ...(struktur.lain.length ? ['lain'] : []),
    ...struktur.khusus.map((e) => kunciKhusus(e.bab)),
  ];
  const semuaBuka = bisaBuka.length > 0 && bisaBuka.every((k) => buka.has(k));

  // Baris subbab menjorok sejajar nama poin (setelah ubin nomor) di layar sm ke atas
  const barisSub = (b, s) => {
    const isi = adaIsi(s);
    const nSoal = jumlahSoal(s);
    return (
      <li key={s.id}>
        <Link to={url.subbab(subtes.id, b.id, s.id)} className={`flex min-h-[56px] items-center gap-3 px-4 py-2.5 transition hover:bg-slate-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400 sm:pl-16 sm:pr-5 ${isi ? '' : 'bg-slate-50/60'}`}>
          <div className="min-w-0 flex-1">
            <p className={`font-semibold ${isi ? 'text-slate-900' : 'text-slate-600'}`}>{s.judul}</p>
            {s.subjudul && <p className="line-clamp-2 text-sm leading-snug text-slate-600">{s.subjudul}</p>}
          </div>
          {!isi ? (
            <span className="shrink-0 text-xs text-slate-600">Segera hadir</span>
          ) : (
            <>
              {nSoal > 0 && <span className="shrink-0 text-xs tabular-nums text-slate-600">{nSoal} soal</span>}
              <Ikon n="chevron" className="h-4 w-4 shrink-0 text-slate-500" />
            </>
          )}
        </Link>
      </li>
    );
  };

  // Satu bab di dalam kartu poin. Poin tunggal: judul poin sudah menjadi judul materinya, jadi
  // langsung deskripsi lalu subbab (materi khusus: deskripsinya sudah tampil di baris kartu)
  const blokBab = (b, tunggal, idJudulPoin, khusus) => (
    <section key={b.id} id={`bab-${b.id}`} className="kartu-sorot scroll-mt-24 border-t border-slate-200" aria-labelledby={tunggal ? idJudulPoin : `judul-bab-${b.id}`}>
      {tunggal ? (
        !khusus && b.deskripsi && <p className="border-b border-slate-100 px-4 py-3 text-[13.5px] text-slate-700 sm:pl-16 sm:pr-5" dangerouslySetInnerHTML={html(b.deskripsi)} />
      ) : (
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 sm:pl-16 sm:pr-5">
          <h3 id={`judul-bab-${b.id}`} className="flex items-center gap-2 font-bold leading-6 text-korpri-900">
            <Ikon n="buku" className="h-4 w-4 shrink-0 text-korpri-600" /> {b.judul}
          </h3>
          {b.deskripsi && <p className="mt-0.5 text-[13.5px] text-slate-700" dangerouslySetInnerHTML={html(b.deskripsi)} />}
        </div>
      )}
      <ul role="list" className="divide-y divide-slate-100">{(b.subbab || []).map((s) => barisSub(b, s))}</ul>
    </section>
  );

  /**
   * Kartu satu poin kisi-kisi. Isi <summary> hanya span, judul (h2), dan ikon (konten yang sah di
   * summary); tata letaknya diatur grid: ubin nomor di kolom 1, nama + keterangan di kolom 2.
   * Kartu materi khusus (`khusus`): ubin bintang emas, judul h3 di bawah judul bagiannya, dan
   * keterangannya deskripsi bab.
   */
  const kartuPoin = ({ kunci, no, nama, topik, daftarBab, tunggal, khusus = false }) => {
    const idJudul = `judul-poin-${kunci}`;
    const warnaUbin = khusus ? 'bg-emas-500 text-korpri-950' : daftarBab.length ? 'bg-korpri-700 text-emas-300' : 'bg-slate-200 text-slate-600';
    const ubin = (
      <span className={`row-span-3 grid h-8 w-8 place-items-center rounded-md font-display font-extrabold tabular-nums ${warnaUbin}`} aria-hidden="true">
        {no || <Ikon n={khusus ? 'bintang' : 'buku'} className="h-4 w-4" />}
      </span>
    );
    const Judul = khusus ? 'h3' : 'h2';
    const judul = (
      <Judul id={idJudul} className={`col-start-2 text-lg font-bold leading-8 ${daftarBab.length ? 'text-slate-900' : 'text-slate-700'}`}>
        {no ? <span className="sr-only">Poin {no} kisi-kisi: </span> : null}{nama}
      </Judul>
    );
    const ket = topik ? (
      <span className="col-start-2 block text-sm leading-snug text-slate-600">
        <span className={`font-semibold ${a.teks}`}>±{topik.jumlah} soal di ujian</span> · Bentuk soal: {topik.bentuk.join('; ')}
      </span>
    ) : khusus && daftarBab[0].bab.deskripsi ? (
      <span className="col-start-2 block text-sm leading-snug text-slate-600" dangerouslySetInnerHTML={html(daftarBab[0].bab.deskripsi)} />
    ) : null;
    const grid = 'grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 px-4 py-3.5 sm:px-5';

    if (!daftarBab.length) {
      return (
        <section key={kunci} id={`poin-${kunci}`} className="scroll-mt-24 rounded-xl border border-slate-200 bg-white/70 shadow-xs" aria-labelledby={idJudul}>
          <div className={grid}>
            {ubin}
            {judul}
            {ket}
            <span className="col-start-3 row-span-3 row-start-1 mt-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">Segera hadir</span>
          </div>
        </section>
      );
    }

    const s = statsMateri({ bab: daftarBab.map((e) => e.bab) });
    const status = s.tersedia
      ? [
          !tunggal ? `${daftarBab.length} bab` : '',
          s.tersedia === s.subbab ? `${s.subbab} subbab` : `${s.tersedia} dari ${s.subbab} subbab`,
          s.soal ? `${s.soal} latihan soal` : '',
        ].filter(Boolean).join(' · ')
      : 'Materi segera hadir';
    const terbuka = buka.has(kunci);
    return (
      <section key={kunci} id={`poin-${kunci}`} className="kartu-sorot scroll-mt-24 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs" aria-labelledby={idJudul}>
        <details className={`ringkasan-poin group/poin ${langsung ? 'langsung' : ''}`} open={terbuka}>
          <summary
            onClick={(e) => {
              // Buka-tutup diatur state (diingat per entri riwayat), bukan perilaku bawaan <details>
              e.preventDefault();
              ubah(kunci);
            }}
            className={`${grid} cursor-pointer transition hover:bg-slate-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400`}
          >
            {ubin}
            {judul}
            {ket}
            <span className={`col-start-2 mt-1.5 flex items-center gap-1.5 text-xs font-semibold ${s.tersedia ? 'text-korpri-700' : 'text-slate-600'}`}>
              <Ikon n="buku" className="h-3.5 w-3.5 shrink-0" /> {status}
            </span>
            <Ikon n="chevronBawah" className="col-start-3 row-span-3 row-start-1 mt-1.5 h-5 w-5 text-slate-500 transition-transform duration-200 group-open/poin:rotate-180" />
          </summary>
          {daftarBab.map((e) => blokBab(e.bab, tunggal, idJudul, khusus))}
        </details>
      </section>
    );
  };

  return (
    <>
      {tidakDitemukan && (
        <p className="mb-5 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900" role="status">
          <Ikon n="info" className="h-5 w-5 shrink-0" /> Bagian yang dicari tidak ditemukan. Berikut ringkasan materi {subtes.kode}.
        </p>
      )}
      <header className="mb-8">
        <h1 className="text-[1.575rem] font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl/9" tabIndex={-1}>Materi {subtes.kode}</h1>
        <p className="mt-2 max-w-baca leading-relaxed text-slate-700">{subtes.deskripsi}</p>
        {adaBab && <p className="mt-3 text-sm leading-relaxed text-slate-600">{statistik}</p>}
        {pertamaIsi && (
          <Link to={url.subbab(subtes.id, pertamaIsi.bab.id, pertamaIsi.sub.id)} className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-korpri-700 px-4 py-2 font-display text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300">
            <span>Mulai dari {pertamaIsi.bab.judul}: {pertamaIsi.sub.judul}</span>
            <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
          </Link>
        )}
      </header>
      {/* Halaman khusus semua referensi subtes ini (video dan PDF/teks dipisah), bila ada */}
      {(materi?.referensi?.video || 0) + (materi?.referensi?.teks || 0) > 0 && (
        <Link to={url.referensi(subtes.id)} className="group mb-8 flex items-center gap-4 rounded-2xl border border-slate-300 bg-white p-4 shadow-xs transition hover:border-korpri-300 hover:shadow-md focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-200 sm:p-5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-korpri-50 text-korpri-700 ring-1 ring-inset ring-korpri-200" aria-hidden="true">
            <Ikon n="pustaka" className="h-6 w-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base font-bold leading-snug text-slate-900">Semua referensi {subtes.kode}</span>
            <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-700">
              <span className="inline-flex items-center gap-1.5"><Ikon n="video" className="h-4 w-4 shrink-0 text-korpri-600" />{materi.referensi.video} video</span>
              <span className="inline-flex items-center gap-1.5"><Ikon n="dokumen" className="h-4 w-4 shrink-0 text-korpri-600" />{materi.referensi.teks} PDF &amp; teks</span>
            </span>
          </span>
          <Ikon n="panahKanan" className="h-5 w-5 shrink-0 text-korpri-700 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
      {adaBab ? (
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-sm text-slate-600">Ketuk poin untuk melihat daftar materinya.</p>
            {bisaBuka.length > 1 && (
              <button type="button" onClick={() => setBuka(semuaBuka ? new Set() : new Set(bisaBuka))} className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-2 text-sm font-bold text-korpri-700 transition hover:bg-korpri-50 hover:text-korpri-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
                {semuaBuka ? 'Tutup semua' : 'Buka semua'}
              </button>
            )}
          </div>
          <div className="space-y-3">
            {struktur.poin.map((p) =>
              kartuPoin({
                kunci: p.topik.id,
                no: p.no,
                // Poin tunggal memakai ejaan judul babnya ("Bela Negara"), sama dengan daftar materi
                nama: p.tunggal ? p.bab[0].bab.judul : p.topik.nama,
                topik: p.topik,
                daftarBab: p.bab,
                tunggal: p.tunggal,
              })
            )}
            {struktur.lain.length > 0 && kartuPoin({ kunci: 'lain', no: 0, nama: 'Materi lainnya', topik: null, daftarBab: struktur.lain, tunggal: false })}
          </div>
          {struktur.khusus.length > 0 && (
            // Materi di luar poin kisi-kisi (strategi, teknik menjawab): satu kartu per bab
            <section aria-labelledby="judul-khusus" className="mt-8">
              <h2 id="judul-khusus" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-korpri-900">
                <Ikon n="bintang" className="h-5 w-5 shrink-0 text-emas-600" /> Materi khusus
              </h2>
              <p className="mb-3 mt-0.5 text-sm text-slate-600">Strategi dan latihan tambahan di luar poin kisi-kisi.</p>
              <div className="space-y-3">
                {struktur.khusus.map((e) => kartuPoin({ kunci: kunciKhusus(e.bab), no: 0, nama: e.bab.judul, topik: null, daftarBab: [e], tunggal: true, khusus: true }))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <section aria-labelledby="judul-kosong">
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs px-4 py-4 sm:px-5">
              <h2 id="judul-kosong" className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Ikon n="buku" className="h-5 w-5 shrink-0 text-emas-700" /> Materi {subtes.kode} sedang disiapkan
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
