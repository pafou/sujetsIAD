import express from 'express';
import cors from 'cors';
import { pool } from './db.js';
import { z } from 'zod';

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/v1/health', (_req, res) => res.json({ status: 'ok' }));

// Themes
app.get('/api/v1/themes', async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM themes ORDER BY name');
  res.json(rows);
});
const themeSchema = z.object({ name: z.string().min(1).max(120), description: z.string().max(300).optional(), color: z.string().max(9).optional() });
app.post('/api/v1/themes', async (req, res) => {
  const p = themeSchema.parse(req.body);
  const { rows } = await pool.query(
    'INSERT INTO themes (name, description, color) VALUES ($1,$2,$3) RETURNING *',
    [p.name, p.description ?? null, p.color ?? '#324B6B']);
  res.status(201).json(rows[0]);
});
app.put('/api/v1/themes/:id', async (req, res) => {
  const p = themeSchema.partial().parse(req.body);
  const { rows } = await pool.query(
    'UPDATE themes SET name=COALESCE($1,name), description=COALESCE($2,description), color=COALESCE($3,color), updated_at=now() WHERE id=$4 RETURNING *',
    [p.name ?? null, p.description ?? null, p.color ?? null, req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});
app.delete('/api/v1/themes/:id', async (req, res) => {
  await pool.query('DELETE FROM themes WHERE id=$1', [req.params.id]);
  res.status(204).end();
});

// Sujets
app.get('/api/v1/sujets', async (req, res) => {
  const themeId = req.query.themeId as string | undefined;
  const q = req.query.q as string | undefined;
  const params: any[] = [];
  let sql = 'SELECT * FROM sujets WHERE 1=1';
  if (themeId) { params.push(themeId); sql += ` AND theme_id=$${params.length}`; }
  if (q) { params.push(`%${q}%`); sql += ` AND (title ILIKE $${params.length} OR description ILIKE $${params.length})`; }
  sql += ' ORDER BY title';
  const { rows } = await pool.query(sql, params);
  res.json(rows);
});
const sujetSchema = z.object({ themeId: z.string().uuid(), title: z.string().min(1).max(200), description: z.string().optional() });
app.post('/api/v1/sujets', async (req, res) => {
  const p = sujetSchema.parse(req.body);
  const { rows } = await pool.query(
    'INSERT INTO sujets (theme_id, title, description) VALUES ($1,$2,$3) RETURNING *',
    [p.themeId, p.title, p.description ?? null]);
  res.status(201).json(rows[0]);
});
app.put('/api/v1/sujets/:id', async (req, res) => {
  const p = z.object({ themeId: z.string().uuid().optional(), title: z.string().min(1).max(200).optional(), description: z.string().optional() }).parse(req.body);
  const { rows } = await pool.query(
    'UPDATE sujets SET theme_id=COALESCE($1,theme_id), title=COALESCE($2,title), description=COALESCE($3,description), updated_at=now() WHERE id=$4 RETURNING *',
    [p.themeId ?? null, p.title ?? null, p.description ?? null, req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});
app.delete('/api/v1/sujets/:id', async (req, res) => {
  await pool.query('DELETE FROM sujets WHERE id=$1', [req.params.id]);
  res.status(204).end();
});

export default app;
