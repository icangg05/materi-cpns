import { JALUR_DOKUMEN } from '../../shared/dokumen.js';
import { JALUR_VIDEO } from '../../shared/materi.js';

/** Menit awal di tautan YouTube (?t=90, ?t=1h2m3s, ?start=90) → detik. */
function detikAwal(u) {
  const t = u.searchParams.get('t') || u.searchParams.get('start') || '';
  if (/^\d+s?$/.test(t)) return Number.parseInt(t, 10);
  const [, j, m, d] = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/) || [];
  return (Number(j) || 0) * 3600 + (Number(m) || 0) * 60 + (Number(d) || 0);
}

/**
 * Kenali sumber tautan referensi agar tampilannya bisa memakai gaya sumbernya.
 * @returns {{jenis:'youtube'|'drive'|'lokal'|'lain', sumber:string, ket:string, aksi:string, kunci?:string, idVideo?:string, idFile?:string, idPdf?:string, mulai?:number, tipe?:string}}
 * `kunci` ada hanya bila tautannya video yang bisa diputar di dalam web (komponen/Pemutar.jsx): penanda
 * tetap video itu, dipakai juga untuk mengingat posisi terakhirnya (lib/pemutar.js).
 * `idPdf` ada hanya bila tautannya PDF yang dibaca dan bisa diunduh di dalam web (komponen/PenampilPdf.jsx): ID
 * file Drive, atau alamat dokumen di server ini ("/dokumen/…").
 * `video` dan `judul`: dari URL Drive tidak terlihat isinya, jadi video ditandai `video`, PDF dikenali
 * dari judulnya ("… (PDF)").
 * `tipe`: jenis berkas untuk ikonnya (IkonBerkas), hanya pada tautan yang bukan video.
 */
export function infoTautan(alamat, { video = false, judul = '' } = {}) {
  // File video di proyek (materi/video/), dilayani server kita sendiri
  if (String(alamat).startsWith(JALUR_VIDEO)) {
    return { jenis: 'lokal', sumber: '', ket: 'Video', aksi: 'Putar video', kunci: `lokal:${String(alamat).slice(JALUR_VIDEO.length)}` };
  }
  if (String(alamat).startsWith(JALUR_DOKUMEN)) {
    return { jenis: 'lokal', sumber: '', ket: 'PDF', aksi: 'Buka PDF materi', tipe: 'pdf', idPdf: alamat };
  }
  let u;
  try {
    u = new URL(alamat);
  } catch {
    return { jenis: 'lain', sumber: '', ket: 'Tautan', aksi: 'Buka tautan' };
  }
  const host = u.hostname.replace(/^(www|m)\./, '');
  if (/(^|\.)youtube\.com$|^youtu\.be$|^youtube-nocookie\.com$/.test(host)) {
    const jalur = u.pathname.split('/').filter(Boolean);
    const kandidat = host === 'youtu.be' ? jalur[0] : u.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(jalur[0]) ? jalur[1] : '');
    const idVideo = /^[\w-]{11}$/.test(kandidat || '') ? kandidat : undefined;
    if (!idVideo) return { jenis: 'youtube', sumber: 'YouTube', ket: 'YouTube', aksi: 'Tonton di YouTube' };
    return { jenis: 'youtube', sumber: 'YouTube', ket: 'Video YouTube', aksi: 'Putar video YouTube', idVideo, kunci: `yt:${idVideo}`, mulai: detikAwal(u) };
  }
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const p = u.pathname;
    if (video) {
      const [, idJalur] = p.match(/\/file\/d\/([\w-]+)/) || [];
      const idFile = idJalur || (/^[\w-]+$/.test(u.searchParams.get('id') || '') ? u.searchParams.get('id') : undefined);
      if (!idFile) return { jenis: 'drive', sumber: 'Google Drive', ket: 'Video', aksi: 'Tonton video' };
      return { jenis: 'drive', sumber: 'Google Drive', ket: 'Video', aksi: 'Putar video', idFile, kunci: `drive:${idFile}` };
    }
    const [, idFile] = p.match(/\/d\/([\w-]{20,})/) || [];
    if (/\bPDF\b/i.test(judul)) return { jenis: 'drive', sumber: 'Google Drive', ket: 'PDF', aksi: 'Buka PDF materi', tipe: 'pdf', idFile, idPdf: idFile };
    const [ket, tipe] = /\/folders\//.test(p) ? ['Folder Google Drive', 'folder']
      : /^\/document\//.test(p) ? ['Google Dokumen', 'dokumen']
      : /^\/spreadsheets\//.test(p) ? ['Google Spreadsheet', 'spreadsheet']
      : /^\/presentation\//.test(p) ? ['Google Slide', 'slide']
      : /^\/forms\//.test(p) ? ['Google Formulir', 'formulir']
      : ['File Google Drive', 'lain'];
    return { jenis: 'drive', sumber: 'Google Drive', ket, aksi: 'Buka di Google Drive', tipe, idFile };
  }
  return { jenis: 'lain', sumber: host, ket: host, aksi: 'Buka tautan', tipe: /\.pdf$/i.test(u.pathname) ? 'pdf' : 'lain' };
}
