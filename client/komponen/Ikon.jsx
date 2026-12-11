// Ikon SVG. Isinya dari shared/ikon.js (sama dengan ikon di template server).
import { PATH_IKON, isiYouTube, ISI_DRIVE } from '../../shared/ikon.js';

/** Ikon garis: <Ikon n="chevron" className="h-4 w-4" />. */
export function Ikon({ n, className = 'h-5 w-5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: PATH_IKON[n] }}
    />
  );
}

/** Ikon YouTube. `putih`: badan putih + segitiga dilubangi, untuk di atas tombol merah. */
export function IkonYouTube({ className = 'h-5 w-7', putih = false }) {
  return <svg className={className} viewBox="0 0 28 20" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: isiYouTube(putih) }} />;
}

/** Ikon Google Drive (segitiga tiga warna). */
export function IkonDrive({ className = 'h-5 w-5' }) {
  return <svg className={className} viewBox="0 0 87.3 78" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: ISI_DRIVE }} />;
}

// Ikon jenis berkas bergaya Google Drive: kotak berwarna + tanda putih
const GARIS = <path d="M7 8.5h10M7 12h10M7 15.5h6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />;
const BERKAS = {
  pdf: ['#EA4335', <text x="12" y="15.4" textAnchor="middle" fill="#fff" fontFamily="Arial, Helvetica, sans-serif" fontSize="8.6" fontWeight="700">PDF</text>],
  dokumen: ['#4285F4', GARIS],
  spreadsheet: ['#0F9D58', <path d="M6.5 8h11v8h-11zM6.5 12h11M12 8v8" fill="none" stroke="#fff" strokeWidth="1.6" />],
  slide: ['#F4B400', <path d="M6.5 8.5h11v7h-11z" fill="none" stroke="#fff" strokeWidth="1.8" />],
  formulir: ['#7248B9', GARIS],
  folder: ['#5F6368', <path d="M6 8h4.5l1.5 1.7h6V16H6z" fill="#fff" />],
  lain: ['#5F6368', GARIS],
};

export function IkonBerkas({ tipe, className = 'h-5 w-5' }) {
  const [warna, tanda] = BERKAS[tipe] || BERKAS.lain;
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="1.5" y="1.5" width="21" height="21" rx="4" fill={warna} />{tanda}</svg>;
}
