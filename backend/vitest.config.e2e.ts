import { defineConfig } from 'vitest/config';

// Testes de integração (e2e): sobem a aplicação Nest de verdade contra o PostgreSQL carregado.
export default defineConfig({
  test: {
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
    // Lê o backend/.env, como a API (caminho B do README: PostgreSQL local na 5432)
    setupFiles: ['dotenv/config'],
    // As contagens de consultas esperadas são as de cache quente: o TTL fica fixo, valha o que valer no .env
    env: { CACHE_REFERENCIA_TTL_MS: '300000' },
  },
});
