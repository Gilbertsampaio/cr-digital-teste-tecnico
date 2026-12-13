export interface Config {
  port: number;
  host: string;
  logLevel: string;
  cacheReferenciaTtlMs: number;
  db: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    poolMax: number;
    statementTimeoutMs: number;
  };
}

function inteiro(valor: string | undefined, padrao: number): number {
  if (valor === undefined || valor.trim() === '') return padrao;
  const n = Number.parseInt(valor, 10);
  if (!Number.isFinite(n) || n < 0) {
    throw new Error(`Variável de ambiente numérica inválida: "${valor}"`);
  }
  return n;
}

export function carregarConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: inteiro(env.PORT, 3400),
    host: env.HOST ?? '0.0.0.0',
    logLevel: env.LOG_LEVEL ?? 'info',
    cacheReferenciaTtlMs: inteiro(env.CACHE_REFERENCIA_TTL_MS, 5 * 60_000),
    db: {
      host: env.PGR_DB_HOST ?? 'localhost',
      port: inteiro(env.PGR_DB_PORT, 55432),
      database: env.PGR_DB_NAME ?? 'pgr_teste',
      user: env.PGR_DB_USER ?? 'pgr_dev',
      password: env.PGR_DB_PASSWORD ?? 'pgr_dev_password',
      poolMax: inteiro(env.PGR_DB_POOL_MAX, 10),
      statementTimeoutMs: inteiro(env.PGR_DB_STATEMENT_TIMEOUT_MS, 10_000),
    },
  };
}
