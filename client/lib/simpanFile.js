/** Simpan `blob` ke perangkat sebagai file `nama` (unduhan browser). */
export function simpanFile(blob, nama) {
  const alamat = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = alamat;
  a.download = nama;
  document.body.append(a);
  a.click();
  a.remove();
  // Di iPhone unduhannya baru mulai setelah disetujui pengguna
  setTimeout(() => URL.revokeObjectURL(alamat), 60_000);
}
