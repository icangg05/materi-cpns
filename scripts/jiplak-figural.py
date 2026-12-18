"""Menjiplak gambar soal figural TIU (dari video kelas atau PDF) menjadi SVG.

    python scripts/jiplak-figural.py KUNCI VIDEO [nama ...]    soal dari video kelas
    python scripts/jiplak-figural.py --pdf [nama ...]          soal dari PDF di scripts/jiplak-figural.json

KUNCI adalah nama kelompok video di bagian "video" scripts/jiplak-figural.json (misalnya
figural-1), dan VIDEO adalah berkas video kelompok itu (unduh dulu dari "url"-nya, misalnya
dengan yt-dlp). PDF dibaca dari path di JSON; bila PDF-nya bersandi, sandi ditanyakan saat
dijalankan dan tidak disimpan. Tanpa `nama`, semua soal dari sumber itu dijiplak; hasilnya
ditulis ke materi/gambar/figural/<nama>.svg.

Entri soal video: {"nama", "t": detik bingkai, "crop": [x, y, w, h] kotak kasar dalam piksel
asli bingkai video}. "t" boleh berupa daftar detik: yang dijiplak median bingkai-bingkainya,
sehingga kursor yang bergerak hilang. Entri soal PDF: {"nama", "gambar": nomor gambar menurut
`pdfimages -list`}, opsional "crop". Keduanya boleh punya:
  "hapus": [[x, y, w, h], ...]           bagian yang dibuang, misalnya coretan hitam
  "tempel": [[x, y, w, h, kex, key], ...] menyalin kotak ke (kex, key), untuk menambal garis yang
                                         tertimpa kursor diam dengan bagian serupa di sebelahnya
  "matriks": y                           isi di atas baris y (kisi 3×3) diperbesar dan ditaruh di
                                         tengah, di atas opsi, supaya kotaknya terbaca di HP
  "kisi": true                           gambar ulang kisi 3×3 yang samar di sumber
  "abu": [bawah, atas]                   isian abu-abu dengan kecerahan di antara keduanya dijiplak
                                         sebagai lapisan tersendiri di bawah garis hitam
  "ambang" (kecerahan, bawaan 150), "kroma" (bawaan 70), "skala" (pembesaran sebelum dijiplak,
  bawaan 4; 2 cukup untuk gambar PDF yang lebar).

Langkahnya: ambil gambar sumber, potong lalu rapatkan ke isi, perbesar, ambil piksel hitam netral
saja (coretan berwarna pengajar ikut terbuang), lalu jiplak dengan potrace menjadi path SVG.
Butuh ffmpeg (video) atau pdfimages dari poppler-utils (PDF) di PATH, dan paket Python numpy,
pillow, potracer, opencv-python-headless.
"""
import getpass
import io
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import potrace
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SPEC = ROOT / 'scripts' / 'jiplak-figural.json'
KELUAR = ROOT / 'materi' / 'gambar' / 'figural'


def bingkai(video, t):
    """Bingkai di detik `t`; bila `t` daftar detik, median pikselnya (kursor yang bergerak hilang)."""
    if isinstance(t, list):
        return Image.fromarray(np.median([np.asarray(bingkai(video, s)) for s in t], axis=0).astype(np.uint8))
    png = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(t), '-i', video, '-frames:v', '1',
                          '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(png)).convert('RGB')


def gambar_pdf(pdf, sandi, folder):
    """Keluarkan semua gambar di PDF apa adanya; kembalikan fungsi nomor → Image."""
    perintah = ['pdfimages', '-png'] + (['-upw', sandi] if sandi else []) + [str(pdf), f'{folder}/g']
    subprocess.run(perintah, check=True)
    return lambda nomor: Image.open(f'{folder}/g-{nomor:03d}.png').convert('RGB')


def kecerahan(img):
    a = np.asarray(img).astype(np.int16)
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2], a.max(axis=2) - a.min(axis=2)


