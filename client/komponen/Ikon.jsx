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
