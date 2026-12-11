// Pemutar video di dalam web (diminta pengguna 2026-12-11): video YouTube, Google Drive, dan file video
// di proyek diputar dengan satu pemutar. Dipasang sekali di Akar, jadi video tetap jalan saat pindah
// halaman. Dua ukuran:
// - besar: modal di atas halaman, terhubung riwayat browser (useDialog), jadi tombol Kembali, Esc, atau
//   klik latar mengecilkannya. Tombol X menutup dan menghentikan video.
// - kecil: kartu di kanan bawah; halaman di belakangnya tetap bisa dipakai.
// Keduanya satu elemen <dialog> yang sama (showModal ↔ open): iframe yang dipindah tempat akan memuat
// ulang videonya. Karena itu juga komponen Dialog (yang selalu modal) tidak dipakai di sini.
// Di pemutar besar, bilah tombolnya melayang di tepi bawah video (HP tegak: di bawah video, tempatnya selalu
// disediakan), jadi ukuran video tidak pernah berubah; di HP mendatar baris judulnya ikut melayang. Bilahnya
// hilang setelah beberapa detik diam (useDiam) dan muncul lagi saat kursor digerakkan atau layar diketuk;
// pintasan papan ketik dan ketuk dua kali tidak memunculkannya (diminta pengguna 2026-12-11).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Ikon, IkonYouTube } from './Ikon.jsx';
import { useDialog } from './Dialog.jsx';
import { useAwal } from '../data.js';
import { usePantau } from '../lib/pantau.js';
import { pasangVideo, sudahBesar, tutupVideo, useVideo, titikLanjut, tulisPosisi, bacaSubtitle, tulisSubtitle } from '../lib/pemutar.js';
import { alasanGagal, urlDrive } from '../lib/drive.js';
import { mesinBerkas, mesinDrive, mesinYouTube, BISA_PENUH } from '../lib/mesinVideo.js';
import { formatWaktu, waktuTerbaca } from '../../shared/latihan.js';

const LOMPAT = 10;
const LAJU = [0.75, 1, 1.25, 1.5, 1.75, 2];
const AWAL = { siap: false, main: false, tunggu: false, selesai: false, t: 0, d: 0, muat: 0, laju: 1, bisu: false, suara: 1, subtitle: null, galat: '' };

const FOKUS = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300';
const TOMBOL = `grid h-11 w-11 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/15 active:bg-white/25 disabled:pointer-events-none disabled:opacity-40 ${FOKUS}`;

const DIAM = 3000; // ms tanpa gerakan sampai dianggap diam
const INTIP = 500; // ms
const KETUK_DUA = 350; // ms antarketukan supaya dihitung ketuk dua kali

/**
 * Pengguna diam (tidak menggerakkan kursor atau mengetuk) selama `aktif`: 0 = tidak, 1 = hampir, 2 = ya.
 * Selama video dijeda tidak pernah dianggap diam, kecuali dijedanya lewat pintasan (senyapkan): tombolnya
 * baru muncul begitu kursor digerakkan atau layar diketuk (diminta pengguna 2026-12-11). Gerakan kursor di atas iframe YouTube tidak terlihat dari halaman ini, jadi mulai tahap 1 videonya
 * ditutup lapisan bening (.pemutar-lapis) yang menangkapnya; kursor juga jadi keluar dari iframe, sehingga
 * tulisan YouTube di atas video ikut hilang. Tahap 1 memberi kesempatan gerakan yang sedang berlangsung
 * terlihat dulu, supaya tombol tidak hilang lalu langsung muncul lagi.
 * @param {string|false} aktif nilainya berganti (mis. masuk layar penuh) → dihitung dari awal lagi
 * @param {boolean} main video sedang diputar
 * @param {() => void} saatKlik lapisan diklik dengan tetikus (layar sentuh: ketukannya hanya memunculkan tombol)
 * @returns {{diam: 0|1|2, bangunkan: () => void, senyapkan: () => void}} bangunkan: anggap pengguna bergerak;
 *   senyapkan: perintah barusan (pintasan, ketuk dua kali) jangan memunculkan tombol
 */
