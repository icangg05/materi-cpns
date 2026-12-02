// Konfigurasi Tailwind Play CDN — dipakai bersama oleh semua halaman.
// Palet diambil dari seragam PNS: biru batik Korpri, emas lambang Korpri, khaki PDH.
tailwind.config = {
  theme: {
    // Sudut tipis di seluruh situs: pakai `rounded` (2px). `rounded-full` hanya untuk titik kecil.
    // Ukuran lain (rounded-xl, -2xl, …) sengaja tidak ada agar tidak muncul lagi tanpa sengaja.
    borderRadius: {
      none: '0',
      DEFAULT: '2px',
      full: '9999px',
    },
    extend: {
      // Dua peran: `sans` (Public Sans) untuk antarmuka & judul, `baca` (Atkinson Hyperlegible Next) untuk teks
      // yang dibaca: paragraf materi, isi daftar/tabel, kutipan, soal, opsi, pembahasan.
      // File font di-host sendiri: assets/fonts (lihat @font-face di assets/css/styles.css).
      fontFamily: {
        sans: ['"Public Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        baca: ['"Atkinson Hyperlegible Next"', '"Public Sans"', 'system-ui', 'sans-serif'],
      },
      // Skala font = 0,9 × ukuran bawaan Tailwind (tampilan lebih lega),
      // kecuali xs/sm yang dinaikkan agar teks fungsional tidak di bawah 12px di HP.
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.8125rem', { lineHeight: '1.2rem' }],
        base: ['0.9rem', { lineHeight: '1.35rem' }],
        lg: ['1.0125rem', { lineHeight: '1.575rem' }],
        xl: ['1.125rem', { lineHeight: '1.575rem' }],
        '2xl': ['1.35rem', { lineHeight: '1.8rem' }],
        '3xl': ['1.6875rem', { lineHeight: '2.025rem' }],
        '4xl': ['2.025rem', { lineHeight: '2.25rem' }],
        '5xl': ['2.7rem', { lineHeight: '1' }],
      },
      colors: {
        korpri: {
          50: '#EEF4FB',
          100: '#D8E6F6',
          200: '#B3CDEC',
          300: '#82ACDD',
          400: '#4F86CA',
          500: '#2D67B3',
          600: '#1F5299',
          700: '#1A437D',
          800: '#183A67',
          900: '#152F52',
          950: '#0E1E36',
        },
        emas: {
          50: '#FBF6E9',
          100: '#F5E9C4',
          200: '#EED89A',
          300: '#E6C66B',
          400: '#D9AF45',
          500: '#C99A2E',
          600: '#A97D20',
          700: '#86611C',
          800: '#6A4C18',
        },
        khaki: {
          50: '#F8F5EC',
          100: '#F1ECDD',
          200: '#E4DBC0',
          300: '#D6C9A3',
          400: '#C3B48A',
          500: '#B09F70',
          600: '#958459',
          700: '#7A6C45',
          800: '#5E5336',
        },
      },
      maxWidth: {
        baca: '72ch',
      },
    },
  },
};
