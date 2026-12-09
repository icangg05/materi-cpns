#!/usr/bin/env node
// Membuat tabel dan indeks yang belum ada (server/skema.sql). Aman dijalankan berulang.
//   npm run db:siapkan   → memakai DATABASE_URL dari .env (branch Neon `dev`)
import { siapkanSkema } from '../server/skema.js';

await siapkanSkema();
console.log('Skema siap.');