def topeng_hitam(img, spec):
    """True untuk piksel gelap yang tidak berwarna."""
    lum, kroma = kecerahan(img)
    return (lum < spec.get('ambang', 150)) & (kroma < spec.get('kroma', 70))


def topeng_abu(img, spec, k):
    """True untuk isian abu-abu netral, dengan kecerahan di antara dua angka di "abu".

    Tepi garis hitam yang kabur juga abu-abu, tetapi pitanya tipis, jadi hilang setelah topengnya
    dibuka (erosi lalu dilatasi).
    """
    import cv2
    lum, kroma = kecerahan(img)
    bawah, atas = spec['abu']
    abu = (lum >= bawah) & (lum < atas) & (kroma < 16)
    return cv2.morphologyEx(abu.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3 * k, 3 * k), np.uint8)).astype(bool)


def lapisan_abu(img, abu, k):
    """Path isian abu-abu, dilebarkan sedikit supaya menyelip di bawah garis hitam di atasnya."""
    import cv2
    nada = int(np.median(kecerahan(img)[0][abu]))
    lebar = cv2.dilate(abu.astype(np.uint8), np.ones((k + 1, k + 1), np.uint8)).astype(bool)
    return f'<path fill="#{nada:02x}{nada:02x}{nada:02x}" fill-rule="evenodd" d="{jalur(lebar, k)}"/>'


def hapus(mask, spec, x, y, k=1):
    for hx, hy, hw, hh in spec.get('hapus', []):
        mask[max(0, (hy - y) * k):max(0, (hy - y + hh) * k), max(0, (hx - x) * k):max(0, (hx - x + hw) * k)] = False


