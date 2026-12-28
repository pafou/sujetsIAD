import { createHash } from 'node:crypto';
import { z } from 'zod';
import { pool } from './db.js';

export const colorSchema = z.string().regex(/^#[0-9a-f]{6}$/i, 'couleur attendue au format #RRGGBB');

export const exportSchema = z.object({
  format: z.literal('sujetsIAD'),
  version: z.literal(1),
  themes: z.array(z.object({
    id: z.string().min(1),
    name: z.string().trim().min(1).max(120),
    description: z.string().max(300).nullish(),
    color: colorSchema.optional(),
  })),
  sujets: z.array(z.object({
    id: z.string().min(1),
    themeId: z.string().min(1),
    title: z.string().trim().min(1).max(200),
    description: z.string().nullish(),
    jalons: z.array(z.unknown()).default([]),
  })),
}).refine(d => {
  const ids = new Set(d.themes.map(t => t.id));
  return d.sujets.every(s => ids.has(s.themeId));
}, 'sujet rattaché à un thème absent du fichier');

export type ExportData = z.infer<typeof exportSchema>;

// 'completer' : n'ajoute que les lignes absentes, sans toucher aux autres.
export type ImportMode = 'completer' | 'fusionner' | 'remplacer';

// Un export de l'application contient déjà des UUID. Les autres ids (« th-roman »)
// donnent un UUID stable (forme v5), pour qu'un second import retrouve les mêmes lignes.
function toUuid(id: string): string {
  if (z.string().uuid().safeParse(id).success) return id;
  const b = createHash('sha1').update(`sujetsIAD:${id}`).digest().subarray(0, 16);
  b[6] = (b[6] & 0x0f) | 0x50;
  b[8] = (b[8] & 0x3f) | 0x80;
  return b.toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

/** Écrit les données dans une seule transaction ; renvoie le nombre de lignes écrites. */
export async function importData(data: ExportData, mode: ImportMode) {
  const onConflict = (cols: string[]) => mode === 'completer'
    ? 'ON CONFLICT (id) DO NOTHING'
    : `ON CONFLICT (id) DO UPDATE SET ${cols.map(c => `${c}=EXCLUDED.${c}`).join(', ')}, updated_at=now()`;
  const client = await pool.connect();
  let themes = 0;
  let sujets = 0;
  try {
    await client.query('BEGIN');
    if (mode === 'remplacer') await client.query('DELETE FROM themes'); // sujets supprimés en cascade
    for (const t of data.themes) {
      const r = await client.query(
        `INSERT INTO themes (id, name, description, color) VALUES ($1,$2,$3,$4) ${onConflict(['name', 'description', 'color'])}`,
        [toUuid(t.id), t.name, t.description ?? null, t.color ?? '#324B6B']);
      themes += r.rowCount ?? 0;
    }
    for (const s of data.sujets) {
      const r = await client.query(
        `INSERT INTO sujets (id, theme_id, title, description) VALUES ($1,$2,$3,$4) ${onConflict(['theme_id', 'title', 'description'])}`,
        [toUuid(s.id), toUuid(s.themeId), s.title, s.description ?? null]);
      sujets += r.rowCount ?? 0;
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  return { themes, sujets };
}