function useDiam(refIsi, aktif, main, saatKlik) {
  const [diam, setDiam] = useState(0);
  const klik = useRef(saatKlik);
  klik.current = saatKlik;
  const mainKini = useRef(main);
  mainKini.current = main;
  const senyap = useRef(false);
  const jamKetuk = useRef(0);
  const bangun = useRef(null); // `mulai` di bawah, selama aktif
  useEffect(() => {
    if (!aktif) return;
    const isi = refIsi.current;
    let jam = 0;
    let titik = null; // letak kursor saat pertama terlihat di lapisan
    let alat = ''; // 'mouse' | 'touch' | 'pen'
    const diLapisan = (e) => e.target.matches('.pemutar-lapis');
    // Tombol sedang ditekan (mis. garis waktu digeser), dijelajahi dengan Tab, atau menu kecepatan terbuka
    const dipakai = () => isi.querySelector(':is(.pemutar-atas, .pemutar-kaki) :is(:active, :focus-visible)') || (CSS.supports('selector(:open)') && isi.querySelector('select:open'));
    function mulai() {
      clearTimeout(jam);
      clearTimeout(jamKetuk.current);
      senyap.current = false;
      setDiam(0);
      jam = setTimeout(hampir, DIAM);
    }
    function hampir() {
      if (dipakai() || !(mainKini.current || senyap.current)) {
        jam = setTimeout(hampir, DIAM);
        return;
      }
      titik = null;
      setDiam(1);
      jam = setTimeout(() => setDiam(2), INTIP);
    }
    function gerak(e) {
      if (diLapisan(e)) {
        // Lapisan yang baru muncul di bawah kursor diam juga mengabarkan "gerakan": harus benar-benar bergeser
        titik ??= [e.clientX, e.clientY];
        if (e.pointerType !== 'mouse' || Math.hypot(e.clientX - titik[0], e.clientY - titik[1]) < 4) return;
      }
      mulai();
    }
    // Kursor meninggalkan video: tidak perlu menunggu diam
    function pergi(e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(jam);
      hampir();
    }
    // Lapisan baru dilepas saat click, supaya ketukannya tidak tembus ke video di baliknya
    function tekan(e) {
      alat = e.pointerType;
      if (!diLapisan(e)) mulai();
    }
    function ketuk(e) {
      if (alat === 'touch' && diLapisan(e)) {
        // Bisa jadi ketukan pertama dari ketuk dua kali: tunggu sebentar sebelum memunculkan tombol
        clearTimeout(jamKetuk.current);
        jamKetuk.current = setTimeout(mulai, KETUK_DUA);
        return;
      }
      if (alat === 'mouse' && diLapisan(e)) klik.current();
      mulai();
    }
    const daftar = { pointermove: gerak, pointerleave: pergi, pointerdown: tekan, click: ketuk };
    for (const [e, f] of Object.entries(daftar)) isi.addEventListener(e, f);
    bangun.current = mulai;
    mulai();
    return () => {
      bangun.current = null;
      clearTimeout(jam);
      clearTimeout(jamKetuk.current);
      for (const [e, f] of Object.entries(daftar)) isi.removeEventListener(e, f);
      setDiam(0);
    };
  }, [refIsi, aktif]);
  // Berhenti bukan lewat pintasan (tombol, tombol media headset): tombolnya tampil
  useEffect(() => {
    if (!main && !senyap.current) bangun.current?.();
  }, [main]);
  return {
    diam,
    bangunkan: () => bangun.current?.(),
    senyapkan() {
      clearTimeout(jamKetuk.current);
      senyap.current = true;
    },
  };
}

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
    dialog.tutup();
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
        dialog.tutup();
      }}
      onTutup={tutup}
    />
  );
}

