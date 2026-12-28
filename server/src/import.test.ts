import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import request from 'supertest';
import app from './index.js';
import { pool } from './db.js';
import { clearTables, prepareTestDb } from './test/testDb.js';

beforeAll(prepareTestDb);
beforeEach(clearTables);
afterAll(() => pool.end());

describe('Import', () => {
  const data = (title: string, sujetId = 's1') => ({
    format: 'sujetsIAD', version: 1,
    themes: [{ id: 'th-import', name: 'Importé' }],
    sujets: [{ id: sujetId, themeId: 'th-import', title, jalons: [{ id: 'j1' }] }],
  });
  const send = (mode: string, d: unknown) => request(app).post('/api/v1/import').send({ mode, data: d });
  const titles = async () => (await request(app).get('/api/v1/sujets')).body.map((s: { title: string }) => s.title);

  it('fusionner met à jour sans doublon et conserve le reste', async () => {
    await request(app).post('/api/v1/themes').send({ name: 'Existant' });
    expect((await send('fusionner', data('Avant'))).body).toEqual({ themes: 1, sujets: 1 });
    expect((await send('fusionner', data('Après'))).status).toBe(200);
    expect(await titles()).toEqual(['Après']);
    expect((await request(app).get('/api/v1/themes')).body).toHaveLength(2);
  });

  it('remplacer efface les données existantes', async () => {
    await send('fusionner', data('Ancien'));
    expect((await send('remplacer', data('Seul', 's2'))).status).toBe(200);
    expect(await titles()).toEqual(['Seul']);
    expect((await request(app).get('/api/v1/themes')).body).toHaveLength(1);
  });

  it('un fichier dont un sujet n’a pas de thème est refusé sans rien modifier', async () => {
    await send('fusionner', data('Seul'));
    const bad = { ...data('Perdu'), themes: [] };
    expect((await send('remplacer', bad)).status).toBe(400);
    expect(await titles()).toEqual(['Seul']);
  });

  it('un échec en plein « remplacer » restaure les anciennes données', async () => {
    await send('fusionner', data('Seul'));
    const before = (await request(app).get('/api/v1/sujets')).body;
    // Le caractère nul passe la validation mais PostgreSQL le refuse, après la suppression.
    const res = await send('remplacer', data('nul \u0000', 's9'));
    expect(res.status).toBe(400);
    expect((await request(app).get('/api/v1/sujets')).body).toEqual(before);
  });

  it('un id quelconque donne un UUID stable, un UUID est conservé', async () => {
    const uuid = '3f0c7c1e-6f0a-4d53-9f4e-1f6f4b1a2c3d';
    await send('remplacer', data('A', uuid));
    const first = (await request(app).get('/api/v1/sujets')).body[0];
    expect(first.id).toBe(uuid);
    await send('remplacer', data('B'));
    const second = (await request(app).get('/api/v1/sujets')).body[0];
    expect(second.theme_id).toBe(first.theme_id);
    // Valeur figée : la changer dupliquerait les données déjà importées.
    expect(second.theme_id).toBe('b11efdb6-843d-56b8-a96f-4414bc4ca527');
  });
});

describe('npm run seed', () => {
  const seed = (...args: string[]) => promisify(execFile)(
    process.execPath, ['--import', 'tsx', fileURLToPath(new URL('./seed.ts', import.meta.url)), ...args], { env: process.env });
  const counts = async () => (await pool.query(
    'SELECT (SELECT count(*)::int FROM themes) AS themes, (SELECT count(*)::int FROM sujets) AS sujets')).rows[0];

  it('charge l’exemple, sans doublon ni écrasement au second passage', async () => {
    await seed();
    expect(await counts()).toEqual({ themes: 11, sujets: 32 });
    await pool.query("UPDATE themes SET name='Renommé' WHERE name='Le roman'");
    await seed();
    expect(await counts()).toEqual({ themes: 11, sujets: 32 });
    expect((await pool.query("SELECT 1 FROM themes WHERE name='Renommé'")).rowCount).toBe(1);
  });

  it('échoue sur un fichier absent, base intacte', async () => {
    await expect(seed('/inexistant.json')).rejects.toMatchObject({ code: 1 });
    expect(await counts()).toEqual({ themes: 0, sujets: 0 });
  });
});
