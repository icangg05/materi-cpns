// Isi file Google Drive untuk pemutar video (komponen/Pemutar.jsx) dan penampil PDF (komponen/PenampilPdf.jsx).
// Filenya harus dibagikan "Siapa saja yang memiliki link". Ada dua jalur:
// 1. langsung ke Drive API, dengan API key situs ini (server/config.js, dikirim ke aplikasi sebagai `kunciDrive`);
// 2. lewat server ini (server/drive.js), bila Google menolak jaringan pengguna (403 "automated queries"; bisa
//    terjadi walau key-nya benar) atau key-nya belum diisi.
const enc = encodeURIComponent;
const urlLangsung = (id, kunci) => `https://www.googleapis.com/drive/v3/files/${enc(id)}?alt=media&key=${enc(kunci)}`;
const urlServer = (id) => `/materi/drive/${enc(id)}`;

// Jalur langsung yang ditolak tidak didahulukan selama 1 jam, juga setelah halaman dimuat ulang
const KUNCI = 'cpns2026.driveDitolak'; // sampai kapan (ms)
const JEDA_LANGSUNG = 60 * 60 * 1000; // ms
let ditolakSampai = bacaDitolak();

function bacaDitolak() {
  try {
    return Number(localStorage.getItem(KUNCI)) || 0;
  } catch {
    return 0;
  }
}

/** Alamat isi file, urut yang dicoba dulu. */
export function sumberDrive(id, kunci) {
  if (!kunci) return [urlServer(id)];
  return Date.now() < ditolakSampai ? [urlServer(id), urlLangsung(id, kunci)] : [urlLangsung(id, kunci), urlServer(id)];
}

/** Alamat dari sumberDrive yang baru saja gagal. */
export function catatGagal(alamat) {
  if (alamat.startsWith('/') || !navigator.onLine) return;
  ditolakSampai = Date.now() + JEDA_LANGSUNG;
  try {
    localStorage.setItem(KUNCI, ditolakSampai);
  } catch {
    // Penyimpanan penuh atau diblokir: diingat sampai halaman dimuat ulang
  }
}

/** Kenapa isi file tidak bisa dibuka, untuk ditampilkan ke pengguna. */
export async function pesanGagal(id) {
  const OFFLINE = 'Tidak ada koneksi internet. Sambungkan lagi, lalu coba lagi.';
  if (!navigator.onLine) return OFFLINE;
  try {
    const res = await fetch(urlServer(id), { headers: { Range: 'bytes=0-0' }, cache: 'no-store', signal: AbortSignal.timeout(25000) });
    if (res.redirected || res.status === 401) return 'Sesi sudah berakhir. Muat ulang halaman, lalu masuk lagi.';
    if (!res.ok) return (await res.json()).pesan;
    return 'Koneksi ke Google Drive terputus. Coba lagi.';
  } catch {
    return navigator.onLine ? 'Google Drive tidak menjawab. Coba lagi sebentar lagi.' : OFFLINE;
  }
}

const POTONG = 4 * 1024 * 1024;
const SEPI = 5000; // ms tanpa jawaban dari Drive API sampai dianggap ditolak
const SIMPAN = 3; // file terakhir yang tetap di memori, supaya membukanya lagi tidak mengunduh ulang
const tersimpan = new Map(); // id → Blob

/**
 * Seluruh isi file, diunduh sepotong-sepotong (Range): kemajuannya terlihat, dan bila koneksi terputus di
 * tengah jalan cukup melanjutkan dari situ.
 * @param {(terunduh: number, total: number) => void} o.kabar total 0 = belum diketahui
 * @returns {Promise<ArrayBuffer>}
 */
export async function unduhDrive(id, kunci, { sinyal, kabar }) {
  const lama = tersimpan.get(id);
  if (lama) return lama.arrayBuffer();
  const sumber = sumberDrive(id, kunci);
  for (const [i, alamat] of sumber.entries()) {
    try {
      const isi = await unduh(alamat, sinyal, kabar);
      tersimpan.set(id, isi);
      if (tersimpan.size > SIMPAN) tersimpan.delete(tersimpan.keys().next().value);
      return isi.arrayBuffer();
    } catch (e) {
      if (sinyal.aborted || i === sumber.length - 1) throw e;
      catatGagal(alamat);
    }
  }
}

/** @returns {Promise<Blob>} */
async function unduh(alamat, sinyal, kabar) {
  const potongan = [];
  let ada = 0;
  let sisa = 3; // percobaan ulang
  for (;;) {
    try {
      const res = await mintaPotong(alamat, ada, sinyal);
      if (res.status === 416) break; // filenya pas habis di batas potongan
      const utuh = res.status === 200 && ada === 0;
      if (res.redirected || (res.status !== 206 && !utuh)) throw Object.assign(new Error(`Google Drive menjawab ${res.status}.`), { status: res.status });
      const total = Number(utuh ? res.headers.get('content-length') : res.headers.get('content-range')?.split('/')[1]) || 0;
      const awal = ada;
      const pembaca = res.body.getReader();
      for (;;) {
        const { done, value } = await pembaca.read();
        if (done) break;
        potongan.push(value);
        ada += value.length;
        kabar(ada, total);
      }
      // Content-Range belum tentu boleh dibaca dari situs lain: potongan yang lebih pendek berarti yang terakhir
      if (utuh || ada - awal < POTONG) break;
      sisa = 3;
    } catch (e) {
      // Ditolak, atau belum dapat apa-apa: coba jalur lain saja. Terputus di tengah jalan: lanjutkan
      if (sinyal.aborted || e.status || !ada || sisa-- <= 0) throw e;
      await new Promise((lanjut) => setTimeout(lanjut, 1000));
    }
  }
  return new Blob(potongan);
}

async function mintaPotong(alamat, dari, sinyal) {
  const batal = new AbortController();
  const hentikan = () => batal.abort();
  sinyal.addEventListener('abort', hentikan);
  const jam = alamat.startsWith('/') ? 0 : setTimeout(hentikan, SEPI);
  try {
    return await fetch(alamat, { headers: { Range: `bytes=${dari}-${dari + POTONG - 1}` }, signal: batal.signal });
  } finally {
    clearTimeout(jam); // jawabannya sudah datang; isinya boleh lama
  }
}