function Jendela({ video, besar, onBesar, onKecil, onTutup }) {
  const { info, judul } = video;
  const { kunciDrive } = useAwal();
  const pantau = usePantau();
  const refDialog = useRef(null);
  const refIsi = useRef(null);
  const refLayar = useRef(null);
  const mesin = useRef(null);
  const [st, setSt] = useState(AWAL);
  const [penuh, setPenuh] = useState(false);
  const [percobaan, setPercobaan] = useState(0);
  // Video Drive: pemutar sendiri lewat API key; tanpa key atau ditolak Google → pemutar Drive (iframe).
  // driveDitolak = alasannya (lihat alasanGagal), null = tidak ditolak
  const [driveDitolak, setDriveDitolak] = useState(null);
  const pakaiDrive = info.jenis === 'drive' && (!kunciDrive || driveDitolak !== null);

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
    let pernahSiap = false;
    const src = info.jenis === 'drive' ? urlDrive(info.idFile, kunciDrive) : video.url;
    const lapor = (x) => {
      if (mati) return;
      if (x.siap) pernahSiap = true;
      if (x.galat && info.jenis === 'drive' && !pernahSiap) {
        alasanGagal(src).then((alasan) => {
          if (mati) return;
          if (alasan === 'offline') setSt((s) => ({ ...s, galat: 'Tidak ada koneksi internet. Sambungkan lagi, lalu coba lagi.' }));
          else setDriveDitolak(alasan);
        });
      } else setSt((s) => ({ ...s, ...x }));
    };
    const opsi = { judul, mulai: titikLanjut(info.kunci) || info.mulai || 0, otomatis: video.otomatis || percobaan > 0, subtitle: bacaSubtitle() };
    setSt(AWAL);
    const m = info.jenis === 'youtube' ? mesinYouTube(wadah, { id: info.idVideo, ...opsi }, lapor)
      : pakaiDrive ? mesinDrive(wadah, { id: info.idFile, judul })
      : mesinBerkas(wadah, { src, ulang: info.jenis === 'drive' ? 2 : 0, ...opsi }, lapor);
    mesin.current = m;
    return () => {
      simpan();
      mati = true;
      m.hancurkan();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pakaiDrive, percobaan]);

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
    const ganti = () => setPenuh(Boolean(refIsi.current) && document.fullscreenElement === refIsi.current);
    document.addEventListener('fullscreenchange', ganti);
    return () => document.removeEventListener('fullscreenchange', ganti);
  }, []);
  const bisaPenuh = BISA_PENUH || Boolean(!pakaiDrive && info.jenis !== 'youtube' && 'webkitEnterFullscreen' in HTMLVideoElement.prototype);
  function gantiPenuh() {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (!BISA_PENUH) return mesin.current.penuh?.();
    // HP: layar ikut mendatar. Hanya Android yang mengizinkannya; di perangkat lain diabaikan
    refIsi.current.requestFullscreen().then(() => window.screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  }

  function ulangi() {
    setDriveDitolak(null);
    setPercobaan((n) => n + 1);
  }

  const gantiPutar = () => (st.main ? mesin.current.jeda() : mesin.current.putar());
  const ke = (t) => mesin.current.ke(Math.max(0, Math.min(t, st.d || t)));

  // ---- Bilah tombol hilang saat diam (juga tulisan YouTube di atas videonya), dan tidak selama masih dimuat ----
  const bisaDiam = besar && !pakaiDrive && !st.galat && !st.selesai;
  const { diam, bangunkan, senyapkan } = useDiam(refIsi, bisaDiam && (penuh ? 'penuh' : 'jendela'), st.main && st.siap, gantiPutar);
  const bersih = diam === 2;
  useLayoutEffect(() => {
    // Tombol yang sedang fokus ikut hilang: fokus dipindah, supaya papan ketik tetap sampai ke pemutar
    const isi = refIsi.current;
    if (bersih && document.activeElement?.closest('.pemutar-atas, .pemutar-kaki') && isi.contains(document.activeElement)) isi.focus({ preventScroll: true });
  }, [bersih]);

  function gantiSubtitle() {
    tulisSubtitle(!st.subtitle);
    mesin.current.aturSubtitle(!st.subtitle);
  }

  // ---- Pintasan papan ketik: tombolnya tidak ikut muncul, kecuali sedang dijelajahi dengan Tab ----
  function saatTombol(e) {
    const el = e.target;
    const k = e.key.toLowerCase();
    if (k === 'tab' || el.closest('.pemutar-kaki')) bangunkan();
    if (k === 'tab' && bersih) return e.preventDefault(); // tombolnya baru muncul: Tab berikutnya yang ke sana
    if (pakaiDrive || !st.siap || e.ctrlKey || e.metaKey || e.altKey || el.matches('select, [data-suara]')) return;
    if (k === 'arrowleft') ke(st.t - LOMPAT);
    else if (k === 'arrowright') ke(st.t + LOMPAT);
    else if (k === 'k' || (k === ' ' && !el.closest('button, a'))) gantiPutar();
    else if (k === 'm') mesin.current.bisukan(!st.bisu);
    else if (k === 'c' && st.subtitle !== null) gantiSubtitle();
    else if (k === 'f' && besar && bisaPenuh) gantiPenuh();
    else return;
    e.preventDefault();
    senyapkan();
  }

  // ---- Klik dan ketukan di atas video (YouTube dan pemutar Drive mengurusnya sendiri di dalam iframe) ----
  // Tetikus: klik = putar/jeda. Layar sentuh: ketuk dua kali di sepertiga kiri/kanan = mundur/maju, di tengah
  // = putar/jeda (diminta pengguna 2026-12-11); ketukan berikutnya di sisi yang sama melompat lagi.
  const alat = useRef('');
  const ketukan = useRef({ waktu: 0, sisi: '' });
  const [kilas, setKilas] = useState(null); // tanda sekejap hasil ketuk dua kali: { no, sisi, ikon, teks }
  function saatKlik(e) {
    const el = e.target;
    if (el.closest('button, a, input, select, .pemutar-atas, .pemutar-kaki')) {
      // Tombol yang habis diklik tidak menahan fokus, supaya spasi dan panah tetap untuk videonya
      if (besar && e.detail > 0 && el.closest('.pemutar-kaki :is(button, input)')) refIsi.current.focus({ preventScroll: true });
      return;
    }
    if (pakaiDrive || info.jenis === 'youtube' || st.galat) return;
    if (!besar || alat.current !== 'touch') {
      if (el.tagName === 'VIDEO') gantiPutar();
      return;
    }
    if (!st.siap) return;
    const { left, width } = refIsi.current.getBoundingClientRect();
    const x = (e.clientX - left) / width;
    const sisi = x < 1 / 3 ? 'kiri' : x > 2 / 3 ? 'kanan' : 'tengah';
    const sebelum = ketukan.current;
    ketukan.current = { waktu: e.timeStamp, sisi };
    if (sebelum.sisi !== sisi || e.timeStamp - sebelum.waktu > KETUK_DUA) return;
    senyapkan();
    if (sisi === 'tengah') {
      ketukan.current = { waktu: 0, sisi: '' }; // ketukan ketiga tidak membaliknya lagi
      gantiPutar();
    } else ke(st.t + (sisi === 'kiri' ? -LOMPAT : LOMPAT));
    const [ikon, teks] = { kiri: ['mundur10', `${LOMPAT} detik`], kanan: ['maju10', `${LOMPAT} detik`], tengah: [st.main ? 'jeda' : 'putar', ''] }[sisi];
    setKilas({ no: e.timeStamp, sisi, ikon, teks });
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
        onKecil();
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
        onPointerDownCapture={(e) => { alat.current = e.pointerType; }}
        onClick={saatKlik}
      >
        {besar && (
          <div className="pemutar-atas flex items-center gap-1 py-1 pl-4 pr-1.5">
            <div className="mr-auto min-w-0">
              <p className={`font-display text-sm font-bold leading-snug text-white sm:line-clamp-1 ${pakaiDrive ? 'line-clamp-1' : 'line-clamp-2'}`}>{judul}</p>
              {pakaiDrive && <p className="line-clamp-1 text-xs leading-snug text-korpri-200">Pemutar cadangan{driveDitolak !== null && ` (Google ${driveDitolak || 'tidak menjawab'})`}, tanpa gestur</p>}
            </div>
            {pakaiDrive && kunciDrive && <button type="button" onClick={ulangi} className={TOMBOL} aria-label="Coba pemutar utama lagi" title="Coba pemutar utama lagi"><Ikon n="ulang" /></button>}
            <button type="button" onClick={onKecil} className={TOMBOL} aria-label="Kecilkan video" title="Kecilkan"><Ikon n="kecilkan" /></button>
            <button type="button" onClick={onTutup} className={TOMBOL} aria-label="Tutup video" title="Tutup"><Ikon n="tutup" /></button>
          </div>
        )}
        <div className="pemutar-bingkai">
          {/* Diisi mesin (lib/mesinVideo.js), tidak diisi React */}
          <div ref={refLayar} className="pemutar-layar" />
          {!pakaiDrive && info.jenis !== 'youtube' && !st.galat && (st.tunggu || !st.siap) && <div className="pemutar-muat" aria-hidden="true"><Ikon n="pemutar" className="h-10 w-10 animate-spin" /></div>}
          {kilas && (
            <span key={kilas.no} className="pemutar-kilas" data-sisi={kilas.sisi} onAnimationEnd={() => setKilas(null)} aria-hidden="true">
              <Ikon n={kilas.ikon} className="h-7 w-7" />
              {kilas.teks}
            </span>
          )}
          {st.galat && <Galat video={video} besar={besar} pesan={st.galat} onUlang={ulangi} />}
        </div>
        {diam > 0 && <div className="pemutar-lapis" aria-hidden="true" />}
        {besar ? (
          // Pemutar Drive (iframe, cadangan) memakai tombolnya sendiri
          !pakaiDrive && <KendaliBesar {...kendali} gantiSubtitle={gantiSubtitle} penuh={penuh} gantiPenuh={bisaPenuh ? gantiPenuh : null} />
        ) : (
          <KendaliKecil {...kendali} tanpaKendali={pakaiDrive} judul={judul} onBesar={onBesar} onTutup={onTutup} />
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

function KendaliKecil({ st, gantiPutar, tanpaKendali, judul, onBesar, onTutup }) {
  return (
    <>
      {!tanpaKendali && <div className="pemutar-sisa" style={{ '--isi': `${st.d ? (st.t / st.d) * 100 : 0}%` }} aria-hidden="true" />}
      <div className="flex items-center">
        {!tanpaKendali && <TombolPutar st={st} gantiPutar={gantiPutar} />}
        <p className={`min-w-0 flex-1 truncate text-xs tabular-nums text-korpri-100 ${tanpaKendali ? 'pl-3' : ''}`} title={judul}>{tanpaKendali ? judul : formatWaktu(st.t)}</p>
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
