// Tanda "sudah dibaca" per subbab (dipilih pengguna 2026-12-10; sebelumnya pelacak progres sengaja
// tidak dibuat). Subbab ditandai otomatis begitu pembaca sampai di akhir rangkuman materinya
// (halaman/Subbab.jsx → PenandaBaca), dan bisa dibatalkan. Tandanya tampil di Daftar Materi
// (komponen/Toc.jsx) dan daftar subbab di ringkasan subtes.
//
// Disimpan di akun (database, server/dibaca.js; dipindah dari localStorage perangkat atas permintaan
// pengguna di hari yang sama), jadi ikut ke perangkat lain. Tanda akun yang tampil datang bersama
// /data/awal. Perubahan masuk antrean di localStorage lebih dulu (langsung tampil), lalu dikirim lewat
// POST /data/dibaca. Antrean baru dikosongkan setelah server menjawab, jadi tanda yang dibuat saat
// offline tidak hilang dan terkirim begitu online (halaman/Akar.jsx mencoba lagi saat aplikasi dibuka
// dan saat koneksi kembali). Antrean dipisah per akun, seperti antrean riwayat Mini Tryout.
//
// Mode pantau: tanda akun yang dipantau tampil (dari server), tetapi tidak bisa diubah.
import { useSyncExternalStore } from 'react';

const KUNCI_ANTREAN = 'cpns2026.dibacaAntrean'; // { [akun]: { "<subtes>/<bab>/<subbab>": { dibaca, t } } }
/** Satu kiriman paling banyak sekian perubahan (batas server: MAKS_KIRIM di server/dibaca.js). */
const MAKS_KIRIM = 2000;
const KOSONG = {};

const kunciAkun = (nama) => String(nama || '').trim().toLowerCase() || '-';
const objek = (x) => x && typeof x === 'object' && !Array.isArray(x);

let pemilik = '-';
let bisaUbah = false;
let dariServer = {}; // { [subtes]: { "<bab>/<subbab>": ms } }
let tampil = {}; // dariServer + antrean akun ini (bila bisaUbah); objek per subtes tetap sama sampai berubah
let antreanTerakhir = {}; // antrean akun ini saat terakhir disusun, untuk sinkron dengan tab lain
const pendengar = new Set();

// ---------- Antrean di localStorage ----------
// Dipakai bila localStorage tidak bisa ditulis (mode privat, penyimpanan penuh): antrean tetap ada
// sampai halaman dimuat ulang.
let cadangan = null;
function bacaSemua() {
  if (cadangan) return cadangan;
  try {
    const isi = JSON.parse(localStorage.getItem(KUNCI_ANTREAN));
    return objek(isi) ? isi : {};
  } catch {
    return {};
  }
}

/** Antrean `akun`: hanya perubahan yang bentuknya benar. */
function antreanAkun(akun) {
  const m = bacaSemua()[akun];
  if (!objek(m)) return {};
  return Object.fromEntries(Object.entries(m).filter(([k, u]) => k.split('/').length === 3 && objek(u) && typeof u.dibaca === 'boolean'));
}

function tulisAntrean(akun, isi) {
  const { [akun]: _lama, ...lain } = bacaSemua();
  const semua = Object.keys(isi).length ? { ...lain, [akun]: isi } : lain;
  try {
    if (Object.keys(semua).length) localStorage.setItem(KUNCI_ANTREAN, JSON.stringify(semua));
    else localStorage.removeItem(KUNCI_ANTREAN);
    cadangan = null;
  } catch {
    cadangan = semua;
  }
}

// ---------- Salinan yang tampil ----------
/** Bentuk tanda dari server: { [subtes]: { "<bab>/<subbab>": ms } } (bagian yang rusak dibuang). */
function rapikanPeta(x) {
  if (!objek(x)) return {};
  return Object.fromEntries(Object.entries(x).filter(([, m]) => objek(m)));
}

const terapkan = (peta, kunci, u) => {
  const [subtes, bab, sub] = kunci.split('/');
  const m = { ...(peta[subtes] || {}) };
  if (u.dibaca) m[`${bab}/${sub}`] ??= u.t || 1;
  else delete m[`${bab}/${sub}`];
  peta[subtes] = m;
};

function susun() {
  antreanTerakhir = bisaUbah ? antreanAkun(pemilik) : {};
  const baru = { ...dariServer };
  for (const [kunci, u] of Object.entries(antreanTerakhir)) terapkan(baru, kunci, u);
  tampil = baru;
  pendengar.forEach((f) => f());
}

// Versi pertama (tayang 2026-12-10 beberapa jam) menyimpan tanda hanya di perangkat. Tanda itu
// dipindah ke antrean sekali saat akunnya membuka aplikasi, jadi ikut terkirim ke server, lalu
// bagian akun itu dihapus dari kunci lama. Bagian akun lain di perangkat yang sama dibiarkan.
const KUNCI_LAMA = 'cpns2026.dibaca'; // { [akun]: { [subtes]: { "<bab>/<subbab>": ms } } }
function pindahkanTandaLama() {
  try {
    const lama = JSON.parse(localStorage.getItem(KUNCI_LAMA));
    if (!objek(lama) || !objek(lama[pemilik])) return;
    const antrean = antreanAkun(pemilik);
    for (const [subtes, m] of Object.entries(lama[pemilik])) {
      if (!objek(m)) continue;
      for (const [k, t] of Object.entries(m)) {
        const kunci = `${subtes}/${k}`;
        if (k.split('/').length === 2 && !antrean[kunci] && !dariServer[subtes]?.[k]) antrean[kunci] = { dibaca: true, t: Number(t) || Date.now() };
      }
    }
    tulisAntrean(pemilik, antrean);
    const { [pemilik]: _pindah, ...sisa } = lama;
    if (Object.keys(sisa).length) localStorage.setItem(KUNCI_LAMA, JSON.stringify(sisa));
    else localStorage.removeItem(KUNCI_LAMA);
  } catch {
    // Isi rusak atau penyimpanan diblokir: dilewati
  }
}

