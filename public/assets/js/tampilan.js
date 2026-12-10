// Pilihan tampilan per perangkat (menu akun), dipasang sebelum halaman digambar supaya halaman tidak
// sempat tampil dalam ukuran/tema bawaan lalu berubah. Skrip biasa di <head> (views/layout.eta), jadi
// berlaku di semua halaman, termasuk masuk, offline, dan galat.
// - Ukuran teks (localStorage cpns2026.ukuranTeks): persen 50–150; 100 = bawaan, tidak disimpan.
//   Kunci dan batasnya harus sama dengan client/lib/ukuranTeks.js, yang mengurus perubahannya.
// - Tema (localStorage cpns2026.tema): "gelap", "otomatis" (ikuti perangkat), atau tidak ada = terang.
//   Tema gelap = data-tema="gelap" di <html> (src/css/app.css, bagian "Tema gelap"). Kunci dan nilainya
//   harus sama dengan client/lib/tema.js, yang mengurus perubahannya.
// - Zoom layar di HP dimatikan (diminta pengguna 2026-12-10). Chrome Android cukup dengan meta viewport
//   (user-scalable=no, views/layout.eta) dan touch-action di src/css/app.css; Safari iPhone mengabaikan
//   user-scalable=no, jadi gerakan cubitnya (gesturestart, khusus WebKit) ditahan di sini.
(function () {
  var akar = document.documentElement;
  try {
    var persen = Number(localStorage.getItem('cpns2026.ukuranTeks'));
    if (persen >= 50 && persen <= 150 && persen !== 100) {
      akar.style.setProperty('--ukuran-teks', String(persen / 100));
    }
  } catch (e) {
    // Penyimpanan diblokir: ukuran bawaan
  }
  try {
    var tema = localStorage.getItem('cpns2026.tema');
    if (tema === 'gelap' || (tema === 'otomatis' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      akar.setAttribute('data-tema', 'gelap');
    }
  } catch (e) {
    // Penyimpanan diblokir: tema terang
  }
  document.addEventListener('gesturestart', function (e) {
    e.preventDefault();
  }, { passive: false });
})();
