// Struktur materi & alamat halaman, dipakai bersama server (server/api.js) dan klien React.
// Subbab bisa berbentuk lengkap (dari materi/*.json: konten, soal) atau ringkas (dari /data/awal:
// isi, nSoal); fungsi di sini menerima keduanya.

export const totalSoal = (subtes) => subtes.topik.reduce((n, t) => n + (Number(t.jumlah) || 0), 0);

/** Jumlah latihan soal satu subbab. */
export const jumlahSoal = (sub) => sub.nSoal ?? (sub.soal?.length || 0);

/** Subbab sudah berisi (rangkuman atau latihan soal). */
export const adaIsi = (sub) => sub.isi ?? ((sub.konten?.length || 0) > 0 || (sub.soal?.length || 0) > 0);

/** Ringkasan materi: jumlah subbab, yang sudah berisi, dan total latihan soal. */
export function statsMateri(materi) {
  const subs = (materi?.bab || []).flatMap((b) => b.subbab || []);
  return {
    subbab: subs.length,
    tersedia: subs.filter(adaIsi).length,
    soal: subs.reduce((n, s) => n + jumlahSoal(s), 0),
  };
}

/**
 * Bagian teks jumlah materi, sama di semua halaman (beranda, ringkasan, kisi-kisi):
 * ["5 bab", "26 subbab", "81 latihan soal"]. `bab` diisi hanya bila jumlah bab perlu disebut.
 * Ditampilkan per bagian (tiap bagian tidak terpotong di tengah), dipisah " · ".
 */
export function bagianJumlah(st, { bab = 0 } = {}) {
  return [
    bab ? `${bab} bab` : '',
    st.tersedia < st.subbab ? `${st.tersedia} dari ${st.subbab} subbab` : `${st.subbab} subbab`,
    st.soal ? `${st.soal} latihan soal` : '',
  ].filter(Boolean);
}

/**
 * Poin kisi-kisi berurutan dikelompokkan menurut `kelompok` di kisi-kisi.json (mis. TIU: Verbal,
 * Numerik, Figural). Poin tanpa kelompok membentuk satu grup berlabel kosong.
 * @returns {Array<{kelompok: string, poin: any[], soal: number}>}
 */
export function kelompokkanPoin(poin) {
  const grup = [];
  for (const p of poin) {
    const k = p.topik.kelompok || '';
    let g = grup.at(-1);
    if (!g || g.kelompok !== k) grup.push((g = { kelompok: k, poin: [], soal: 0 }));
    g.poin.push(p);
    g.soal += Number(p.topik.jumlah) || 0;
  }
  return grup;
}

/**
 * Nama poin kisi-kisi untuk tampilan: `label` di kisi-kisi.json bila ada (mis. "Empat Konsensus
 * Kebangsaan", supaya tidak terbaca "4 4 konsensus" di samping ubin nomor), selain itu tiap kata
 * berhuruf kapital ("Bela negara" → "Bela Negara"), sama dengan ejaan judul bab.
 */
