// Mencetak sumber HTML dokumen (materi/dokumen/*.html) menjadi PDF A4 dengan Chrome headless
// (Page.printToPDF), lalu (opsional) membuat sampulnya untuk tombol di beranda.
//
//   node scripts/cetak-dokumen.mjs materi/dokumen/strategi-skd.html materi/dokumen/strategi-skd-cpns-2026.pdf \
//     --sampul public/assets/img/sampul-strategi-skd.webp
//
// Ukuran kertas dan margin diatur @page di HTML-nya. Kaki tiap halaman: <title> dokumen dan nomor halaman.
// Butuh google-chrome (atau CHROME=<path>); sampul butuh pdftoppm (poppler) dan python3 + Pillow.
// Setelah mencetak, sesuaikan `halaman` di shared/dokumen.js dengan jumlah halaman yang dicetak skrip ini.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [masuk, keluar, ...sisa] = process.argv.slice(2);
const iSampul = sisa.indexOf('--sampul');
const sampul = iSampul >= 0 ? sisa[iSampul + 1] : '';
if (!masuk || !keluar || (iSampul >= 0 && !sampul)) {
  console.error('Pakai: node scripts/cetak-dokumen.mjs <sumber.html> <hasil.pdf> [--sampul <sampul.webp>]');
  process.exit(1);
}

const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cetak-dokumen-'));
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });

try {
  let ws;
  for (let i = 0; i < 60 && !ws; i++) {
    try {
      const daftar = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const hal = daftar.find((x) => x.type === 'page');
      if (hal) ws = new WebSocket(hal.webSocketDebuggerUrl);
    } catch {
      await tunggu(250);
    }
  }
  if (!ws) throw new Error('Chrome tidak bisa dihubungi');
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const tunda = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && tunda.has(m.id)) {
      tunda.get(m.id)(m);
      tunda.delete(m.id);
    }
  });
  const kirim = (method, params = {}) => new Promise((r) => {
    const i = ++id;
    tunda.set(i, r);
    ws.send(JSON.stringify({ id: i, method, params }));
  });

  await kirim('Page.enable');
  await kirim('Page.navigate', { url: pathToFileURL(path.resolve(masuk)).href });
  await tunggu(1500);
  await kirim('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });

  const kaki = `<div style="width:100%;padding:0 16mm;display:flex;justify-content:space-between;font-family:Inter,'DejaVu Sans',sans-serif;font-size:8pt;color:#475569;">
    <span class="title"></span><span>Halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></span></div>`;
  const hasil = await kirim('Page.printToPDF', {
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: kaki,
  });
  if (!hasil.result?.data) throw new Error(`Gagal mencetak: ${JSON.stringify(hasil.error || hasil)}`);
  fs.writeFileSync(keluar, Buffer.from(hasil.result.data, 'base64'));
  const halaman = execFileSync('pdfinfo', [keluar]).toString().match(/Pages:\s+(\d+)/)?.[1];
  console.log(`${keluar}: ${halaman || '?'} halaman`);
  ws.close();

  if (sampul) {
    // Halaman pertama 120×170 (rasio A4), sama dengan ukuran <img> tombol di beranda
    const png = path.join(dir, 'sampul');
    execFileSync('pdftoppm', ['-f', '1', '-l', '1', '-r', '60', '-png', '-singlefile', keluar, png]);
    execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image\nim = Image.open(sys.argv[1]).convert("RGB")\nim.resize((120, 170), Image.LANCZOS).save(sys.argv[2], "WEBP", quality=88)', `${png}.png`, sampul]);
    console.log(`${sampul}: sampul 120×170`);
  }
} finally {
  chrome.kill();
  await tunggu(500);
  fs.rmSync(dir, { recursive: true, force: true });
}
