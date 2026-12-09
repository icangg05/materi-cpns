// Mode pantau (server/auth.js): akun pemantau melihat aplikasi sebagai akun lain, hanya untuk melihat.
// Selama mode ini, pengerjaan soal (latihan subbab dan Mini Tryout) dimatikan dan aplikasi tidak
// menulis apa pun ke penyimpanan perangkat atas nama akun yang dipantau.
import { useAwal } from '../data.js';

/** {oleh} bila sedang mode pantau (nama akun yang dipantau = pengguna.nama), selain itu null. */
export const usePantau = () => useAwal()?.pengguna?.pantau || null;
