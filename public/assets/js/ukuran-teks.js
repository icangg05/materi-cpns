// Ukuran teks pilihan pengguna (menu akun → "Ukuran teks"), disimpan per perangkat di localStorage.
// Skrip biasa di <head> (views/layout.eta): dijalankan sebelum halaman digambar, supaya teks tidak sempat
// tampil dalam ukuran bawaan lalu berubah. Berlaku di semua halaman, termasuk masuk, offline, dan galat.
// Nilai tersimpan = persen (50–150); 100 = bawaan, tidak disimpan. Kunci dan batasnya harus sama dengan
// client/lib/ukuranTeks.js, yang mengurus perubahan nilainya.
(function () {
  try {
    var persen = Number(localStorage.getItem('cpns2026.ukuranTeks'));
    if (persen >= 50 && persen <= 150 && persen !== 100) {
      document.documentElement.style.setProperty('--ukuran-teks', String(persen / 100));
    }
  } catch (e) {
    // Penyimpanan diblokir: ukuran bawaan
  }
})();
