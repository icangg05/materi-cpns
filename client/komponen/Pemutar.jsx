// Pemutar video di dalam web (diminta pengguna 2026-12-11): video YouTube, Google Drive, dan file video
// di proyek diputar dengan satu pemutar. Dipasang sekali di Akar, jadi video tetap jalan saat pindah
// halaman. Dua ukuran:
// - besar: modal di atas halaman, terhubung riwayat browser (useDialog), jadi tombol Kembali, Esc, atau
//   klik latar mengecilkannya. Tombol X menutup dan menghentikan video.
// - kecil: kartu di kanan bawah; halaman di belakangnya tetap bisa dipakai.
// Keduanya satu elemen <dialog> yang sama (showModal ↔ open): iframe yang dipindah tempat akan memuat
// ulang videonya. Karena itu juga komponen Dialog (yang selalu modal) tidak dipakai di sini.
// Di pemutar besar, bilah tombolnya melayang di tepi bawah video (HP tegak: di bawah video, tempatnya selalu
// disediakan), jadi ukuran video tidak pernah berubah; di HP mendatar baris judulnya ikut melayang. Seperti
// YouTube, di layar sentuh sekali ketuk di video langsung menyembunyikan bilahnya dan sekali lagi memunculkannya;
// dengan tetikus bilahnya muncul saat kursor berada di area bilah di bawah. Bilahnya tidak hilang sendiri karena
// waktu (diminta pengguna 2026-12-23). Pintasan papan ketik dan ketuk dua kali tidak mengubahnya (diminta
// pengguna 2026-12-11).
// Baris judul layar besar punya tombol unduh untuk video Drive dan file proyek (diminta pengguna 2026-12-18,
// lib/unduhVideo.js).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Ikon, IkonYouTube } from './Ikon.jsx';
import { useDialog } from './Dialog.jsx';
import { useAwal } from '../data.js';
import { usePantau } from '../lib/pantau.js';
import { pasangVideo, sudahBesar, tutupVideo, useVideo, titikLanjut, tulisPosisi, bacaSubtitle, tulisSubtitle } from '../lib/pemutar.js';
import { pesanGagal, sumberDrive } from '../lib/drive.js';
import { bisaDiunduh, IKON_UNDUH_VIDEO, useUnduhVideo } from '../lib/unduhVideo.js';
import { mesinBerkas, mesinYouTube, BISA_PENUH } from '../lib/mesinVideo.js';
import { formatWaktu, waktuTerbaca } from '../../shared/latihan.js';

const LOMPAT = 10;
const LAJU = [0.75, 1, 1.25, 1.5, 1.75, 2];
const AWAL = { siap: false, main: false, tunggu: false, selesai: false, t: 0, d: 0, muat: 0, laju: 1, bisu: false, suara: 1, subtitle: null, galat: '' };

const FOKUS = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300';
const TOMBOL = `grid h-11 w-11 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/15 active:bg-white/25 disabled:pointer-events-none disabled:opacity-40 ${FOKUS}`;

const KETUK_DUA = 350; // ms antarketukan supaya dihitung ketuk dua kali

/** Elemen yang membuka pemutar: fokus dikembalikan ke sana saat pemutar ditutup. */
let pemicu = null;

/** Fungsi pembuka video: putar(r) dengan r = satu tautan referensi ({url, judul, video}). */
export function usePutarVideo() {
  const { buka } = useDialog('video');
  return (r) => {
    pemicu = document.activeElement;
    // Ikut disimpan di riwayat: halaman yang dimuat ulang (atau Maju) membuka video yang sama
    const membuka = buka({ video: { url: r.url, judul: r.judul, video: r.video } });
    // Langsung besar, tanpa menunggu navigasinya: kalau tidak, pemutar kecil sempat terlihat sekejap
    pasangVideo(r, { otomatis: true, membuka });
  };
}

