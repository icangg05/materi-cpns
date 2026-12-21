// <dialog> yang terhubung dengan riwayat browser (pengganti dialogBerriwayat di app.js lama).
//
// Membuka dialog = menambah satu entri riwayat dengan alamat yang sama dan state {dialog: nama}, jadi
// tombol/gestur Kembali (HP maupun browser) menutup dialog, bukan meninggalkan halaman. Menutup dari
// dalam (tombol Tutup, Esc, klik latar) mundur satu langkah. Tautan di dalam dialog menutup dialog
// dulu (beranimasi), lalu pindah dengan MENGGANTIKAN entri dialog: Kembali dari halaman tujuan
// langsung ke halaman semula, tanpa mampir ke "dialog yang sudah tertutup".
import { useCallback, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { kurangiGerak } from '../lib/penyimpanan.js';

const alamat = (loc) => loc.pathname + loc.search + loc.hash;

/**
 * Keadaan dialog `nama` dari riwayat.
 * @returns {{terbuka: boolean, buka: (ekstra?: object) => boolean, tutup: () => void, state: object|null, kunci: string|null}}
 *   `ekstra` ikut disimpan di state riwayat (mis. tab kisi-kisi yang dibuka); `kunci` berganti tiap kali dibuka.
 *   `terbuka` baru berganti beberapa saat setelah buka() (navigasinya asinkron); hasil buka() = jadi dibuka.
 */
export function useDialog(nama) {
  const location = useLocation();
  const navigate = useNavigate();
  const terbuka = location.state?.dialog === nama;

  const buka = useCallback((ekstra = {}) => {
    if (location.state?.dialog) return false; // dialog lain masih terbuka
    // State halaman (mis. tab halaman Referensi) ikut dibawa, supaya halaman di belakang dialog tidak berubah
    navigate(alamat(location), { state: { ...location.state, ...ekstra, dialog: nama } });
    return true;
  }, [location, navigate, nama]);

  const tutup = useCallback(() => {
    if (location.state?.dialog !== nama) return;
    // Entri dialog selalu dibuat di atas entri halaman; idx 0 hanya terjadi bila riwayat terpotong
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate(alamat(location), { replace: true, state: null });
  }, [location, navigate, nama]);

  return { terbuka, buka, tutup, state: terbuka ? location.state : null, kunci: terbuka ? location.key : null };
}

/**
 * @param {object} p
 * @param {boolean} p.terbuka   dari useDialog
 * @param {() => void} p.onTutup dari useDialog (tutup)
 * @param {(dlg: HTMLDialogElement) => void} [p.onBuka] dipanggil tepat setelah dialog tampil (mengatur gulir/fokus)
 * @param {boolean} [p.latar]   klik latar gelap menutup dialog (drawer, panel Isi halaman)
 * @param {() => void} [p.onTertutup] dipanggil setelah dialog benar-benar tertutup (animasinya selesai dan
 *   halaman di belakangnya tidak lagi inert), mis. untuk memindahkan fokus ke bagian yang baru tampil
 */
export function Dialog({ terbuka, onTutup, onBuka, onTertutup, latar = false, className, labelledBy, children }) {
  const ref = useRef(null);
  const navigate = useNavigate();
  const st = useRef({ menutup: null, kita: false });
  const terbukaRef = useRef(terbuka);
  terbukaRef.current = terbuka;
  const onBukaRef = useRef(onBuka);
  onBukaRef.current = onBuka;

  // Animasi tutup: kelas .menutup dulu (lihat app.css), lalu benar-benar ditutup setelah animasinya selesai
  const tutupBeranimasi = useCallback(() => {
    const dlg = ref.current;
    if (!dlg?.open) return Promise.resolve();
    if (st.current.menutup) return st.current.menutup;
    const tutupAsli = () => {
      st.current.kita = true; // event close berikutnya berasal dari sini, bukan dari browser
      dlg.close();
    };
    if (kurangiGerak.matches) {
      tutupAsli();
      return Promise.resolve();
    }
    st.current.menutup = new Promise((selesai) => {
      let beres = false;
      const akhiri = () => {
        if (beres) return;
        beres = true;
        dlg.removeEventListener('animationend', saatAkhir);
        dlg.classList.remove('menutup');
        st.current.menutup = null;
        if (dlg.open) tutupAsli();
        selesai();
      };
      // Hanya animasi dialog itu sendiri (bukan ::backdrop atau elemen di dalamnya)
      const saatAkhir = (e) => e.target === dlg && !e.pseudoElement && akhiri();
      dlg.addEventListener('animationend', saatAkhir);
      setTimeout(akhiri, 400); // cadangan bila animationend tidak datang
      dlg.classList.add('menutup');
    });
    return st.current.menutup;
  }, []);

  useLayoutEffect(() => {
    const dlg = ref.current;
    if (terbuka) {
      const tampilkan = () => {
        if (!terbukaRef.current || dlg.open) return;
        dlg.showModal();
        onBukaRef.current?.(dlg);
      };
      // Dibuka lagi saat animasi tutup belum selesai: tunggu dulu
      if (st.current.menutup) st.current.menutup.then(tampilkan);
      else tampilkan();
    } else if (dlg.open) {
      tutupBeranimasi();
    }
  }, [terbuka, tutupBeranimasi]);

  function saatKlikTangkap(e) {
    const a = e.target.closest('a[href]');
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const u = new URL(a.href);
    if (u.origin !== window.location.origin) return;
    // Mencegah navigasi bawaan <Link> (ia memeriksa defaultPrevented), lalu pindah sendiri
    e.preventDefault();
    const tujuan = u.pathname + u.search + u.hash;
    tutupBeranimasi().then(() => navigate(tujuan, { replace: true }));
  }

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        // Esc: tahan penutupan bawaan agar ikut beranimasi dan entri riwayatnya dibuang
        e.preventDefault();
        onTutup();
      }}
      onClose={() => {
        const dariKita = st.current.kita;
        st.current.kita = false;
        if (!dariKita && terbukaRef.current) onTutup();
        onTertutup?.();
      }}
      onClick={latar ? (e) => e.target === e.currentTarget && onTutup() : undefined}
      onClickCapture={saatKlikTangkap}
    >
      {children}
    </dialog>
  );
}
