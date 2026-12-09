// Server lokal: npm run dev (dengan Tailwind --watch) atau npm start.
import app from './app.js';
import { tersedia } from './db.js';

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Materi SKD CPNS 2026 berjalan di http://localhost:${port}`);
  if (!tersedia)
    console.warn('DATABASE_URL belum diisi: halaman masuk akan gagal. Isi .env dengan URL branch Neon `dev` (lihat README › Menjalankan).');
});