export function Pemutar() {
  const video = useVideo();
  const dialog = useDialog('video');
  const location = useLocation();
  const navigate = useNavigate();
  // Layar penuh semu (HP, lihat gantiPenuh): entri riwayat sendiri di atas entri pemutar besar, jadi tombol/gestur
  // Kembali hanya keluar dari layar penuhnya, seperti layar penuh browser
  const semu = dialog.terbuka && Boolean(location.state?.penuhSemu);
  const idx = () => window.history.state?.idx ?? 0;
  function aturSemu(ya) {
    if (ya === semu) return;
    const di = location.pathname + location.search + location.hash;
    if (ya) navigate(di, { state: { ...location.state, penuhSemu: true } });
    else if (idx() > 0) navigate(-1);
    else navigate(di, { replace: true, state: { ...location.state, penuhSemu: false } });
  }
  /** Pemutar besar ditutup/dikecilkan: entri layar penuh semunya ikut dilewati. */
  const tutupBesar = () => (semu && idx() > 1 ? navigate(-2) : dialog.tutup());

  useEffect(() => {
    if (dialog.state?.video) pasangVideo(dialog.state.video);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog.kunci]);
  useEffect(() => {
    if (dialog.terbuka) sudahBesar();
  }, [dialog.terbuka]);
  // Keluar dari Akar (mis. ke riwayat masuk): video berhenti
  useEffect(() => tutupVideo, []);

  if (!video) return null;
  function tutup() {
    tutupVideo();
    tutupBesar();
    requestAnimationFrame(() => pemicu?.isConnected && pemicu.focus({ preventScroll: true }));
  }
  return (
    <Jendela
      key={video.info.kunci}
      video={video}
      besar={dialog.terbuka || video.membuka}
      onBesar={() => dialog.buka({ video: { url: video.url, judul: video.judul, video: video.info.jenis === 'drive' } })}
      onKecil={() => {
        sudahBesar();
        tutupBesar();
      }}
      onTutup={tutup}
      semu={semu}
      aturSemu={aturSemu}
    />
  );
}

