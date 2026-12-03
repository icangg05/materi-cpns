// Halaman masuk. Form tetap jalan tanpa file ini; di sini hanya: status "Memeriksa…" saat dikirim,
// hitung mundur saat dikunci, dan membawa #bagian dari tautan lama melewati proses masuk.
const form = document.getElementById('form-masuk');
const nama = form.elements.nama;
const sandi = form.elements.sandi;
const ingat = form.elements.ingat;
const tombol = document.getElementById('masuk-tombol');
const pesan = document.getElementById('masuk-pesan');

const KELAS_PESAN = {
  kunci: 'bg-amber-50 text-amber-900 ring-1 ring-amber-200',
  info: 'bg-korpri-50 text-korpri-800 ring-1 ring-korpri-200',
  error: 'bg-red-50 text-red-800 ring-1 ring-red-200',
};
const SPINNER = '<svg class="h-5 w-5 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.3" stroke-width="3"></circle>' +
  '<path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round"></path></svg>';

function tampilPesan(teks, jenis) {
  pesan.textContent = teks;
  pesan.className = `mt-4 rounded px-3 py-2 text-sm ${KELAS_PESAN[jenis]}`;
}

// Tautan lama (mis. subtes.html?id=twk#pancasila/sila-1): hash tidak dikirim ke server, jadi ditambahkan di sini
if (location.hash && !form.elements.lanjut.value.includes('#')) form.elements.lanjut.value += location.hash;

function setMemeriksa(aktif) {
  nama.readOnly = aktif;
  sandi.readOnly = aktif;
  tombol.style.cursor = aktif ? 'progress' : '';
  if (aktif) {
    tombol.setAttribute('aria-busy', 'true');
    tombol.innerHTML = `${SPINNER}<span>Memeriksa…</span>`;
  } else {
    tombol.removeAttribute('aria-busy');
    tombol.textContent = 'Masuk';
  }
}

form.addEventListener('submit', (e) => {
  if (form.dataset.mengirim) return e.preventDefault();
  if (!nama.value.trim() || !sandi.value) {
    e.preventDefault();
    tampilPesan('Nama pengguna dan kata sandi wajib diisi.', 'error');
    (nama.value.trim() ? sandi : nama).focus();
    return;
  }
  form.dataset.mengirim = '1';
  setMemeriksa(true);
});

// Kembali ke halaman ini lewat tombol Kembali (bfcache): pulihkan form
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  delete form.dataset.mengirim;
  setMemeriksa(false);
});

// Dikunci setelah salah 3 kali: hitung mundur, lalu buka lagi
const sampai = Number(form.dataset.sampai) || 0;
if (sampai > Date.now()) {
  const tick = () => {
    const sisa = Math.ceil((sampai - Date.now()) / 1000);
    if (sisa > 0) {
      tombol.textContent = `Tunggu ${sisa} detik`;
      tampilPesan(`Terlalu banyak percobaan gagal. Coba lagi dalam ${sisa} detik.`, 'kunci');
      return;
    }
    clearInterval(timer);
    [nama, sandi, ingat, tombol].forEach((el) => (el.disabled = false));
    tombol.textContent = 'Masuk';
    tampilPesan('Silakan coba lagi.', 'info');
    (nama.value ? sandi : nama).focus();
  };
  const timer = setInterval(tick, 1000);
  tick();
}
