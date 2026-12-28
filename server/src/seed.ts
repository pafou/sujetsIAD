// Charge un export JSON « sujetsIAD » (thèmes et sujets) dans PostgreSQL.
// Usage : npm run seed [-- chemin/vers/fichier.json]
// Rejouable : les lignes déjà présentes sont conservées telles quelles.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import { exportSchema, importData } from './importer.js';

const file = process.argv[2] ?? fileURLToPath(new URL('../../exemple-litterature.json', import.meta.url));
try {
  const data = exportSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
  const { themes, sujets } = await importData(data, 'completer');
  console.log(`Thèmes ajoutés : ${themes}/${data.themes.length}`);
  console.log(`Sujets ajoutés : ${sujets}/${data.sujets.length}`);
  const jalons = data.sujets.reduce((n, s) => n + s.jalons.length, 0);
  if (jalons) console.log(`Jalons ignorés (hors périmètre v1) : ${jalons}`);
} catch (e) {
  console.error('Échec du chargement :', e);
  process.exitCode = 1;
} finally {
  await pool.end();
}
