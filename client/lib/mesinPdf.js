// Mesin penampil PDF (komponen/PenampilPdf.jsx): menggambar halaman PDF dengan PDF.js di `gulir` (wadah yang bisa
// digulir dan tidak diisi React). Diimpor dinamis, jadi PDF.js baru diunduh saat PDF pertama dibuka.
// - Hanya halaman di sekitar layar yang digambar; yang sudah jauh dibuang lagi supaya hemat memori.
// - Perbesaran = variabel CSS --zoom di .pdf-lembar: ukuran halaman langsung berubah, gambarnya menyusul tajam.
//   Cubit dan ketuk dua kali diurus di sini, karena halaman web ini tidak bisa diperbesar browser (viewport
//   maximum-scale=1).
// Dipakai build legacy PDF.js, yang jalan juga di browser HP yang tidak terbaru.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import alamatWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = alamatWorker;

export const ZOOM_MIN = 0.5; // halaman diperkecil sampai separuh lebar pas layar (diminta pengguna 2026-12-20)
export const ZOOM_MAKS = 4;
const PIKSEL_MAKS = 5e6; // per halaman, batas aman memori HP
const CELAH = 8; // px di atas halaman yang dituju, sama dengan padding .pdf-lembar
const KETUK_DUA = 350; // ms

const jepit = (x, kecil, besar) => Math.min(Math.max(x, kecil), besar);

/**
 * @param {HTMLElement} gulir
 * @param {ArrayBuffer} isi
 * @param {{mulai?: number, sinyal: AbortSignal}} o halaman pertama yang dilihat; sinyal = batal membuka
 * @param {(x: {halaman?: number, zoom?: number}) => void} lapor halaman yang sedang dilihat dan perbesaran (1 = pas layar,
 *   ZOOM_MIN–ZOOM_MAKS)
 * @returns {Promise<{jumlah: number, ke: (no: number) => void, aturZoom: (z: number) => void, hancurkan: () => void}>}
 */
