import 'dotenv/config';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Client } = pg;
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required. Use a disposable local/test PostgreSQL database.');

const parsed = new URL(databaseUrl);
const localHosts = new Set(['localhost', '127.0.0.1', '::1']);
const safeDatabaseName = /(test|dev|local)/i.test(parsed.pathname);
if (!localHosts.has(parsed.hostname) || !safeDatabaseName) {
  throw new Error('Refusing migration: DATABASE_URL must point to localhost and its database name must include test, dev, or local. Production migrations require a separate approved process.');
}

const here = path.dirname(fileURLToPath(import.meta.url));
const sql = await fs.readFile(path.resolve(here, '../migrations/001_secure_auth_v2.sql'), 'utf8');
const client = new Client({ connectionString: databaseUrl });
try {
  await client.connect();
  await client.query(sql);
  console.log(`Auth V2 migration applied to local database ${parsed.pathname.slice(1)}.`);
} finally {
  await client.end().catch(() => {});
}
