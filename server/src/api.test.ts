import { describe, it, beforeAll, beforeEach, afterAll, expect, vi } from 'vitest';
import request from 'supertest';
import app from './index.js';
import { pool } from './db.js';
import { clearTables, prepareTestDb } from './test/testDb.js';

beforeAll(prepareTestDb);
beforeEach(clearTables);
afterAll(() => pool.end());

const T = '/api/v1/themes';
const S = '/api/v1/sujets';
const newTheme = async (body: object = {}) => (await request(app).post(T).send({ name: 'Thème', ...body }).expect(201)).body;
const newSujet = async (themeId: string, body: object = {}) =>
  (await request(app).post(S).send({ themeId, title: 'Sujet', ...body }).expect(201)).body;
const search = async (query: Record<string, string>) =>
  (await request(app).get(S).query(query).expect(200)).body.map((s: { title: string }) => s.title);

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

describe('Thèmes et sujets', () => {
  it('supprimer un thème supprime ses sujets, pas ceux des autres', async () => {
    const a = await newTheme(), b = await newTheme();
    await newSujet(a.id, { title: 'A1' });
    await newSujet(b.id, { title: 'B1' });
    await request(app).delete(`${T}/${a.id}`).expect(204);
    expect(await search({})).toEqual(['B1']);
  });

  it('change un sujet de thème sans toucher aux autres champs', async () => {
    const a = await newTheme(), b = await newTheme();
    const s = await newSujet(a.id, { title: 'X', description: 'texte' });
    const { body } = await request(app).put(`${S}/${s.id}`).send({ themeId: b.id }).expect(200);
    expect(body).toMatchObject({ theme_id: b.id, title: 'X', description: 'texte' });
  });

  it('une modification partielle de thème conserve les autres champs', async () => {
    const t = await newTheme({ description: 'desc', color: '#0085CC' });
    const { body } = await request(app).put(`${T}/${t.id}`).send({ name: 'Autre' }).expect(200);
    expect(body).toMatchObject({ name: 'Autre', description: 'desc', color: '#0085CC' });
  });

  it('vide une description', async () => {
    const t = await newTheme({ description: 'desc' });
    const s = await newSujet(t.id, { description: 'desc' });
    expect((await request(app).put(`${T}/${t.id}`).send({ description: '' })).body.description).toBe('');
    expect((await request(app).put(`${S}/${s.id}`).send({ description: '' })).body.description).toBe('');
  });

  it.each([['thème', T], ['sujet', S]])('GET par id : %s', async (_label, base) => {
    const t = await newTheme();
    const item = base === T ? t : await newSujet(t.id);
    expect((await request(app).get(`${base}/${item.id}`).expect(200)).body).toEqual(item);
    await request(app).get(`${base}/00000000-0000-4000-8000-000000000000`).expect(404);
    await request(app).get(`${base}/abc`).expect(400);
  });

  it('refuse les noms et titres vides ou faits d’espaces', async () => {
    const t = await newTheme();
    await request(app).post(T).send({ name: '   ' }).expect(400);
    await request(app).post(S).send({ themeId: t.id, title: '   ' }).expect(400);
  });

  it.each(['rouge', '#12', '#GGGGGG'])('refuse la couleur %s', async color => {
    await request(app).post(T).send({ name: 'X', color }).expect(400);
  });
});

describe('Recherche', () => {
  let themeA: string;
  beforeEach(async () => {
    themeA = (await newTheme({ name: 'A' })).id;
    const b = (await newTheme({ name: 'B' })).id;
    await newSujet(themeA, { title: 'La Fable', description: 'La Fontaine' });
    await newSujet(themeA, { title: 'Utopie', description: 'Thomas More' });
    await newSujet(b, { title: 'Réduction 50%', description: 'fable moderne' });
  });

  it('dans le titre et la description, sans tenir compte de la casse', async () => {
    expect(await search({ q: 'utop' })).toEqual(['Utopie']);
    expect(await search({ q: 'FONTAINE' })).toEqual(['La Fable']);
    expect((await search({ q: 'FABLE' })).sort()).toEqual(['La Fable', 'Réduction 50%']);
  });
  it('combinée au filtre par thème', async () => {
    expect(await search({ q: 'fable', themeId: themeA })).toEqual(['La Fable']);
  });
  it('une tentative d’injection SQL reste sans effet', async () => {
    expect(await search({ q: "'; DROP TABLE sujets; --" })).toEqual([]);
    expect(await search({})).toHaveLength(3);
  });
  it('% et _ et \\ sont cherchés tels quels', async () => {
    expect(await search({ q: '%' })).toEqual(['Réduction 50%']);
    expect(await search({ q: '_' })).toEqual([]);
    expect(await search({ q: '\\' })).toEqual([]);
  });
});

describe('Robustesse', () => {
  it('une erreur de base donne un 500 sans détail technique', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const query = vi.spyOn(pool, 'query').mockImplementationOnce(() => Promise.reject(new Error('mot de passe secret')) as never);
    try {
      const res = await request(app).get(T).expect(500);
      expect(res.body).toEqual({ error: 'erreur interne' });
      expect(res.text).not.toContain('secret');
      expect(log).toHaveBeenCalled();
    } finally {
      query.mockRestore();
      log.mockRestore();
    }
  });

  it('le serveur répond encore après une requête invalide', async () => {
    await request(app).post(T).send({}).expect(400);
    expect((await request(app).get('/api/v1/health').expect(200)).body).toEqual({ status: 'ok' });
  });
});
