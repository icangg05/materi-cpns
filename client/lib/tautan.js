/**
 * Kenali sumber tautan referensi agar tombolnya bisa memakai gaya sumbernya.
 * @returns {{jenis:'youtube'|'drive'|'lain', sumber:string, ket:string, aksi:string, idVideo?:string}}
 * `video`: tandai tautan Drive sebagai video (tidak terlihat dari URL-nya).
 */
export function infoTautan(alamat, { video = false } = {}) {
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
    return { jenis: 'youtube', sumber: 'YouTube', ket: idVideo ? 'Video YouTube' : 'YouTube', aksi: 'Tonton di YouTube', idVideo };
  }
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const p = u.pathname;
    if (video) return { jenis: 'drive', sumber: 'Google Drive', ket: 'Video Google Drive', aksi: 'Tonton di Google Drive' };
    const ket = /\/folders\//.test(p) ? 'Folder Google Drive'
      : /^\/document\//.test(p) ? 'Google Dokumen'
      : /^\/spreadsheets\//.test(p) ? 'Google Spreadsheet'
      : /^\/presentation\//.test(p) ? 'Google Slide'
      : /^\/forms\//.test(p) ? 'Google Formulir'
      : 'File Google Drive';
    return { jenis: 'drive', sumber: 'Google Drive', ket, aksi: 'Buka di Google Drive' };
  }
  return { jenis: 'lain', sumber: host, ket: host, aksi: 'Buka tautan' };
}
