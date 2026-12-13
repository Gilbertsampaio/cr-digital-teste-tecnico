// Aplica sql/indices.sql no banco configurado pelas variáveis PGR_DB_* (idempotente)
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { carregarConfig } from '../src/config.js';

const arquivo = fileURLToPath(new URL('../../sql/indices.sql', import.meta.url));
const { db } = carregarConfig();
const cliente = new pg.Client({ ...db, statement_timeout: 0 });
await cliente.connect();
const inicio = performance.now();
await cliente.query(await readFile(arquivo, 'utf8'));
await cliente.end();
console.log(`Índices aplicados em ${Math.round(performance.now() - inicio)} ms (${arquivo})`);
