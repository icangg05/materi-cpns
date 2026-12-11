// Mesin pemutar video: satu bentuk kendali untuk beberapa sumber, dipakai komponen/Pemutar.jsx.
// Tiap mesin menaruh elemennya sendiri di `wadah` (div kosong yang tidak diisi React), mengabarkan
// keadaannya lewat lapor({siap, main, tunggu, selesai, t, d, muat, laju, bisu, suara, subtitle, galat})
// (hanya yang berubah pun boleh; t, d, dan muat dalam detik; subtitle null = videonya tidak punya), dan
// mengembalikan kendali:
//   putar() · jeda() · ke(detik) · aturLaju(x) · aturSuara(0–1) · bisukan(ya) · aturSubtitle?(ya) · penuh?() · hancurkan()

/** Browser bisa menampilkan elemen apa pun selayar penuh (semua kecuali Safari iPhone). */
export const BISA_PENUH = Boolean(document.fullscreenEnabled);

const SEPI = 4000; // ms

/**
 * <video> biasa: file video di proyek, dan video Drive.
 * `sumber` = alamat-alamat video yang sama. Yang gagal (dari awal atau di tengah jalan) digantikan yang berikutnya,
 * melanjutkan dari detik yang sama; galat baru dilaporkan setelah semuanya gagal dua kali berturut-turut. Sumber
 * pertama yang di situs lain dianggap gagal juga bila sama sekali tidak mengirim data (Google menahan jawaban
 * sekitar 10 detik sebelum menolak).
 * Elemennya tetap sama, supaya izin memutar dari ketukan pengguna tidak hilang.
 * @param {(alamat: string) => void} [o.saatGagal] satu sumber gagal
 */
export function mesinBerkas(wadah, { sumber, judul, mulai = 0, otomatis = false, saatGagal }, lapor) {
  const el = document.createElement('video');
  let ke = 0; // sumber yang sedang dipakai
  let gagal = 0; // kegagalan berturut-turut
  let dari = mulai; // detik untuk melanjutkan
  let jam = 0;
  let jamSepi = 0;
  el.src = sumber[ke];
  el.preload = 'metadata';
  el.playsInline = true;
  el.setAttribute('aria-label', judul);
  const kabar = () => {
    let muat = 0;
    for (let i = 0; i < el.buffered.length; i++) if (el.buffered.start(i) <= el.currentTime + 1) muat = el.buffered.end(i);
    lapor({
      main: !el.paused && !el.ended,
      tunggu: !el.paused && el.readyState < 3,
      selesai: el.ended,
      t: el.currentTime,
      d: Number.isFinite(el.duration) ? el.duration : 0,
      muat,
      laju: el.playbackRate,
      bisu: el.muted || el.volume === 0,
      suara: el.volume,
    });
  };
  for (const e of ['durationchange', 'timeupdate', 'progress', 'play', 'playing', 'pause', 'waiting', 'seeking', 'seeked', 'ended', 'ratechange', 'volumechange', 'canplay']) {
    // Selama berganti sumber keadaannya sementara kosong (detik 0, tanpa durasi): jangan ditampilkan
    el.addEventListener(e, () => el.readyState > 0 && kabar());
  }
  el.addEventListener('loadedmetadata', () => {
    if (dari > 0 && dari < el.duration) el.currentTime = dari;
    lapor({ siap: true });
    kabar();
  });
  el.addEventListener('timeupdate', () => {
    if (gagal && el.currentTime > dari + 5) gagal = 0; // sudah jalan lagi
  });
  function ganti() {
    clearTimeout(jamSepi);
    const main = !el.paused;
    if (el.currentTime > 0) dari = el.currentTime;
    saatGagal?.(sumber[ke]);
    gagal++;
    if (gagal >= sumber.length * 2) {
      lapor({ galat: 'Video ini tidak bisa diputar. Filenya mungkin tidak ada, formatnya tidak didukung browser, atau koneksi terputus.', main: false, tunggu: false });
      return;
    }
    ke = (ke + 1) % sumber.length;
    lapor({ tunggu: true });
    jam = setTimeout(() => {
      el.src = sumber[ke];
      if (main) putar();
    }, gagal >= sumber.length ? 1500 : 0);
  }
  el.addEventListener('error', ganti);
  el.addEventListener('progress', () => clearTimeout(jamSepi)); // ada data
  // Ditolak browser (autoplay) → tombol putar tetap tampil
  const putar = () => el.play().catch(() => {});
  wadah.append(el);
  if (otomatis) {
    putar();
    if (sumber.length > 1 && !sumber[0].startsWith('/')) jamSepi = setTimeout(() => !gagal && el.readyState === 0 && ganti(), SEPI);
  }
  return {
    putar,
    jeda: () => el.pause(),
    ke: (t) => { dari = t; el.currentTime = t; },
    aturLaju: (x) => { el.defaultPlaybackRate = el.playbackRate = x; }, // default: tetap dipakai setelah berganti sumber
    aturSuara: (v) => { el.volume = v; el.muted = v === 0; },
    bisukan: (ya) => { el.muted = ya; },
    // iPhone: hanya <video> yang bisa selayar penuh, dengan pemutar bawaannya
    penuh: el.webkitEnterFullscreen ? () => el.webkitEnterFullscreen() : undefined,
    hancurkan() {
      clearTimeout(jam);
      clearTimeout(jamSepi);
      el.removeEventListener('error', ganti);
      el.pause();
      el.removeAttribute('src');
      el.load(); // hentikan unduhan yang masih berjalan
      wadah.replaceChildren();
    },
  };
}