def rapat(img, spec):
    """Potong gambar tepat di tepi isinya."""
    ys, xs = np.nonzero(topeng_hitam(img, spec))
    return img.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def susun_matriks(sumber, spec):
    """Kisi di atas baris `matriks` diperbesar sampai 78% lebar opsinya, rata tengah di atas opsi."""
    x, y, w, h = spec.get('crop', [0, 0, *sumber.size])
    a = np.array(sumber)
    for hx, hy, hw, hh in spec.get('hapus', []):
        a[hy:hy + hh, hx:hx + hw] = 255
    sumber = Image.fromarray(a)
    kisi3 = rapat(sumber.crop((x, y, x + w, spec['matriks'])), spec)
    opsi = rapat(sumber.crop((x, spec['matriks'], x + w, y + h)), spec)
    f = max(1, 0.78 * opsi.width / kisi3.width)
    kisi3 = kisi3.resize((round(kisi3.width * f), round(kisi3.height * f)), Image.LANCZOS)
    sela = round(opsi.width * 0.05)
    hasil = Image.new('RGB', (opsi.width + 16, kisi3.height + sela + opsi.height + 16), 'white')
    hasil.paste(kisi3, ((hasil.width - kisi3.width) // 2, 8))
    hasil.paste(opsi, (8, 8 + kisi3.height + sela))
    return hasil


def jiplak(sumber, spec):
    """`sumber`: gambar utuh (bingkai video atau gambar PDF); "crop" memotongnya lebih dulu."""
    for sx, sy, sw, sh, kx, ky in spec.get('tempel', []):
        sumber.paste(sumber.crop((sx, sy, sx + sw, sy + sh)), (kx, ky))
    if spec.get('matriks'):
        sumber = susun_matriks(sumber, spec)
        spec = {k: v for k, v in spec.items() if k not in ('crop', 'hapus')}
    x, y, w, h = spec.get('crop', [0, 0, *sumber.size])
    img = sumber.crop((x, y, x + w, y + h))
    # Rapatkan kotak kasar ke isi gambar (+6 px)
    gelap = topeng_hitam(img, spec)
    hapus(gelap, spec, x, y)
    ys, xs = np.nonzero(gelap)
    pad = 6
    x0, x1 = max(0, xs.min() - pad), min(w, xs.max() + 1 + pad)
    y0, y1 = max(0, ys.min() - pad), min(h, ys.max() + 1 + pad)
    img = img.crop((x0, y0, x1, y1))
    x, y, w, h = x + x0, y + y0, x1 - x0, y1 - y0
    k = spec.get('skala', 4)
    besar = img.resize((w * k, h * k), Image.LANCZOS)
    hitam = topeng_hitam(besar, spec)
    hapus(hitam, spec, x, y, k)
    alas = ''
    if spec.get('abu'):
        abu = topeng_abu(besar, spec, k)
        hitam &= ~abu
        alas = lapisan_abu(besar, abu, k)
    isi = f'{alas}<path fill="#111" fill-rule="evenodd" d="{jalur(hitam, k)}"/>'
    if spec.get('kisi'):
        isi = kisi(img, spec) + isi
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<rect width="{w}" height="{h}" fill="#fff"/>{isi}</svg>\n')


def kisi(img, spec):
    """Kisi 3×3 abu-abu muda di tiap kotak persegi, pengganti kisi samar di sumber."""
    import cv2
    a = np.asarray(img).astype(np.int16)
    gelap = ((0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]) < spec.get('ambang', 150)).astype(np.uint8)
    cnts, _ = cv2.findContours(gelap, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    kotak = []
    for c in cnts:
        x, y, w, h = cv2.boundingRect(c)
        if 50 < w < 260 and 0.85 < w / h < 1.15 and not any(abs(x - o[0]) < 8 and abs(y - o[1]) < 8 for o in kotak):
            kotak.append((x, y, w, h))
    garis = []
    for x, y, w, h in kotak:
        for t in (0.35, 0.65):
            garis.append(f'M{x + w * t:.1f} {y + h * 0.08:.1f}V{y + h * 0.92:.1f}M{x + w * 0.08:.1f} {y + h * t:.1f}H{x + w * 0.92:.1f}')
    return f'<path fill="none" stroke="#d4d4d4" stroke-width="1" d="{"".join(garis)}"/>'


def jalur(mask, k):
    plist = potrace.Bitmap(~mask).trace(turdsize=6 * k, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY,
                                        alphamax=1.0, opticurve=True, opttolerance=0.6)
    f = lambda p: f'{p.x / k:.1f} {p.y / k:.1f}'
    d = []
    for c in plist:
        d.append('M' + f(c.start_point))
        for s in c.segments:
            if s.is_corner:
                d.append('L' + f(s.c) + 'L' + f(s.end_point))
            else:
                d.append('C' + f(s.c1) + ' ' + f(s.c2) + ' ' + f(s.end_point))
        d.append('Z')
    return ''.join(d)


def tulis(spec, sumber):
    svg = jiplak(sumber, spec)
    (KELUAR / f"{spec['nama']}.svg").write_text(svg)
    print(f"{spec['nama']}.svg  {len(svg) // 1024} KB", flush=True)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    data = json.loads(SPEC.read_text())
    arg = sys.argv[1]
    pilih = set(sys.argv[2:] if arg == '--pdf' else sys.argv[3:])
    dipilih = lambda daftar: [s for s in daftar if not pilih or s['nama'] in pilih]
    if arg == '--pdf':
        for sumber in data['pdf']:
            soal = dipilih(sumber['soal'])
            if not soal:
                continue
            pdf = ROOT / sumber['berkas']
            sandi = getpass.getpass(f'Sandi {pdf.name} (kosongkan bila tanpa sandi): ') if sumber.get('bersandi') else ''
            with tempfile.TemporaryDirectory() as folder:
                ambil = gambar_pdf(pdf, sandi, folder)
                for spec in soal:
                    tulis(spec, ambil(spec['gambar']))
    else:
        if arg not in data['video'] or len(sys.argv) < 3:
            sys.exit(f"Pakai: KUNCI VIDEO [nama ...], dengan KUNCI salah satu dari {', '.join(data['video'])}")
        for spec in dipilih(data['video'][arg]['soal']):
            tulis(spec, bingkai(sys.argv[2], spec['t']))
