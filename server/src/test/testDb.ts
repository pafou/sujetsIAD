import { readFileSync } from 'node:fs';
import pg from 'pg';
import { pool } from '../db.js';

/** Crée au besoin la base de test désignée par DATABASE_URL, y applique le schéma et la vide. */
export async function prepareTestDb() {
  // Les tests vident les tables : on refuse toute base qui n'est pas dédiée aux tests.
  const url = new URL(process.env.DATABASE_URL ?? 'postgresql://localhost/');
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
  await pool.query(readFileSync(new URL('../../migrations/001_schema.sql', import.meta.url), 'utf8'));
  await clearTables();
}

export const clearTables = () => pool.query('TRUNCATE sujets, themes CASCADE');