/**
 * Pasang tanda akun yang tampil (dari /data/awal; null = database sedang bermasalah, yang tampil
 * hanya antrean perangkat ini). `pantau` = mode pantau: hanya melihat.
 */
export function pasangDibaca(nama, tanda, { pantau = false } = {}) {
  pemilik = kunciAkun(nama);
  bisaUbah = !pantau;
  dariServer = rapikanPeta(tanda);
  if (bisaUbah) pindahkanTandaLama();
  susun();
}

/**
 * Tandai (atau batalkan) satu subbab sudah dibaca, lalu kirim ke server. Diabaikan saat mode pantau.
 * @param {boolean} dibaca
 */
export function tandaiDibaca(idSubtes, bab, sub, dibaca = true) {
  if (!bisaUbah || Boolean(tampil[idSubtes]?.[`${bab}/${sub}`]) === dibaca) return;
  tulisAntrean(pemilik, { ...antreanAkun(pemilik), [`${idSubtes}/${bab}/${sub}`]: { dibaca, t: Date.now() } });
  susun();
  kirimDibaca();
}

let sedangKirim = false;
let kirimLagi = false;

/**
 * Kirim antrean akun yang tampil ke server. Yang sudah dijawab tersimpan dibuang dari antrean, juga
 * yang ditolak karena isinya tidak sah (400); gagal (offline, sesi habis, server bermasalah) →
 * antrean dibiarkan dan dicoba lagi lain kali.
 */
export async function kirimDibaca() {
  if (!bisaUbah) return;
  if (sedangKirim) {
    kirimLagi = true;
    return;
  }
  const akun = pemilik;
  const kiriman = Object.entries(antreanAkun(akun)).slice(0, MAKS_KIRIM);
  if (!kiriman.length) return;
  sedangKirim = true;
  try {
    const ubah = kiriman.map(([kunci, u]) => {
      const [subtes, bab, sub] = kunci.split('/');
      return { subtes, bab, sub, dibaca: u.dibaca };
    });
    const res = await fetch('/data/dibaca', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ubah }),
    });
    if (!res.ok && res.status !== 400) return;
    const isi = res.ok ? await res.json().catch(() => ({})) : {};
    if (res.ok && !isi.ok) return;
    // Buang yang terkirim saja: yang diubah lagi selama menunggu jawaban tetap di antrean
    const sisa = antreanAkun(akun);
    for (const [kunci, u] of kiriman) if (sisa[kunci]?.t === u.t && sisa[kunci]?.dibaca === u.dibaca) delete sisa[kunci];
    tulisAntrean(akun, sisa);
    if (akun !== pemilik) return;
    if (objek(isi.dibaca)) dariServer = rapikanPeta(isi.dibaca);
    susun();
  } catch {
    // Offline atau jawaban rusak: dicoba lagi saat online / aplikasi dibuka lagi
  } finally {
    sedangKirim = false;
    if (kirimLagi) {
      kirimLagi = false;
      kirimDibaca();
    }
  }
}

// Antrean diubah tab lain. Perubahan yang hilang dari antrean sudah terkirim oleh tab itu, jadi
// dianggap tersimpan di server; tanpa ini tab ini kembali menampilkan salinan server yang lama.
addEventListener('storage', (e) => {
  if ((e.key !== KUNCI_ANTREAN && e.key !== null) || !bisaUbah) return;
  const kini = antreanAkun(pemilik);
  const peta = { ...dariServer };
  for (const [kunci, u] of Object.entries(antreanTerakhir)) if (!kini[kunci]) terapkan(peta, kunci, u);
  dariServer = peta;
  susun();
});

function langgan(f) {
  pendengar.add(f);
  return () => pendengar.delete(f);
}

/**
 * Tanda sudah dibaca satu subtes milik akun yang tampil. Komponen digambar ulang saat ada yang berubah.
 * @returns {{ada: (bab: string, sub: string) => boolean, jumlah: (bab: {id: string, subbab?: any[]}) => number, aktif: boolean}}
 *   `aktif` false = mode pantau (tanda tampil, tetapi tidak bisa diubah)
 */
export function useDibaca(idSubtes) {
  const tanda = useSyncExternalStore(langgan, () => tampil[idSubtes] || KOSONG);
  const ada = (bab, sub) => Boolean(tanda[`${bab}/${sub}`]);
  return {
    ada,
    /** Jumlah subbab bab ini yang sudah dibaca. */
    jumlah: (bab) => (bab.subbab || []).filter((s) => ada(bab.id, s.id)).length,
    aktif: bisaUbah,
  };
}