export async function mesinPdf(gulir, isi, { mulai = 1, sinyal }, lapor) {
  // Tanpa WebAssembly (dilarang CSP): hanya dipakai gambar JPEG 2000/JBIG2, dan PDF.js punya cadangannya
  const tugas = pdfjs.getDocument({ data: isi, useWasm: false, disableWorkerRendering: true });
  sinyal.addEventListener('abort', () => tugas.destroy(), { once: true });
  const dok = await tugas.promise;
  const rasio = rasioHalaman(await dok.getPage(1)); // dianggap sama untuk semua, sampai halamannya digambar
  sinyal.throwIfAborted();

  const lembar = document.createElement('div');
  lembar.className = 'pdf-lembar';
  const halaman = Array.from({ length: dok.numPages }, (_, i) => {
    const el = document.createElement('div');
    el.className = 'pdf-halaman';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `Halaman ${i + 1}`);
    el.style.setProperty('--rasio', rasio);
    lembar.append(el);
    return { no: i + 1, el, rasio, dekat: false, gagal: false, kanvas: null, lebar: 0 };
  });
  gulir.replaceChildren(lembar);

  // ---- Menggambar halaman: satu per satu, yang paling dekat dengan tengah layar dulu ----
  let mati = false;
  let menggambar = false;
  const lebarTuju = (h) => Math.round(Math.min(h.el.clientWidth * Math.min(devicePixelRatio, 3), Math.sqrt(PIKSEL_MAKS * h.rasio)));
  function kurangTajam(h) {
    const tuju = lebarTuju(h);
    return !h.kanvas || tuju > h.lebar * 1.1 || tuju < h.lebar / 2;
  }
  async function gambarBerikutnya() {
    if (menggambar || mati) return;
    const tengah = gulir.scrollTop + gulir.clientHeight / 2;
    const jauh = (h) => Math.abs(h.el.offsetTop + h.el.offsetHeight / 2 - tengah);
    const h = halaman.filter((x) => x.dekat && !x.gagal && kurangTajam(x)).sort((a, b) => jauh(a) - jauh(b))[0];
    if (!h) return;
    menggambar = true;
    try {
      await gambar(h);
    } catch {
      h.gagal = true;
    }
    menggambar = false;
    gambarBerikutnya();
  }
  async function gambar(h) {
    const hal = await dok.getPage(h.no);
    const asli = hal.getViewport({ scale: 1 });
    h.rasio = asli.width / asli.height;
    h.el.style.setProperty('--rasio', h.rasio);
    const lebar = lebarTuju(h);
    const viewport = hal.getViewport({ scale: lebar / asli.width });
    const kanvas = document.createElement('canvas');
    kanvas.width = lebar;
    kanvas.height = Math.round(viewport.height);
    await hal.render({ canvas: kanvas, viewport }).promise;
    hal.cleanup();
    if (mati || !h.dekat) return buang({ kanvas });
    // Kanvas lama (mis. sebelum diperbesar) baru diganti sekarang, jadi halamannya tidak pernah kosong
    const lama = h.kanvas;
    h.el.replaceChildren(kanvas);
    h.kanvas = kanvas;
    h.lebar = lebar;
    if (lama) buang({ kanvas: lama });
  }
  /** Memori kanvas baru benar-benar dilepas Safari setelah ukurannya 0. */
  function buang(h) {
    if (!h.kanvas) return;
    h.kanvas.remove();
    h.kanvas.width = h.kanvas.height = 0;
    h.kanvas = null;
  }
  const pengamatHalaman = new IntersectionObserver((xs) => {
    for (const x of xs) {
      const h = halaman[[...lembar.children].indexOf(x.target)];
      h.dekat = x.isIntersecting;
      if (!h.dekat) buang(h);
    }
    gambarBerikutnya();
  }, { root: gulir, rootMargin: '100% 0px' });
  for (const h of halaman) pengamatHalaman.observe(h.el);

  // ---- Halaman yang sedang dilihat ----
  let kini = 0;
  let tuju = 0; // halaman yang dituju ke(): tetap dianggap dilihat walau tidak bisa digulir sampai ke atas (di akhir PDF)
  let jangkar = { h: halaman[0], bagian: 0 }; // yang ada di tepi atas, supaya tetap di situ saat ukuran layar berubah
  const letak = (h) => jepit(h.el.offsetTop - CELAH, 0, gulir.scrollHeight - gulir.clientHeight);
  function dilihat() {
    const atas = gulir.scrollTop;
    const tinggi = gulir.clientHeight;
    const bawah = atas + tinggi;
    if (atas > 0 && bawah >= gulir.scrollHeight - 2) return halaman.length;
    let [no, terbanyak] = [1, 0];
    for (const h of halaman) {
      const [a, t] = [h.el.offsetTop, h.el.offsetHeight];
      if (a >= bawah) break;
      const tampak = (Math.min(a + t, bawah) - Math.max(a, atas)) / Math.min(t, tinggi);
      if (tampak >= 0.6) return h.no;
      if (tampak > terbanyak) [no, terbanyak] = [h.no, tampak];
    }
    return no;
  }
  function periksa() {
    if (tuju && Math.abs(gulir.scrollTop - letak(halaman[tuju - 1])) > 3) tuju = 0;
    const h = halaman.find((x) => x.el.offsetTop + x.el.offsetHeight > gulir.scrollTop) || halaman.at(-1);
    jangkar = { h, bagian: (gulir.scrollTop - h.el.offsetTop) / h.el.offsetHeight };
    const no = tuju || dilihat();
    if (no === kini) return;
    kini = no;
    lapor({ halaman: no });
  }
  function ke(no) {
    tuju = jepit(no, 1, halaman.length);
    gulir.scrollTop = letak(halaman[tuju - 1]);
    periksa();
  }
  const pengamatUkuran = new ResizeObserver(() => {
    if (tuju) return ke(tuju);
    gulir.scrollTop = jangkar.h.el.offsetTop + jangkar.bagian * jangkar.h.el.offsetHeight;
    gambarBerikutnya();
  });

  // ---- Perbesaran ----
  let zoom = 1;
  let jam = 0;
  /** Titik di layar → letaknya di halaman PDF (bagian dari lebar dan tinggi halaman yang terdekat). */
  function titikDi(x, y) {
    const jarak = (k) => Math.max(k.top - y, y - k.bottom, 0);
    const [h, k] = halaman.map((hal) => [hal, hal.el.getBoundingClientRect()]).reduce((a, b) => (jarak(b[1]) < jarak(a[1]) ? b : a));
    return { h, px: (x - k.left) / k.width, py: (y - k.top) / k.height };
  }
  /** Perbesar; titik PDF `titik` jadi berada di letak layar (x, y). */
  function perbesar(z, titik, x, y) {
    zoom = jepit(z, ZOOM_MIN, ZOOM_MAKS);
    lembar.style.setProperty('--zoom', zoom);
    const k = titik.h.el.getBoundingClientRect();
    gulir.scrollLeft += k.left + titik.px * k.width - x;
    gulir.scrollTop += k.top + titik.py * k.height - y;
    lapor({ zoom });
    clearTimeout(jam);
    jam = setTimeout(gambarBerikutnya, 200);
  }
  function aturZoom(z, x, y) {
    const k = gulir.getBoundingClientRect();
    x ??= k.left + k.width / 2;
    y ??= k.top + k.height / 2;
    perbesar(z, titikDi(x, y), x, y);
  }

  const pendengar = new AbortController();
  const dengar = (nama, f) => gulir.addEventListener(nama, f, { passive: false, signal: pendengar.signal });
  // Cubit: selama jari bergerak lembarnya hanya diregangkan (transform, mulus di HP), baru ditata ulang di akhir
  let cubit = null;
  const dua = ([a, b]) => ({ jarak: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
  dengar('touchstart', (e) => {
    if (e.touches.length !== 2) return selesaiCubit();
    if (e.cancelable) e.preventDefault();
    const d = dua(e.touches);
    const k = lembar.getBoundingClientRect();
    cubit = { ...d, zoom, titik: titikDi(d.x, d.y), kiri: k.left + gulir.scrollLeft, atas: k.top + gulir.scrollTop, dx: d.x - k.left, dy: d.y - k.top };
    lembar.style.willChange = 'transform';
  });
  dengar('touchmove', (e) => {
    if (!cubit || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault();
    const d = dua(e.touches);
    const skala = jepit((cubit.zoom * d.jarak) / cubit.jarak, ZOOM_MIN, ZOOM_MAKS) / cubit.zoom;
    Object.assign(cubit, { x: d.x, y: d.y, skala });
    lembar.style.transform = `translate(${d.x - cubit.kiri + gulir.scrollLeft - cubit.dx * skala}px, ${d.y - cubit.atas + gulir.scrollTop - cubit.dy * skala}px) scale(${skala})`;
    lapor({ zoom: cubit.zoom * skala });
  });
  function selesaiCubit() {
    if (!cubit) return;
    const { skala = 1, titik, x, y } = cubit;
    lembar.style.transform = lembar.style.willChange = '';
    perbesar(cubit.zoom * skala, titik, x, y);
    cubit = null;
  }
  for (const nama of ['touchend', 'touchcancel']) dengar(nama, (e) => e.touches.length < 2 && selesaiCubit());
  // Ketuk atau klik dua kali: dari pas layar perbesar di titik itu; dari perbesaran lain kembali pas layar
  let ketukan = { waktu: -Infinity, x: 0, y: 0 };
  dengar('click', (e) => {
    const ganda = e.timeStamp - ketukan.waktu < KETUK_DUA && Math.hypot(e.clientX - ketukan.x, e.clientY - ketukan.y) < 30;
    ketukan = { waktu: ganda ? -Infinity : e.timeStamp, x: e.clientX, y: e.clientY };
    if (ganda) aturZoom(Math.abs(zoom - 1) > 0.05 ? 1 : 2, e.clientX, e.clientY);
  });
  // Ctrl + roda tetikus, atau cubit di touchpad
  dengar('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    aturZoom(zoom * Math.exp(-jepit(e.deltaY, -30, 30) * 0.008), e.clientX, e.clientY);
  });
  dengar('scroll', periksa);
  pengamatUkuran.observe(gulir);
  ke(mulai);

  return {
    jumlah: halaman.length,
    ke,
    aturZoom: (z) => aturZoom(z),
    hancurkan() {
      mati = true;
      clearTimeout(jam);
      pendengar.abort();
      pengamatHalaman.disconnect();
      pengamatUkuran.disconnect();
      for (const h of halaman) buang(h);
      gulir.replaceChildren();
      tugas.destroy();
    },
  };
}

function rasioHalaman(hal) {
  const { width, height } = hal.getViewport({ scale: 1 });
  return width / height;
}
