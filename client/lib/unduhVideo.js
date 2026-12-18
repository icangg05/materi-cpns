// Tombol unduh video referensi (diminta pengguna 2026-12-18), di kartu video (komponen/KartuReferensi.jsx) dan
// pemutar layar besar (komponen/Pemutar.jsx). Videonya ratusan MB, jadi tidak ditampung di memori seperti PDF
// (lib/pdf.js): browser sendiri yang mengunduh, dengan kemajuan di daftar unduhannya.
// - Video Drive lewat server ini (GET /materi/drive/<id>/unduh, server/drive.js). Sebelum mulai, server diperiksa
//   dulu (HEAD). Bila Google menolak server, tombolnya berganti menjadi unduhan langsung dari Google Drive: ketukan
//   berikutnya membuka halaman unduh Drive di tab baru (jaringan pengguna sendiri).
// - File video di proyek (materi/video/) langsung dari server ini.
// - YouTube tidak bisa diunduh.
import { useState } from 'react';

const enc = encodeURIComponent;
const halamanDrive = (id) => `https://drive.usercontent.google.com/download?id=${enc(id)}&export=download`;

/** Ikon tombol per `tahap` useUnduhVideo. */
export const IKON_UNDUH_VIDEO = { '': 'unduh', muat: 'pemutar', mulai: 'cek', drive: 'luar', gagal: 'ulang' };

/** Video ini bisa diunduh: dari Drive atau file di proyek. */
export const bisaDiunduh = (info) => Boolean(info?.kunci) && (info.jenis === 'lokal' || (info.jenis === 'drive' && Boolean(info.idFile)));

/** Unduhan browser dari alamat di situs ini; `nama` kosong = nama dari server (Content-Disposition). */
function mulai(alamat, nama = '') {
  const a = document.createElement('a');
  a.href = alamat;
  a.download = nama;
  document.body.append(a);
  a.click();
  a.remove();
}

/**
 * @param {{url: string, judul?: string, info: object}} r tautan referensi + `info` (lib/tautan.js)
 * @returns {{tahap: ''|'muat'|'mulai'|'drive'|'gagal', kabar: string, label: string, unduh: () => Promise<void>}}
 * `kabar` untuk ditampilkan dan dibacakan (kosong saat diam), `label` untuk tombolnya.
 */
export function useUnduhVideo(r) {
  const [tahap, setTahap] = useState('');
  const [pesan, setPesan] = useState('');
  const { jenis, idFile } = r.info;
  const judul = r.judul || 'Video';

  function selesai() {
    setTahap('mulai');
    setTimeout(() => setTahap((t) => (t === 'mulai' ? '' : t)), 5000);
  }
  function gagal(teks) {
    setPesan(teks);
    setTahap('gagal');
  }

  async function unduh() {
    if (tahap === 'muat') return;
    if (jenis === 'lokal') {
      const ekstensi = String(r.url).match(/\.(\w+)$/)?.[1] || 'mp4';
      mulai(r.url, `${judul.replace(/[\\/:*?"<>|]+/g, ' - ')}.${ekstensi}`);
      return selesai();
    }
    if (tahap === 'drive') {
      // Masih di dalam ketukan pengguna, jadi tab barunya tidak diblokir
      window.open(halamanDrive(idFile), '_blank', 'noopener,noreferrer');
      return setTahap('');
    }
    if (!navigator.onLine) return gagal('Tidak ada koneksi internet. Sambungkan lagi, lalu coba lagi.');
    setTahap('muat');
    const alamat = `/materi/drive/${enc(idFile)}/unduh`;
    try {
      const res = await fetch(alamat, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(25000) });
      if (res.redirected || res.status === 401) return gagal('Sesi sudah berakhir. Muat ulang halaman, lalu masuk lagi.');
      if (res.ok) {
        mulai(alamat);
        return selesai();
      }
      if (res.status === 404) return gagal('Video tidak ditemukan.');
    } catch (e) {
      if (!navigator.onLine) return gagal('Tidak ada koneksi internet. Sambungkan lagi, lalu coba lagi.');
      console.warn('Server unduhan tidak menjawab:', e);
    }
    setTahap('drive');
  }

  const kabar = {
    muat: 'Menyiapkan unduhan…',
    mulai: 'Unduhan dimulai. Lihat kemajuannya di unduhan browser.',
    drive: 'Server sedang ditolak Google. Ketuk tombol unduh lagi untuk mengunduh langsung dari Google Drive.',
    gagal: pesan,
  }[tahap] || '';
  const label = { drive: 'Unduh langsung dari Google Drive (membuka tab baru)', gagal: 'Gagal, unduh lagi' }[tahap] || 'Unduh video';
  return { tahap, kabar, label, unduh };
}
