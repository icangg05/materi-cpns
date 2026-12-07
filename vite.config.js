// Build aplikasi React (client/) menjadi satu file JavaScript: public/assets/spa/app.js.
// Namanya tetap (tanpa hash); versi deploy dibawa query ?v= di views/layout.eta, sama seperti CSS.
// CSS tidak lewat Vite: tetap dibuild Tailwind CLI ke public/assets/css/app.css (lihat package.json).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  publicDir: false,
  base: '/assets/spa/',
  build: {
    outDir: 'public/assets/spa',
    emptyOutDir: true,
    assetsDir: '',
    target: 'es2022',
    minify: mode === 'production',
    sourcemap: mode !== 'production',
    // Satu file memang disengaja (lihat atas), jadi ambang peringatan ukuran dinaikkan dari 500 kB.
    // Bila app.js melewati angka ini, pertimbangkan memecah halaman yang jarang dibuka.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: 'client/main.jsx',
      output: {
        entryFileNames: 'app.js',
        chunkFileNames: '[name]-[hash].js',
        assetFileNames: '[name]-[hash][extname]',
      },
    },
  },
}));
