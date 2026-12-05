// Aplikasi React (SPA). Express menyajikan kerangka HTML (views/spa.eta) untuk setiap alamat halaman;
// file ini merender halamannya di browser dan menangani perpindahan halaman tanpa memuat ulang.
// Dibuild Vite menjadi public/assets/spa/app.js (lihat vite.config.js).
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { muatAwal, muatSubbab, muatReferensi, muatInfoLogin } from './data.js';
import { mulaiPwa } from './lib/pwa.js';
import { Kerangka, Akar, TidakDitemukan, KotakGalat, GalatAkar } from './halaman/Akar.jsx';
import Beranda from './halaman/Beranda.jsx';
import SubtesLayout, { Ringkasan, BabAlih } from './halaman/Subtes.jsx';
import Subbab from './halaman/Subbab.jsx';
import Referensi from './halaman/Referensi.jsx';
import InfoLogin from './halaman/InfoLogin.jsx';

// Sisa situs statis lama (sesi, kunci, kerangka muat di localStorage) tidak dipakai lagi
for (const k of ['cpns2026.sesi', 'cpns2026.gagal', 'cpns2026.kerangka']) {
  try {
    localStorage.removeItem(k);
  } catch {
    // diblokir: abaikan
  }
}

mulaiPwa();

const router = createBrowserRouter([
  {
    Component: Kerangka,
    errorElement: <GalatAkar />,
    // Sebelum data pertama datang: kosong (latar body sudah sesuai halaman)
    hydrateFallbackElement: <div className="min-h-screen" />,
    children: [
      { path: '/info-login', loader: muatInfoLogin, Component: InfoLogin },
      {
        id: 'akar',
        path: '/',
        loader: muatAwal,
        Component: Akar,
        errorElement: <GalatAkar />,
        children: [
          { index: true, Component: Beranda },
          {
            path: 'subtes/:id',
            Component: SubtesLayout,
            children: [
              { index: true, Component: Ringkasan },
              // Segmen tetap "referensi" didahulukan router di atas :bab (tidak ada bab ber-id itu)
              { path: 'referensi', loader: muatReferensi, Component: Referensi, errorElement: <KotakGalat /> },
              { path: ':bab', Component: BabAlih },
              { path: ':bab/:sub', loader: muatSubbab, Component: Subbab, errorElement: <KotakGalat /> },
            ],
          },
          { path: '*', Component: TidakDitemukan },
        ],
      },
    ],
  },
]);

createRoot(document.getElementById('app')).render(<RouterProvider router={router} />);