function Jendela({ video, besar, onBesar, onKecil, onTutup, semu, aturSemu }) {
  const { info, judul } = video;
  const { kunciDrive } = useAwal();
  const pantau = usePantau();
  const refDialog = useRef(null);
  const refIsi = useRef(null);
  const refLayar = useRef(null);
  const mesin = useRef(null);
  const [st, setSt] = useState(AWAL);
  const [penuhAsli, setPenuhAsli] = useState(false);
  const penuh = penuhAsli || semu;
  const [percobaan, setPercobaan] = useState(0);

  const kini = useRef(AWAL);
  kini.current = st;
  const simpan = useCallback(() => {
    const { t, d } = kini.current;
    if (!pantau && t > 0 && d > 0) tulisPosisi(info.kunci, t, d);
  }, [pantau, info.kunci]);

  // ---- Mesin ----
  useEffect(() => {
    const wadah = refLayar.current;
    let mati = false;
    const lapor = (x) => {
      if (mati) return;
      if (x.galat && info.jenis === 'drive') pesanGagal(info.idFile).then((galat) => !mati && setSt((s) => ({ ...s, ...x, galat })));
      else setSt((s) => ({ ...s, ...x }));
    };
    const opsi = { judul, mulai: titikLanjut(info.kunci) || info.mulai || 0, otomatis: video.otomatis || percobaan > 0, subtitle: bacaSubtitle() };
    setSt(AWAL);
    const m = info.jenis === 'youtube' ? mesinYouTube(wadah, { id: info.idVideo, ...opsi }, lapor)
      : info.jenis === 'drive' ? mesinBerkas(wadah, { sumber: sumberDrive(info.idFile, kunciDrive), ...opsi }, lapor)
      : mesinBerkas(wadah, { sumber: [video.url], ...opsi }, lapor);
    mesin.current = m;
    return () => {
      simpan();
      mati = true;
      m.hancurkan();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [percobaan]);

  // ---- Posisi terakhir: tiap 5 detik selama diputar, saat dijeda, dan saat tab ditutup/disembunyikan ----
  useEffect(() => {
    if (!st.main) {
      simpan();
      return;
    }
    const id = setInterval(simpan, 5000);
    return () => clearInterval(id);
  }, [st.main, simpan]);
  useEffect(() => {
    addEventListener('pagehide', simpan);
    document.addEventListener('visibilitychange', simpan);
    return () => {
      removeEventListener('pagehide', simpan);
      document.removeEventListener('visibilitychange', simpan);
    };
  }, [simpan]);

  // ---- Besar ↔ kecil ----
  useLayoutEffect(() => {
    const el = refDialog.current;
    if (besar) {
      if (el.matches(':modal')) return;
      if (el.open) el.close();
      el.showModal();
      refIsi.current.focus({ preventScroll: true });
    } else {
      if (document.fullscreenElement) document.exitFullscreen();
      if (el.open) el.close();
      // Bukan show(): show() merebut fokus dari halaman
      el.open = true;
    }
  }, [besar]);

  // ---- Layar penuh ----
  useEffect(() => {
    const ganti = () => setPenuhAsli(Boolean(refIsi.current) && document.fullscreenElement === refIsi.current);
    document.addEventListener('fullscreenchange', ganti);
    return () => document.removeEventListener('fullscreenchange', ganti);
  }, []);
  const bisaPenuh = BISA_PENUH || Boolean(info.jenis !== 'youtube' && 'webkitEnterFullscreen' in HTMLVideoElement.prototype);
  function gantiPenuh() {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (semu) return aturSemu(false);
    if (!BISA_PENUH) return mesin.current.penuh?.();
    // HP dan tablet: layar penuh browser selalu disertai pesan Chrome "Tarik dari atas dan geser…", jadi pemutarnya
    // cukup memenuhi jendela browser (data-penuh), tanpa memutar layar (diminta pengguna 2026-12-23)
    if (matchMedia('(hover: none) and (pointer: coarse)').matches) return aturSemu(true);
    refIsi.current.requestFullscreen().catch(() => {});
  }

  const gantiPutar = () => (st.main ? mesin.current.jeda() : mesin.current.putar());
  const ke = (t) => mesin.current.ke(Math.max(0, Math.min(t, st.d || t)));

  // ---- Bilah tombol (di HP mendatar juga judulnya). Selalu tampil di pemutar kecil, saat galat, dan saat video
  // selesai; tidak pernah hilang sendiri karena waktu (diminta pengguna 2026-12-23).
  // - Layar sentuh: sekali ketuk di video langsung menyembunyikan/memunculkannya, seperti YouTube.
  // - Tetikus: muncul selama kursor berada di area bilahnya di bawah (diminta pengguna 2026-12-23), hilang begitu
  //   kursor menjauh atau keluar dari pemutar selama video diputar; saat dijeda tetap tampil. ----
  const bisaDiam = besar && !st.galat && !st.selesai;
  const [sembunyi, setSembunyi] = useState(false);
  const bersih = bisaDiam && sembunyi;
  const main = st.main && st.siap;
  const jamKursor = useRef(0);
  // Waktu perintah terakhir yang tidak boleh memunculkan tombol (pintasan papan ketik, ketuk dua kali)
  const senyap = useRef(-Infinity);
  const senyapkan = () => { senyap.current = performance.now(); };
  useEffect(() => {
    if (!bisaDiam) setSembunyi(false);
  }, [bisaDiam]);
  // Berhenti bukan lewat pintasan atau ketuk dua kali (mis. diklik, tombol media headset): tombolnya tampil
  useEffect(() => {
    if (!main && performance.now() - senyap.current > 1000) setSembunyi(false);
  }, [main]);
  useEffect(() => () => clearTimeout(jamKursor.current), []);
  useLayoutEffect(() => {
    // Tombol yang sedang fokus ikut hilang: fokus dipindah, supaya papan ketik tetap sampai ke pemutar
    const isi = refIsi.current;
    if (bersih && document.activeElement?.closest('.pemutar-atas, .pemutar-kaki') && isi.contains(document.activeElement)) isi.focus({ preventScroll: true });
  }, [bersih]);
  // Tombol sedang ditekan (mis. garis waktu digeser), dijelajahi dengan Tab, atau menu kecepatan terbuka
  const dipakai = () => refIsi.current.querySelector(':is(.pemutar-atas, .pemutar-kaki) :is(:active, :focus-visible)') || (CSS.supports('selector(:open)') && refIsi.current.querySelector('select:open'));
  /** Kursor di area bilah tombol: dari sedikit di atas bilahnya sampai tepi bawah pemutar (letaknya tanpa geseran sembunyi). */
  function diBawah(y) {
    const kaki = refIsi.current.querySelector('.pemutar-kendali');
    return y >= refIsi.current.getBoundingClientRect().top + kaki.offsetTop - 16;
  }
  function saatGerak(e) {
    if (e.pointerType !== 'mouse' || !besar) return;
    // Selama tombolnya tersembunyi kursor ikut hilang, dan muncul sebentar saat tetikus digerakkan
    const isi = e.currentTarget;
    if (bersih) {
      isi.dataset.kursor = '';
      clearTimeout(jamKursor.current);
      jamKursor.current = setTimeout(() => delete isi.dataset.kursor, 2000);
    }
    if (!bisaDiam) return;
    if (diBawah(e.clientY)) setSembunyi(false);
    else if (main && !dipakai()) setSembunyi(true);
  }
  function saatKeluar(e) {
    if (e.pointerType === 'mouse' && bisaDiam && main && !dipakai()) setSembunyi(true);
  }

  function gantiSubtitle() {
    tulisSubtitle(!st.subtitle);
    mesin.current.aturSubtitle(!st.subtitle);
  }

  // ---- Pintasan papan ketik: tombolnya tidak ikut muncul, kecuali sedang dijelajahi dengan Tab ----
  function saatTombol(e) {
    const el = e.target;
    const k = e.key.toLowerCase();
    if (k === 'tab' || el.closest('.pemutar-kaki')) setSembunyi(false);
    if (k === 'tab' && bersih) return e.preventDefault(); // tombolnya baru muncul: Tab berikutnya yang ke sana
    if (!st.siap || e.ctrlKey || e.metaKey || e.altKey || el.matches('select, [data-suara]')) return;
    // Lompat dan putar/jeda diberi tanda sekejap di layar, sama dengan ketuk dua kali (diminta pengguna 2026-12-23)
    if (k === 'arrowleft') {
      ke(st.t - LOMPAT);
      tandai('kiri', e.timeStamp);
    } else if (k === 'arrowright') {
      ke(st.t + LOMPAT);
      tandai('kanan', e.timeStamp);
    } else if (k === 'k' || (k === ' ' && !el.closest('button, a'))) {
      gantiPutar();
      tandai('tengah', e.timeStamp);
    } else if (k === 'm') mesin.current.bisukan(!st.bisu);
    else if (k === 'c' && st.subtitle !== null) gantiSubtitle();
    else if (k === 'f' && besar && bisaPenuh) gantiPenuh();
    else return;
    e.preventDefault();
    senyapkan();
  }

  // ---- Klik dan ketukan di atas video ----
  // Tetikus: klik video = putar/jeda; mulai diputar dengan kursor jauh dari bilah = bilahnya langsung hilang.
  // Layar sentuh (pemutar besar): sekali ketuk = sembunyikan/munculkan tombol, langsung tanpa menunggu. Ketuk
  // dua kali di sepertiga kiri/kanan = mundur/maju, di tengah = putar/jeda (diminta pengguna 2026-12-11);
  // ketukan pertamanya ternyata bagian ketuk dua kali, jadi tampilan tombolnya dikembalikan. Ketukan berikutnya
  // di sisi yang sama melompat lagi.
  // Selama diputar (atau tombolnya tersembunyi) videonya ditutup lapisan bening (.pemutar-lapis), karena klik
  // dan gerakan kursor di dalam iframe YouTube tidak terlihat dari halaman ini; tulisan YouTube di atas video jadi
  // ikut hilang. Video YouTube yang dijeda tidak ditutup: kliknya diurus YouTube sendiri (mis. tombol layar
  // penuhnya di iPhone, dan putar pertama yang ditahan browser). Pemutar kecil: klik video = putar/jeda.
  const alat = useRef('');
  const ketukan = useRef({ waktu: 0, sisi: '', balik: false });
  const [kilas, setKilas] = useState(null); // tanda sekejap hasil ketuk dua kali dan pintasan: { no, sisi, ikon, teks }
  function tandai(sisi, no) {
    if (!besar) return;
    const [ikon, teks] = { kiri: ['mundur10', `${LOMPAT} detik`], kanan: ['maju10', `${LOMPAT} detik`], tengah: [st.main ? 'jeda' : 'putar', ''] }[sisi];
    setKilas({ no, sisi, ikon, teks });
  }
  function saatKlik(e) {
    const el = e.target;
    if (el.closest('button, a, input, select, .pemutar-atas, .pemutar-kaki')) {
      // Tombol yang habis diklik tidak menahan fokus, supaya spasi dan panah tetap untuk videonya
      if (besar && e.detail > 0 && el.closest('.pemutar-kaki :is(button, input)')) refIsi.current.focus({ preventScroll: true });
      return;
    }
    if (st.galat) return;
    if (!besar) {
      if (el.tagName === 'VIDEO') gantiPutar();
      return;
    }
    if (alat.current === 'mouse') {
      const b = refIsi.current.querySelector('.pemutar-bingkai').getBoundingClientRect();
      if (!st.siap || e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return;
      if (!st.main && bisaDiam && !diBawah(e.clientY)) setSembunyi(true);
      gantiPutar();
      return;
    }
    const { left, width } = refIsi.current.getBoundingClientRect();
    const x = (e.clientX - left) / width;
    const sisi = x < 1 / 3 ? 'kiri' : x > 2 / 3 ? 'kanan' : 'tengah';
    const sebelum = ketukan.current;
    if (!st.siap || sebelum.sisi !== sisi || e.timeStamp - sebelum.waktu > KETUK_DUA) {
      if (bisaDiam) setSembunyi((s) => !s);
      ketukan.current = { waktu: e.timeStamp, sisi, balik: bisaDiam };
      return;
    }
    ketukan.current = { waktu: e.timeStamp, sisi, balik: false };
    if (sebelum.balik) setSembunyi((s) => !s);
    senyapkan();
    if (sisi === 'tengah') {
      ketukan.current = { waktu: 0, sisi: '', balik: false }; // ketukan ketiga tidak membaliknya lagi
      gantiPutar();
    } else ke(st.t + (sisi === 'kiri' ? -LOMPAT : LOMPAT));
    tandai(sisi, e.timeStamp);
  }

  const kendali = { st, gantiPutar, ke, mesin };
  return (
    <dialog
      ref={refDialog}
      className="pemutar tema-asli teks-bawaan no-print"
      data-mode={besar ? 'besar' : 'kecil'}
      aria-label={`Pemutar video: ${judul}`}
      onCancel={(e) => {
        // Esc: mengecilkan lewat riwayat, bukan menutup dialognya. Yang tidak bisa ditahan (mis. Esc tepat
        // setelah halaman dimuat ulang) langsung menutup dialog, jadi diurus onClose saja.
        if (!e.cancelable) return;
        e.preventDefault();
        if (semu) aturSemu(false);
        else onKecil();
      }}
      onClose={(e) => {
        // Ditutup browser; bukan pergantian ukuran di atas (di sana dialognya langsung terbuka lagi)
        if (!e.currentTarget.open && besar) onKecil();
      }}
      onClick={(e) => besar && e.target === e.currentTarget && onKecil()}
      onKeyDown={saatTombol}
    >
      <div
        ref={refIsi}
        tabIndex={-1}
        className="pemutar-isi focus:outline-hidden"
        data-bersih={bersih ? '' : undefined}
        data-penuh={semu && besar ? '' : undefined}
        onPointerDownCapture={(e) => { alat.current = e.pointerType; }}
        onPointerMove={saatGerak}
        onPointerLeave={saatKeluar}
        onClick={saatKlik}
      >
        {besar && (
          <div className="pemutar-atas flex items-center gap-1 py-1 pl-4 pr-1.5">
            <JudulBesar key={info.kunci} video={video} />
            <button type="button" onClick={onKecil} className={TOMBOL} aria-label="Kecilkan video" title="Kecilkan"><Ikon n="kecilkan" /></button>
            <button type="button" onClick={onTutup} className={TOMBOL} aria-label="Tutup video" title="Tutup"><Ikon n="tutup" /></button>
          </div>
        )}
        <div className="pemutar-bingkai">
          {/* Diisi mesin (lib/mesinVideo.js), tidak diisi React */}
          <div ref={refLayar} className="pemutar-layar" />
          {info.jenis !== 'youtube' && !st.galat && (st.tunggu || !st.siap) && <div className="pemutar-muat" aria-hidden="true"><Ikon n="pemutar" className="h-10 w-10 animate-spin" /></div>}
          {kilas && (
            <span key={kilas.no} className="pemutar-kilas" data-sisi={kilas.sisi} onAnimationEnd={() => setKilas(null)} aria-hidden="true">
              <Ikon n={kilas.ikon} className="h-7 w-7" />
              {kilas.teks}
            </span>
          )}
          {st.galat && <Galat video={video} besar={besar} pesan={st.galat} onUlang={() => setPercobaan((n) => n + 1)} />}
        </div>
        {(bersih || (bisaDiam && main)) && <div className="pemutar-lapis" aria-hidden="true" />}
        {besar ? (
          <KendaliBesar {...kendali} gantiSubtitle={gantiSubtitle} penuh={penuh} gantiPenuh={bisaPenuh ? gantiPenuh : null} />
        ) : (
          <KendaliKecil {...kendali} judul={judul} onBesar={onBesar} onTutup={onTutup} />
        )}
      </div>
    </dialog>
  );
}

/** Pesan di tempat video saat gagal diputar, dengan jalan ke sumber aslinya (YouTube). */
function Galat({ video, besar, pesan, onUlang }) {
  const { jenis, sumber } = video.info;
  return (
    <div className="absolute inset-0 grid place-items-center overflow-y-auto bg-black p-3 text-center text-white" role="alert">
      {besar ? (
        <div className="max-w-sm">
          <p className="text-sm leading-snug">{pesan}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={onUlang} className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-display text-sm font-bold text-korpri-950 hover:bg-korpri-100 ${FOKUS}`}><Ikon n="ulang" className="h-4 w-4" /> Coba lagi</button>
            {jenis === 'youtube' && <a href={video.url} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-display text-sm font-bold text-white ring-1 ring-inset ring-white/40 hover:bg-white/15 ${FOKUS}`}>Buka di {sumber} <Ikon n="luar" className="h-4 w-4" /></a>}
          </div>
        </div>
      ) : (
        <p className="text-xs leading-snug">Video tidak bisa diputar.</p>
      )}
    </div>
  );
}

function TombolPutar({ st, gantiPutar }) {
  const label = st.main ? 'Jeda' : st.selesai ? 'Putar dari awal' : 'Putar';
  return (
    <button type="button" onClick={gantiPutar} disabled={!st.siap} className={TOMBOL} aria-label={label} title={label}>
      {(st.tunggu || !st.siap) && !st.galat ? <Ikon n="pemutar" className="h-5 w-5 animate-spin" /> : <Ikon n={st.main ? 'jeda' : st.selesai ? 'ulang' : 'putar'} />}
    </button>
  );
}

/** Garis waktu. Video baru melompat setelah geserannya dilepas, supaya tidak memuat berkali-kali. */
function GarisWaktu({ st, ke }) {
  const ref = useRef(null);
  const [seret, setSeret] = useState(null);
  const keRef = useRef(ke);
  keRef.current = ke;
  useEffect(() => {
    // Event change asli (bukan onChange React, yang datang di setiap geseran)
    const el = ref.current;
    const lepas = () => {
      keRef.current(Number(el.value));
      setSeret(null);
    };
    el.addEventListener('change', lepas);
    return () => el.removeEventListener('change', lepas);
  }, []);
  const t = seret ?? st.t;
  const persen = (x) => `${st.d ? Math.min(100, (x / st.d) * 100) : 0}%`;
  return (
    <div className="pemutar-garis flex min-w-0 items-center gap-3 text-xs tabular-nums text-korpri-100">
      <span>{formatWaktu(t)}</span>
      <input
        ref={ref}
        type="range"
        min={0}
        max={Math.max(1, Math.floor(st.d))}
        step={1}
        value={Math.floor(t)}
        onChange={(e) => setSeret(Number(e.target.value))}
        disabled={!st.d}
        aria-label="Posisi video"
        aria-valuetext={`${waktuTerbaca(t)} dari ${waktuTerbaca(st.d)}`}
        className="geser min-w-0 flex-1"
        style={{ '--isi': persen(t), '--muat': persen(Math.max(t, st.muat)) }}
      />
      <span>{formatWaktu(st.d)}</span>
    </div>
  );
}

function KendaliBesar({ st, gantiPutar, ke, mesin, gantiSubtitle, penuh, gantiPenuh }) {
  return (
    <div className="pemutar-kaki pemutar-kendali" role="group" aria-label="Kendali video">
      <div className="flex items-center">
        <TombolPutar st={st} gantiPutar={gantiPutar} />
        <button type="button" onClick={() => ke(st.t - LOMPAT)} disabled={!st.siap} className={TOMBOL} aria-label={`Mundur ${LOMPAT} detik`} title={`Mundur ${LOMPAT} detik (←)`}><Ikon n="mundur10" className="h-[22px] w-[22px]" /></button>
        <button type="button" onClick={() => ke(st.t + LOMPAT)} disabled={!st.siap} className={TOMBOL} aria-label={`Maju ${LOMPAT} detik`} title={`Maju ${LOMPAT} detik (→)`}><Ikon n="maju10" className="h-[22px] w-[22px]" /></button>
      </div>
      <GarisWaktu st={st} ke={ke} />
      <div className="flex items-center">
        <select
          value={st.laju}
          onChange={(e) => {
            mesin.current.aturLaju(Number(e.target.value));
            // Dipilih dengan tetikus: fokus dikembalikan, supaya panah tidak mengganti kecepatan lagi
            if (!e.target.matches(':focus-visible')) e.target.closest('.pemutar-isi').focus({ preventScroll: true });
          }}
          disabled={!st.siap}
          aria-label="Kecepatan video"
          title="Kecepatan"
          className={`h-11 cursor-pointer appearance-none rounded-full bg-transparent px-2.5 text-center font-display text-sm font-bold text-white transition-colors hover:bg-white/15 disabled:opacity-40 ${FOKUS}`}
        >
          {(LAJU.includes(st.laju) ? LAJU : [...LAJU, st.laju].sort((a, b) => a - b)).map((x) => <option key={x} value={x} className="bg-korpri-950 text-white">{String(x).replace('.', ',')}×</option>)}
        </select>
        <button type="button" onClick={() => mesin.current.bisukan(!st.bisu)} disabled={!st.siap} className={TOMBOL} aria-label={st.bisu ? 'Nyalakan suara' : 'Bisukan'} title={st.bisu ? 'Nyalakan suara (M)' : 'Bisukan (M)'}><Ikon n={st.bisu ? 'bisu' : 'suara'} /></button>
        {/* Di HP suara diatur tombol samping */}
        <input
          type="range"
          data-suara=""
          min={0}
          max={1}
          step={0.05}
          value={st.bisu ? 0 : st.suara}
          onChange={(e) => mesin.current.aturSuara(Number(e.target.value))}
          disabled={!st.siap}
          aria-label="Besar suara"
          className="geser mr-2 hidden w-20 md:pointer-fine:block"
          style={{ '--isi': `${(st.bisu ? 0 : st.suara) * 100}%`, '--muat': '0%' }}
        />
        {st.subtitle !== null && <button type="button" onClick={gantiSubtitle} disabled={!st.siap} className={TOMBOL} aria-label={st.subtitle ? 'Sembunyikan subtitle' : 'Tampilkan subtitle'} title={st.subtitle ? 'Sembunyikan subtitle (C)' : 'Tampilkan subtitle (C)'}><Ikon n={st.subtitle ? 'subtitle' : 'subtitleMati'} /></button>}
        {gantiPenuh && <button type="button" onClick={gantiPenuh} className={TOMBOL} aria-label={penuh ? 'Keluar dari layar penuh' : 'Layar penuh'} title={penuh ? 'Keluar dari layar penuh (F)' : 'Layar penuh (F)'}><Ikon n={penuh ? 'layarBiasa' : 'layarPenuh'} /></button>}
      </div>
    </div>
  );
}

/** Judul di baris atas layar besar, dengan tombol unduh (Drive dan file proyek); kabar unduhan menggantikan judulnya sebentar. */
function JudulBesar({ video }) {
  const { tahap, kabar, label, unduh } = useUnduhVideo(video);
  return (
    <>
      <p className="mr-auto line-clamp-2 min-w-0 font-display text-sm font-bold leading-snug text-white sm:line-clamp-1">{kabar || video.judul}</p>
      {bisaDiunduh(video.info) && (
        <button type="button" onClick={unduh} className={TOMBOL} aria-label={label} title={label}>
          <Ikon n={IKON_UNDUH_VIDEO[tahap]} className={`h-5 w-5 ${tahap === 'muat' ? 'animate-spin' : ''}`} />
        </button>
      )}
      <span role="status" className="sr-only">{kabar}</span>
    </>
  );
}

function KendaliKecil({ st, gantiPutar, judul, onBesar, onTutup }) {
  return (
    <>
      <div className="pemutar-sisa" style={{ '--isi': `${st.d ? (st.t / st.d) * 100 : 0}%` }} aria-hidden="true" />
      <div className="flex items-center">
        <TombolPutar st={st} gantiPutar={gantiPutar} />
        <p className="min-w-0 flex-1 truncate text-xs tabular-nums text-korpri-100" title={judul}>{formatWaktu(st.t)}</p>
        <button type="button" onClick={onBesar} className={TOMBOL} aria-label="Besarkan video" title="Besarkan"><Ikon n="besarkan" /></button>
        <button type="button" onClick={onTutup} className={TOMBOL} aria-label="Tutup video" title="Tutup"><Ikon n="tutup" /></button>
      </div>
    </>
  );
}

/** Ikon video: logo YouTube, atau ikon video biasa (video Drive tidak diberi logo, diminta pengguna 2026-12-11). */
export function IkonSumber({ jenis, className }) {
  if (jenis === 'youtube') return <IkonYouTube className={className} />;
  return <Ikon n="video" className={className} />;
}
