import { describe, it, beforeAll, afterAll, expect } from 'vitest';
import { execSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import app from './index.js';

const DB = 'sujetsiad';

const schemaSQL = `
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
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

beforeAll(() => {
  try { execSync(`createdb ${DB}`); } catch {}
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sujetsiad-'));
  const schemaPath = path.join(tmpDir, 'schema.sql');
  fs.writeFileSync(schemaPath, schemaSQL);
  execSync(`psql -d ${DB} -v ON_ERROR_STOP=1 -f ${schemaPath}`);
  execSync(`psql -d ${DB} -v ON_ERROR_STOP=1 -c 'TRUNCATE sujets, themes CASCADE'`);
});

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
