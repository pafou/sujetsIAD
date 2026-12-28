import { describe, it, beforeAll, afterAll, expect } from 'vitest';
import pg from 'pg';
import request from 'supertest';
import app from './index.js';
import { pool } from './db.js';

const schemaSQL = `
CREATE TABLE IF NOT EXISTS themes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  description VARCHAR(300),
  color VARCHAR(9) NOT NULL DEFAULT '#324B6B',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sujets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_id UUID NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

beforeAll(async () => {
  // Les tests vident les tables : on refuse toute base qui n'est pas dédiée aux tests.
  const url = new URL(process.env.DATABASE_URL!);
  const db = url.pathname.slice(1);
  if (!/^\w+_test$/.test(db)) throw new Error(`Base « ${db} » refusée : son nom doit finir par _test`);

  url.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname=$1', [db]);
    if (!rowCount) await admin.query(`CREATE DATABASE ${db}`);
  } finally {
    await admin.end();
  }
  await pool.query(schemaSQL);
  await pool.query('TRUNCATE sujets, themes CASCADE');
});

afterAll(() => pool.end());

describe('API themes/sujets', () => {
  it('CRUD thème', async () => {
    const res = await request(app).post('/api/v1/themes').send({ name: 'Thème A', color: '#324B6B' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Thème A');
    const id = res.body.id;

    const list = await request(app).get('/api/v1/themes');
    expect(list.status).toBe(200);
    expect(list.body.length).toBeGreaterThan(0);

    const upd = await request(app).put(`/api/v1/themes/${id}`).send({ name: 'Thème B' });
    expect(upd.status).toBe(200);
    expect(upd.body.name).toBe('Thème B');

    const del = await request(app).delete(`/api/v1/themes/${id}`);
    expect(del.status).toBe(204);
  });

  it('CRUD sujet', async () => {
    const t = await request(app).post('/api/v1/themes').send({ name: 'Thème S' });
    const tid = t.body.id;

    const res = await request(app).post('/api/v1/sujets').send({ themeId: tid, title: 'Sujet 1', description: 'desc' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Sujet 1');
    const id = res.body.id;

    const list = await request(app).get('/api/v1/sujets?themeId=' + tid);
    expect(list.status).toBe(200);
    expect(list.body.length).toBeGreaterThan(0);

    const upd = await request(app).put(`/api/v1/sujets/${id}`).send({ title: 'Sujet 2' });
    expect(upd.status).toBe(200);
    expect(upd.body.title).toBe('Sujet 2');

    const del = await request(app).delete(`/api/v1/sujets/${id}`);
    expect(del.status).toBe(204);
  });
});

describe('Requêtes invalides', () => {
  const unknown = '00000000-0000-4000-8000-000000000000';

  it.each([
    ['thème sans nom', 'post', '/api/v1/themes', {}],
    ['modification de thème invalide', 'put', `/api/v1/themes/${unknown}`, { name: '' }],
    ['id de thème mal formé', 'delete', '/api/v1/themes/abc', undefined],
    ['sujet sans thème', 'post', '/api/v1/sujets', { title: 'X' }],
    ['sujet sur un thème inexistant', 'post', '/api/v1/sujets', { themeId: unknown, title: 'X' }],
    ['id de sujet mal formé', 'put', '/api/v1/sujets/abc', { title: 'X' }],
    ['filtre de thème mal formé', 'get', '/api/v1/sujets?themeId=abc', undefined],
    ['import vide', 'post', '/api/v1/import', {}],
  ] as const)('%s → 400', async (_label, method, url, body) => {
    const res = await request(app)[method](url).send(body);
    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe('string');
  });

  it('JSON mal formé → 400', async () => {
    const res = await request(app).post('/api/v1/themes').set('Content-Type', 'application/json').send('{');
    expect(res.status).toBe(400);
  });

  it('thème inconnu → 404', async () => {
    const res = await request(app).put(`/api/v1/themes/${unknown}`).send({ name: 'X' });
    expect(res.status).toBe(404);
  });
});

describe('Import', () => {
  const data = (title: string, sujetId = 's1') => ({
    format: 'sujetsIAD', version: 1,
    themes: [{ id: 'th-import', name: 'Importé' }],
    sujets: [{ id: sujetId, themeId: 'th-import', title, jalons: [{ id: 'j1' }] }],
  });
  const send = (mode: string, d: unknown) => request(app).post('/api/v1/import').send({ mode, data: d });
  const titles = async () => (await request(app).get('/api/v1/sujets')).body.map((s: { title: string }) => s.title);

  it('fusionner met à jour sans doublon et conserve le reste', async () => {
    await pool.query('TRUNCATE sujets, themes CASCADE');
    await request(app).post('/api/v1/themes').send({ name: 'Existant' });
    expect((await send('fusionner', data('Avant'))).body).toEqual({ themes: 1, sujets: 1 });
    expect((await send('fusionner', data('Après'))).status).toBe(200);
    expect(await titles()).toEqual(['Après']);
    expect((await request(app).get('/api/v1/themes')).body).toHaveLength(2);
  });

  it('remplacer efface les données existantes', async () => {
    expect((await send('remplacer', data('Seul', 's2'))).status).toBe(200);
    expect(await titles()).toEqual(['Seul']);
    expect((await request(app).get('/api/v1/themes')).body).toHaveLength(1);
  });

  it('un fichier refusé ne modifie rien', async () => {
    const bad = { ...data('Perdu'), themes: [] };
    expect((await send('remplacer', bad)).status).toBe(400);
    expect(await titles()).toEqual(['Seul']);
  });
});
