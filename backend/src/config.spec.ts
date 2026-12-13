import { describe, expect, it } from 'vitest';
import { carregarConfig } from './config.js';

describe('carregarConfig', () => {
  it('usa os padrões que apontam para o banco do docker-compose', () => {
    const c = carregarConfig({});
    expect(c.port).toBe(3400);
    expect(c.host).toBe('0.0.0.0');
    expect(c.db).toEqual({
      host: 'localhost',
      port: 55432,
      database: 'pgr_teste',
      user: 'pgr_dev',
      password: 'pgr_dev_password',
      poolMax: 10,
      statementTimeoutMs: 10_000,
    });
    expect(c.cacheReferenciaTtlMs).toBe(300_000);
  });

  it('lê os valores do ambiente e trata vazio como ausente', () => {
    const c = carregarConfig({ PORT: ' 8080 ', PGR_DB_PORT: '5432', PGR_DB_POOL_MAX: '', PGR_DB_NAME: 'outro' });
    expect(c.port).toBe(8080);
    expect(c.db.port).toBe(5432);
    expect(c.db.poolMax).toBe(10);
    expect(c.db.database).toBe('outro');
  });

  it.each([
    ['PORT', '3400abc'],
    ['PORT', '0'],
    ['PGR_DB_PORT', '70000'],
    ['PGR_DB_POOL_MAX', '0'],
    ['PGR_DB_STATEMENT_TIMEOUT_MS', '-1'],
    ['CACHE_REFERENCIA_TTL_MS', '1.5'],
  ])('recusa %s=%s citando a variável', (nome, valor) => {
    expect(() => carregarConfig({ [nome]: valor })).toThrow(nome);
  });
});
