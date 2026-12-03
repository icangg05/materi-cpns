// Template engine: Eta (https://eta.js.org). Template .eta dikompilasi menjadi fungsi JavaScript
// sekali lalu di-cache (produksi), jadi render tiap permintaan hanya pemanggilan fungsi biasa.
// Di dalam template: `it` = data halaman, `h` = helper (server/helpers.js) + konfigurasi situs.
import path from 'node:path';
import { Eta } from 'eta';
import * as helpers from './helpers.js';
import { ROOT, PROD, VERSI_ASET, SITUS } from './config.js';

const eta = new Eta({
  views: path.join(ROOT, 'views'),
  cache: PROD,
  cacheFilepaths: PROD,
  escapeFunction: helpers.esc,
  // Fungsi template dipanggil dengan `this` = instance Eta; helper disediakan sebagai `h`
  functionHeader: 'const h = this.h;',
});
eta.h = { ...helpers, VERSI_ASET, SITUS };

/** Render template `nama` (relatif ke views/, tanpa .eta) lalu kirim sebagai HTML. */
export function render(res, nama, data = {}, status = 200) {
  const html = eta.render(nama, { pengguna: res.locals.pengguna || null, ...data });
  res.status(status).type('html').send(html);
}
