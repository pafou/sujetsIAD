import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { pool } from './db.js';
import { z, ZodError } from 'zod';
import { colorSchema, exportSchema, importData } from './importer.js';

const app = express();

// Express 4 n'attrape pas les rejets des handlers async : sans ce relais, une requête invalide arrête le serveur.
const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { fn(req, res).catch(next); };

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
// L'import envoie un export complet : limite plus large que les 100 ko par défaut.
app.use('/api/v1/import', express.json({ limit: '10mb' }));
app.use(express.json());

app.get('/api/v1/health', (_req, res) => res.json({ status: 'ok' }));

// Themes
app.get('/api/v1/themes', wrap(async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM themes ORDER BY name');
  res.json(rows);
}));
app.get('/api/v1/themes/:id', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM themes WHERE id=$1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
}));
const themeSchema = z.object({ name: z.string().trim().min(1).max(120), description: z.string().max(300).optional(), color: colorSchema.optional() });
app.post('/api/v1/themes', wrap(async (req, res) => {
  const p = themeSchema.parse(req.body);
  const { rows } = await pool.query(
    'INSERT INTO themes (name, description, color) VALUES ($1,$2,$3) RETURNING *',
    [p.name, p.description ?? null, p.color ?? '#324B6B']);
  res.status(201).json(rows[0]);
}));
app.put('/api/v1/themes/:id', wrap(async (req, res) => {
  const p = themeSchema.partial().parse(req.body);
  const { rows } = await pool.query(
    'UPDATE themes SET name=COALESCE($1,name), description=COALESCE($2,description), color=COALESCE($3,color), updated_at=now() WHERE id=$4 RETURNING *',
    [p.name ?? null, p.description ?? null, p.color ?? null, req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
}));
app.delete('/api/v1/themes/:id', wrap(async (req, res) => {
  await pool.query('DELETE FROM themes WHERE id=$1', [req.params.id]);
  res.status(204).end();
}));

// Sujets
app.get('/api/v1/sujets', wrap(async (req, res) => {
  const themeId = req.query.themeId as string | undefined;
  const q = req.query.q as string | undefined;
  const params: any[] = [];
  let sql = 'SELECT * FROM sujets WHERE 1=1';
  if (themeId) { params.push(themeId); sql += ` AND theme_id=$${params.length}`; }
  if (q) { params.push(`%${q.replace(/[\\%_]/g, '\\$&')}%`); sql += ` AND (title ILIKE $${params.length} OR description ILIKE $${params.length})`; }
  sql += ' ORDER BY title';
  const { rows } = await pool.query(sql, params);
  res.json(rows);
}));
app.get('/api/v1/sujets/:id', wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM sujets WHERE id=$1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
}));
const sujetSchema = z.object({ themeId: z.string().uuid(), title: z.string().trim().min(1).max(200), description: z.string().optional() });
app.post('/api/v1/sujets', wrap(async (req, res) => {
  const p = sujetSchema.parse(req.body);
  const { rows } = await pool.query(
    'INSERT INTO sujets (theme_id, title, description) VALUES ($1,$2,$3) RETURNING *',
    [p.themeId, p.title, p.description ?? null]);
  res.status(201).json(rows[0]);
}));
app.put('/api/v1/sujets/:id', wrap(async (req, res) => {
  const p = z.object({ themeId: z.string().uuid().optional(), title: z.string().trim().min(1).max(200).optional(), description: z.string().optional() }).parse(req.body);
  const { rows } = await pool.query(
    'UPDATE sujets SET theme_id=COALESCE($1,theme_id), title=COALESCE($2,title), description=COALESCE($3,description), updated_at=now() WHERE id=$4 RETURNING *',
    [p.themeId ?? null, p.title ?? null, p.description ?? null, req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
}));
app.delete('/api/v1/sujets/:id', wrap(async (req, res) => {
  await pool.query('DELETE FROM sujets WHERE id=$1', [req.params.id]);
  res.status(204).end();
}));

// Import d'un export JSON : « fusionner » (ajoute / met à jour) ou « remplacer » (efface l'existant)
const importSchema = z.object({ mode: z.enum(['fusionner', 'remplacer']), data: exportSchema });
app.post('/api/v1/import', wrap(async (req, res) => {
  const p = importSchema.parse(req.body);
  res.json(await importData(p.data, p.mode));
}));

// Erreurs : 400 si la requête est en cause, 500 sinon
app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err);
  if (err instanceof ZodError) {
    const i = err.issues[0];
    return res.status(400).json({ error: `requête invalide : ${[i?.path.join('.'), i?.message].filter(Boolean).join(' : ')}` });
  }
  // PostgreSQL : classe 22 = valeur mal formée (UUID…), 23503 = thème inexistant
  if (/^22...$/.test(err?.code)) return res.status(400).json({ error: 'valeur invalide' });
  if (err?.code === '23503') return res.status(400).json({ error: 'thème inexistant' });
  // express.json : JSON mal formé (400), corps trop volumineux (413)
  if (err?.status >= 400 && err?.status < 500) return res.status(err.status).json({ error: 'corps de requête invalide' });
  console.error(err);
  res.status(500).json({ error: 'erreur interne' });
});

export default app;