export function namaPoin(topik) {
  if (topik?.label) return topik.label;
  return String(topik?.nama || '').replace(/(^|[\s-])(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
}

/** Awal alamat file video di proyek (folder materi/video/), dilayani server/app.js. */
export const JALUR_VIDEO = '/materi/video/';

/**
 * Jenis tautan referensi untuk halaman Referensi: `video` (YouTube, Google Drive bertanda
 * "video": true, atau file video di proyek) atau `teks` (PDF, dokumen, dan tautan bacaan lain).
 */
export function jenisReferensi(r) {
  if (r?.video || String(r?.url).startsWith(JALUR_VIDEO)) return 'video';
  try {
    const host = new URL(r.url).hostname.replace(/^(www|m)\./, '');
    if (/(^|\.)youtube\.com$|^youtu\.be$|^youtube-nocookie\.com$/.test(host)) return 'video';
  } catch {
    // URL tidak valid: anggap bacaan
  }
  return 'teks';
}

/**
 * Referensi semua subbab satu subtes tanpa duplikat: satu tautan (URL sama) cukup sekali, dengan
 * daftar subbab yang memakainya (`di`: kunci "<bab>/<subbab>"). Urutan mengikuti file materi.
 * @returns {Array<{judul: string, url: string, video?: boolean, jenis: 'video'|'teks', di: string[]}>}
 */
export function kumpulkanReferensi(materi) {
  const peta = new Map();
  for (const b of materi?.bab || []) {
    for (const s of b.subbab || []) {
      for (const r of s.referensi || []) {
        if (!r?.url) continue;
        let e = peta.get(r.url);
        if (!e) peta.set(r.url, (e = { judul: r.judul || '', url: r.url, ...(r.video ? { video: true } : {}), jenis: jenisReferensi(r), di: [] }));
        const k = `${b.id}/${s.id}`;
        if (!e.di.includes(k)) e.di.push(k);
      }
    }
  }
  return [...peta.values()];
}

/**
 * Materi tanpa isi (rangkuman, soal, referensi): cukup untuk daftar materi, kisi-kisi, ringkasan
 * subtes, dan navigasi Sebelumnya/Berikutnya. Isi satu subbab diambil terpisah (/data/subbab/...).
 * `referensi`: jumlah tautan referensi unik per jenis (isi daftarnya lewat /data/referensi/...).
 */
export function ringkasMateri(materi) {
  const ref = kumpulkanReferensi(materi);
  return {
    referensi: { video: ref.filter((r) => r.jenis === 'video').length, teks: ref.filter((r) => r.jenis === 'teks').length },
    bab: (materi?.bab || []).map((b) => ({
      id: b.id,
      judul: b.judul,
      topik: b.topik,
      deskripsi: b.deskripsi,
      subbab: (b.subbab || []).map((s) => ({
        id: s.id,
        judul: s.judul,
        subjudul: s.subjudul,
        isi: adaIsi(s),
        nSoal: jumlahSoal(s),
      })),
    })),
  };
}

/**
 * Susun materi mengikuti kisi-kisi. Tiap poin kisi-kisi (urutan di kisi-kisi.json) membawa bab
 * yang `topik`-nya sama, mis. Pancasila → poin 4 (4 konsensus kebangsaan). Bab tidak bernomor:
 * tampilan menunjukkan induknya lewat garis cabang/jorokan di bawah poin. Bab yang topiknya
 * tidak ada di kisi-kisi masuk `lain`.
 *
 * Bab ber-`topik` "khusus" (mis. Strategi Taklukkan TWK) bukan bagian poin mana pun: tampil di
 * bagian tersendiri "Materi khusus" setelah poin kisi-kisi, dan urutannya paling akhir.
 *
 * Poin `tunggal`: materinya hanya satu bab yang judulnya sama dengan nama poin (mis. poin 1
 * Nasionalisme → bab Nasionalisme). Tampilan menaruh subbabnya langsung di bawah poin, tanpa
 * baris bab yang mengulang nama poin. Begitu poin punya bab kedua, baris bab muncul lagi.
 */
export const TOPIK_KHUSUS = 'khusus';

export function strukturKisi(subtes, materi) {
  const semua = materi?.bab || [];
  const sama = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const poin = subtes.topik.map((topik, i) => ({ topik, no: i + 1, tunggal: false, bab: [] }));
  for (const p of poin) {
    const daftar = semua.filter((b) => b.topik === p.topik.id);
    p.tunggal = daftar.length === 1 && sama(daftar[0].judul, p.topik.nama);
    p.bab = daftar.map((bab) => ({ bab, poin: p }));
  }
  const khusus = semua.filter((b) => b.topik === TOPIK_KHUSUS).map((bab) => ({ bab, poin: null, khusus: true }));
  const lain = semua
    .filter((b) => b.topik !== TOPIK_KHUSUS && !poin.some((p) => p.topik.id === b.topik))
    .map((bab) => ({ bab, poin: null }));
  const urutan = [...poin.flatMap((p) => p.bab), ...lain, ...khusus];
  const peta = new Map(urutan.map((e) => [e.bab, e]));
  return { poin, lain, khusus, urutan, info: (bab) => peta.get(bab) };
}

// ---------- Alamat halaman ----------
const enc = encodeURIComponent;
export const url = {
  beranda: () => '/',
  subtes: (id) => `/subtes/${enc(id)}`,
  subbab: (id, bab, sub) => `/subtes/${enc(id)}/${enc(bab)}/${enc(sub)}`,
  bab: (id, bab) => `/subtes/${enc(id)}#bab-${enc(bab)}`,
  referensi: (id) => `/subtes/${enc(id)}/referensi`,
  poin: (id, topik) => `/subtes/${enc(id)}#poin-${enc(topik)}`,
  // Mini Tryout (latihan berwaktu): halaman semua subtes, daftar per subtes, satu latihan (persiapan →
  // ujian → hasil), dan pembahasannya
  tryout: () => '/tryout',
  latihan: (id) => `/subtes/${enc(id)}/latihan`,
  latihanNo: (id, no) => `/subtes/${enc(id)}/latihan/${enc(no)}`,
  // Dengan `hasil` (id satu pengerjaan di riwayat perangkat): hasil/pembahasan pengerjaan itu
  hasilLatihan: (id, no, hasil) => `/subtes/${enc(id)}/latihan/${enc(no)}?hasil=${enc(hasil)}`,
  pembahasan: (id, no, hasil) => `/subtes/${enc(id)}/latihan/${enc(no)}/pembahasan${hasil ? `?hasil=${enc(hasil)}` : ''}`,
};

// ---------- Aksen warna per subtes (nama kelas ditulis lengkap agar terbaca Tailwind) ----------
export const AKSEN = {
  twk: {
    badge: 'bg-korpri-700 text-white',
    soft: 'bg-korpri-50 text-korpri-800 ring-korpri-200',
    bar: 'bg-korpri-500',
    garis: 'border-t-korpri-600',
    teks: 'text-korpri-700',
    tombol: 'bg-korpri-700 text-white hover:bg-korpri-800',
  },
  tiu: {
    badge: 'bg-emas-500 text-korpri-950',
    soft: 'bg-emas-50 text-emas-800 ring-emas-200',
    bar: 'bg-emas-500',
    garis: 'border-t-emas-500',
    teks: 'text-emas-800',
    tombol: 'bg-emas-500 text-korpri-950 hover:bg-emas-400',
  },
  tkp: {
    badge: 'bg-khaki-500 text-korpri-950',
    soft: 'bg-khaki-50 text-khaki-800 ring-khaki-300',
    bar: 'bg-khaki-500',
    garis: 'border-t-khaki-500',
    teks: 'text-khaki-800',
    tombol: 'bg-khaki-500 text-korpri-950 hover:bg-khaki-400',
  },
};
export const aksen = (id) => AKSEN[id] || AKSEN.twk;
