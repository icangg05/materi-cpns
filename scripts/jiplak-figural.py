"""Menjiplak gambar soal figural TIU (dari video kelas atau PDF) menjadi SVG.

    python scripts/jiplak-figural.py VIDEO [nama ...]    soal dari video kelas
    python scripts/jiplak-figural.py --pdf [nama ...]    soal dari PDF di scripts/jiplak-figural.json

VIDEO adalah berkas video yang tercantum di scripts/jiplak-figural.json (unduh dulu, misalnya
dengan yt-dlp). PDF dibaca dari path di JSON; bila PDF-nya bersandi, sandi ditanyakan saat
dijalankan dan tidak disimpan. Tanpa `nama`, semua soal dari sumber itu dijiplak; hasilnya
ditulis ke materi/gambar/figural/<nama>.svg.

Entri soal video: {"nama", "t": detik bingkai, "crop": [x, y, w, h] kotak kasar di bingkai
1280×720}. Entri soal PDF: {"nama", "gambar": nomor gambar menurut `pdfimages -list`}, opsional
"crop". Keduanya boleh punya "hapus": [[x, y, w, h], ...] (misalnya kursor), "kisi": true
(gambar ulang kisi 3×3 yang samar di sumber), "ambang" (kecerahan, bawaan 150), "kroma" (bawaan
70), dan "skala" (pembesaran sebelum dijiplak, bawaan 4; 2 cukup untuk gambar PDF yang lebar).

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
    png = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(t), '-i', video, '-frames:v', '1',
                          '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(png)).convert('RGB')


def gambar_pdf(pdf, sandi, folder):
    """Keluarkan semua gambar di PDF apa adanya; kembalikan fungsi nomor → Image."""
    perintah = ['pdfimages', '-png'] + (['-upw', sandi] if sandi else []) + [str(pdf), f'{folder}/g']
    subprocess.run(perintah, check=True)
    return lambda nomor: Image.open(f'{folder}/g-{nomor:03d}.png').convert('RGB')


def topeng_hitam(img, spec):
    """True untuk piksel gelap yang tidak berwarna."""
    a = np.asarray(img).astype(np.int16)
    lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    kroma = a.max(axis=2) - a.min(axis=2)
    return (lum < spec.get('ambang', 150)) & (kroma < spec.get('kroma', 70))


def hapus(mask, spec, x, y, k=1):
    for hx, hy, hw, hh in spec.get('hapus', []):
        mask[max(0, (hy - y) * k):max(0, (hy - y + hh) * k), max(0, (hx - x) * k):max(0, (hx - x + hw) * k)] = False


def jiplak(sumber, spec):
    """`sumber`: gambar utuh (bingkai video atau gambar PDF); "crop" memotongnya lebih dulu."""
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
    isi = f'<path fill="#111" fill-rule="evenodd" d="{jalur(hitam, k)}"/>'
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
    arg, pilih = sys.argv[1], set(sys.argv[2:])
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
        for spec in dipilih(data['soal']):
            tulis(spec, bingkai(arg, spec['t']))
