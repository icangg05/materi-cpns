// Mini Tryout (/tryout): halaman khusus di bar bawah HP (di tempat yang dulu Kisi-Kisi) dan di menu
// header. Paling atas panel sorotan emas "Fokus utama: manajemen waktu" (satu kalimat; rincian alokasi
// waktunya hanya di halaman latihan supaya tidak tampil dua kali). Lalu semua latihan berwaktu
// dikelompokkan per subtes, dengan pilihan durasi, ambang batas, dan skor terakhir tiap latihan (hijau
// bila mencapai ambang batas, merah bila di bawahnya; warnanya tidak dijelaskan lagi di halaman ini,
// atas permintaan pengguna). Memilih satu latihan membuka halaman latihannya di bawah subtesnya
// (/subtes/<id>/latihan/<nomor>).
import { Header, Footer, LewatiKonten, PitaJudul } from '../komponen/Bingkai.jsx';
import { SegeraHadir, Rangkai } from '../komponen/Label.jsx';
import { DaftarLatihanSubtes, SorotanWaktu } from '../komponen/Ujian.jsx';
import { useAwal } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { aksen, totalSoal } from '../../shared/materi.js';
import { NILAI_BENAR, rentangDurasi } from '../../shared/latihan.js';

export default function MiniTryout() {
  const { kisi, latihan } = useAwal();
  useJudul(`Mini Tryout · ${SITUS}`);
  const jumlah = kisi.subtes.reduce((n, s) => n + (latihan?.[s.id] || []).length, 0);

  return (
    <div className="flex min-h-screen flex-col">
      <LewatiKonten ke="isi" />
      <Header aktif="tryout" />
      <main className="flex-1">
        <PitaJudul judul="Mini Tryout" ket={<Rangkai bagian={[`${jumlah} latihan tersedia`, 'berwaktu seperti ujian']} />} />
        <div id="isi" tabIndex={-1} className="mx-auto max-w-3xl space-y-8 px-4 py-6 focus:outline-hidden sm:px-6 lg:py-10">
          <SorotanWaktu
            id="fokus-tryout"
            judul={<>Fokus utama: <mark className="stabilo">manajemen waktu</mark></>}
            teks="Mini Tryout melatih kamu mengatur waktu pengerjaan. Selesaikan setiap latihan dalam jatah waktu subtesnya, seperti saat ujian."
          />
          {kisi.subtes.map((s) => {
            const daftar = latihan?.[s.id] || [];
            const ambang = s.ambang ? `ambang batas ${s.ambang} dari ${totalSoal(s) * NILAI_BENAR}` : '';
            return (
              <section key={s.id} aria-labelledby={`tryout-${s.id}`}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span className={`teks-bawaan grid h-10 w-10 shrink-0 place-items-center rounded-lg font-display text-sm font-extrabold ${aksen(s.id).badge}`} aria-hidden="true">{s.kode}</span>
                  <div className="min-w-0">
                    <h2 id={`tryout-${s.id}`} className="text-xl font-extrabold leading-tight tracking-tight text-korpri-900">Mini Tryout {s.kode}</h2>
                    <p className="text-sm text-slate-600"><Rangkai bagian={[rentangDurasi(s.waktu), ambang].filter(Boolean)} /></p>
                  </div>
                </div>
                {daftar.length ? (
                  <DaftarLatihanSubtes subtes={s} daftar={daftar} label={`Latihan ${s.kode} yang tersedia`} />
                ) : (
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3.5 text-slate-700 sm:px-5">
                    Latihan {s.kode} sedang disiapkan <SegeraHadir />
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
