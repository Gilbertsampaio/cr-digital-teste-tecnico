import pg from 'pg';
import type { Config } from '../config.js';

// DATE (1082) e TIMESTAMP sem fuso (1114) são devolvidos como texto, exatamente como
// gravados. Evita conversões de fuso do driver e mantém o formato do contrato legado
// ("yyyy-MM-dd" e "yyyy-MM-dd HH:mm:ss").
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1114, (v) => v);
// BIGINT (20) -> number. Os ids da base cabem com folga em Number.MAX_SAFE_INTEGER.
pg.types.setTypeParser(20, (v) => Number(v));

export function criarPool(config: Config['db']): pg.Pool {
  return new pg.Pool({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    max: config.poolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    statement_timeout: config.statementTimeoutMs,
    application_name: 'cr-digital-api',
  });
}
