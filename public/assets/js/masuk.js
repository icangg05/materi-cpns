// Halaman masuk. Form tetap jalan tanpa file ini; di sini hanya: tombol lihat/sembunyikan sandi,
// status "Memeriksa…" (tombol redup & nonaktif) saat dikirim, hitung mundur saat dikunci,
// membawa #bagian dari tautan lama melewati proses masuk, dan tanda untuk saran pasang setelah masuk.
const form = document.getElementById('form-masuk');
const nama = form.elements.nama;
const sandi = form.elements.sandi;
const ingat = form.elements.ingat;
const tombol = document.getElementById('masuk-tombol');
const lihat = document.getElementById('masuk-lihat');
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
  pesan.className = `mt-4 rounded-lg px-3 py-2 text-sm pendek:mt-3 ${KELAS_PESAN[jenis]}`;
}

// ---- Lihat / sembunyikan kata sandi ----
function tampilSandi(tampil) {
  sandi.type = tampil ? 'text' : 'password';
  lihat.setAttribute('aria-pressed', String(tampil));
  lihat.setAttribute('aria-label', tampil ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  lihat.querySelector('[data-ikon="lihat"]').hidden = tampil;
  lihat.querySelector('[data-ikon="sembunyi"]').hidden = !tampil;
}
lihat.hidden = false;
lihat.addEventListener('click', () => {
  tampilSandi(sandi.type === 'password');
  // Kursor tetap di akhir isian supaya bisa langsung lanjut mengetik
  if (!sandi.disabled) {
    sandi.focus();
    sandi.setSelectionRange(sandi.value.length, sandi.value.length);
  }
});

// Tautan lama (mis. subtes.html?id=twk#pancasila/sila-1): hash tidak dikirim ke server, jadi ditambahkan di sini
if (location.hash && !form.elements.lanjut.value.includes('#')) form.elements.lanjut.value += location.hash;

function setMemeriksa(aktif) {
  // Isian cukup readOnly (yang disabled tidak ikut terkirim); tombol dinonaktifkan agar redup
  // dan tidak bisa diklik dua kali selama server memeriksa
  nama.readOnly = aktif;
  sandi.readOnly = aktif;
  tombol.disabled = aktif;
  lihat.disabled = aktif;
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
  // Saran memasang aplikasi muncul setiap kali masuk: tandanya ditaruh di sini, dibaca aplikasi saat
  // dimuat, dan dihapus saat saran ditutup. Kunci dan nilainya harus sama dengan di client/lib/pwa.js.
  // Bila masuknya gagal, tanda menunggu sampai masuk yang berhasil.
  try {
    localStorage.setItem('cpns2026.saranPasang', 'masuk');
  } catch {
    // Penyimpanan diblokir: saran tidak muncul, masuk tetap berjalan
  }
  // Sandi disembunyikan lagi, supaya tidak terlihat bila halaman ini dibuka kembali lewat tombol Kembali
  tampilSandi(false);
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
    // Hitung mundur hanya di tombol: pesan (role=alert) tidak diganti tiap detik supaya
    // pembaca layar tidak mengumumkannya berulang-ulang
    if (sisa > 0) {
      tombol.textContent = `Tunggu ${sisa} detik`;
      return;
    }
    clearInterval(timer);
    [nama, sandi, ingat, tombol, lihat].forEach((el) => (el.disabled = false));
    tombol.textContent = 'Masuk';
    tampilPesan('Silakan coba lagi.', 'info');
    (nama.value ? sandi : nama).focus();
  };
  const timer = setInterval(tick, 1000);
  tick();
}
