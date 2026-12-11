// Isi file Google Drive lewat Drive API dengan API key situs ini (server/config.js, dikirim ke aplikasi sebagai
// `kunciDrive`): dipakai pemutar video (komponen/Pemutar.jsx) dan penampil PDF (komponen/PenampilPdf.jsx).
// Filenya harus dibagikan "Siapa saja yang memiliki link".

export const urlDrive = (id, kunci) => `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&key=${encodeURIComponent(kunci)}`;

/**
 * Kenapa isi file tidak bisa dibuka: 'offline', kode HTTP dari Google (mis. 403), atau 0 bila Google tidak
 * membalas dengan jawaban yang boleh dibaca (diblokir jaringan atau browser).
 */
export async function alasanGagal(alamat) {
  if (!navigator.onLine) return 'offline';
  try {
    const res = await fetch(alamat, { headers: { Range: 'bytes=0-0' }, cache: 'no-store', signal: AbortSignal.timeout(10000) });
    res.body?.cancel();
    return res.status;
  } catch {
    return navigator.onLine ? 0 : 'offline';
  }
}

const POTONG = 4 * 1024 * 1024;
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
  const potongan = [];
  let ada = 0;
  let sisa = 3; // percobaan ulang
  for (;;) {
    try {
      const res = await fetch(urlDrive(id, kunci), { headers: { Range: `bytes=${ada}-${ada + POTONG - 1}` }, signal: sinyal });
      if (res.status === 416) break; // filenya pas habis di batas potongan
      const utuh = res.status === 200 && ada === 0;
      if (res.status !== 206 && !utuh) throw Object.assign(new Error(`Google Drive menjawab ${res.status}.`), { status: res.status });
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
      const ditolak = e.status >= 400 && e.status < 500 && e.status !== 429;
      if (sinyal.aborted || ditolak || sisa-- <= 0) throw e;
      await new Promise((lanjut) => setTimeout(lanjut, 1000));
    }
  }
  const isi = new Blob(potongan);
  tersimpan.set(id, isi);
  if (tersimpan.size > SIMPAN) tersimpan.delete(tersimpan.keys().next().value);
  return isi.arrayBuffer();
}