// ---------- YouTube (IFrame Player API) ----------
let janjiApi = null;

/** Muat skrip IFrame API sekali. Gagal (offline, diblokir) → dilupakan, supaya bisa dicoba lagi. */
function muatApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  janjiApi ??= new Promise((selesai, gagal) => {
    const skrip = document.createElement('script');
    const batal = () => {
      janjiApi = null;
      delete window.YT; // skripnya menolak memuat ulang selama sisa percobaan lama masih ada
      skrip.remove();
      gagal(new Error('Pemutar YouTube gagal dimuat.'));
    };
    const batas = setTimeout(batal, 15000);
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(batas);
      selesai(window.YT);
    };
    skrip.src = 'https://www.youtube.com/iframe_api';
    skrip.onerror = () => {
      clearTimeout(batas);
      batal();
    };
    document.head.append(skrip);
  });
  return janjiApi;
}

const GALAT_YOUTUBE = {
  2: 'Tautan video ini salah.',
  5: 'Video ini tidak bisa diputar di browser ini.',
  100: 'Video ini sudah dihapus atau dijadikan privat.',
  101: 'Pemilik video ini hanya mengizinkan pemutaran di YouTube.',
  150: 'Pemilik video ini hanya mengizinkan pemutaran di YouTube.',
};

export function mesinYouTube(wadah, { id, judul, mulai = 0, otomatis = false, subtitle = false }, lapor) {
  let p = null; // YT.Player, setelah siap
  let mati = false;
  let detak = 0;
  // Setelah melompat, YouTube masih melaporkan posisi lama sebentar: jangan sampai garis waktu mundur lagi
  let tahan = { t: 0, sampai: 0 };
  let teks = subtitle; // subtitle yang diminta pengguna
  let pernahMain = false;

  /**
   * Tampilkan/sembunyikan subtitle, bila videonya punya (modul 'captions' ada). YouTube menampilkannya
   * sendiri, jadi dipanggil juga saat modulnya dimuat dan saat video mulai. Trek kosong = tanpa subtitle;
   * unloadModule('captions') tidak dipakai karena dibatalkan YouTube begitu video mulai.
   */
  function pasangSubtitle(pemutar) {
    if (mati || !pemutar.getOptions?.()?.includes('captions')) return;
    const bahasa = pemutar.getOption('captions', 'track')?.languageCode || 'id';
    pemutar.setOption('captions', 'track', teks ? { languageCode: bahasa } : {});
    lapor({ subtitle: teks });
  }

  const kabar = () => {
    if (!p) return;
    const d = p.getDuration() || 0;
    const t = p.getCurrentTime() || 0;
    const keadaan = p.getPlayerState();
    if (Math.abs(t - tahan.t) < 2) tahan.sampai = 0;
    lapor({
      main: keadaan === 1 || keadaan === 3,
      tunggu: keadaan === 3,
      selesai: keadaan === 0,
      d,
      muat: d * (p.getVideoLoadedFraction() || 0),
      laju: p.getPlaybackRate() || 1,
      bisu: p.isMuted() || p.getVolume() === 0,
      suara: (p.getVolume() ?? 100) / 100,
      ...(Date.now() < tahan.sampai ? {} : { t }),
    });
  };

  muatApi().then((YT) => {
    if (mati) return;
    const alas = document.createElement('div');
    wadah.append(alas);
    const pemutar = new YT.Player(alas, {
      host: 'https://www.youtube-nocookie.com',
      videoId: id,
      width: '100%',
      height: '100%',
      playerVars: {
        autoplay: otomatis ? 1 : 0,
        start: Math.floor(mulai),
        // Safari iPhone tidak bisa menampilkan elemen biasa selayar penuh: di sana tombol YouTube dipakai
        controls: BISA_PENUH ? 0 : 1,
        fs: BISA_PENUH ? 0 : 1,
        rel: 0,
        playsinline: 1,
        iv_load_policy: 3,
        hl: 'id',
        origin: window.location.origin,
      },
      events: {
        onReady() {
          if (mati) return;
          p = pemutar;
          p.getIframe().title = `Video: ${judul}`;
          lapor({ siap: true });
          kabar();
          detak = setInterval(kabar, 250);
        },
        onStateChange(e) {
          kabar();
          if (e.data === 1 && !pernahMain) {
            pernahMain = true;
            pasangSubtitle(pemutar);
          }
        },
        onApiChange: () => pasangSubtitle(pemutar),
        onError: (e) => lapor({ galat: GALAT_YOUTUBE[e.data] || 'Video YouTube ini tidak bisa diputar di sini.', main: false, tunggu: false }),
      },
    });
  }).catch(() => lapor({ galat: 'Pemutar YouTube gagal dimuat. Periksa koneksi internet, lalu coba lagi.', main: false, tunggu: false }));

  return {
    putar: () => p?.playVideo(),
    jeda: () => p?.pauseVideo(),
    ke(t) {
      tahan = { t, sampai: Date.now() + 3000 };
      p?.seekTo(t, true);
      lapor({ t });
    },
    aturLaju: (x) => p?.setPlaybackRate(x),
    aturSuara(v) {
      p?.setVolume(Math.round(v * 100));
      if (v > 0) p?.unMute();
      kabar();
    },
    bisukan(ya) {
      if (ya) p?.mute();
      else p?.unMute();
      lapor({ bisu: ya });
    },
    aturSubtitle(ya) {
      teks = ya;
      if (p) pasangSubtitle(p);
    },
    hancurkan() {
      mati = true;
      clearInterval(detak);
      p?.destroy();
      p = null;
      wadah.replaceChildren();
    },
  };
}
