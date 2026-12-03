// Server lokal: npm run dev (dengan Tailwind --watch) atau npm start.
import app from './app.js';

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Materi SKD CPNS 2026 berjalan di http://localhost:${port}`);
});
