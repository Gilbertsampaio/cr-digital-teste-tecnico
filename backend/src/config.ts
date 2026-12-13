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

// Lê um inteiro do ambiente. Valor ausente ou vazio usa o padrão; qualquer coisa que não seja
// um inteiro dentro dos limites derruba a inicialização com o nome da variável (falha cedo, não na conexão).
function inteiro(
  env: NodeJS.ProcessEnv,
  nome: string,
  padrao: number,
  { minimo = 0, maximo = Number.MAX_SAFE_INTEGER }: { minimo?: number; maximo?: number } = {},
): number {
  const valor = env[nome];
  if (valor === undefined || valor.trim() === '') return padrao;
  const texto = valor.trim();
  const n = Number(texto);
  if (!/^\d+$/.test(texto) || !Number.isSafeInteger(n) || n < minimo || n > maximo) {
    throw new Error(`Variável de ambiente ${nome} inválida: "${valor}" (esperado inteiro entre ${minimo} e ${maximo})`);
  }
  return n;
}

const PORTA = { minimo: 1, maximo: 65_535 };

export function carregarConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: inteiro(env, 'PORT', 3400, PORTA),
    host: env.HOST ?? '0.0.0.0',
    logLevel: env.LOG_LEVEL ?? 'info',
    cacheReferenciaTtlMs: inteiro(env, 'CACHE_REFERENCIA_TTL_MS', 5 * 60_000),
    db: {
      host: env.PGR_DB_HOST ?? 'localhost',
      port: inteiro(env, 'PGR_DB_PORT', 55432, PORTA),
      database: env.PGR_DB_NAME ?? 'pgr_teste',
      user: env.PGR_DB_USER ?? 'pgr_dev',
      password: env.PGR_DB_PASSWORD ?? 'pgr_dev_password',
      poolMax: inteiro(env, 'PGR_DB_POOL_MAX', 10, { minimo: 1, maximo: 100 }),
      statementTimeoutMs: inteiro(env, 'PGR_DB_STATEMENT_TIMEOUT_MS', 10_000),
    },
  };
}
