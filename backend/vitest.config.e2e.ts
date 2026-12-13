import { defineConfig } from 'vitest/config';

// Testes de integração (e2e): sobem a aplicação Nest de verdade contra o PostgreSQL carregado.
export default defineConfig({
  test: {
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
