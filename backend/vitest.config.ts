import { defineConfig } from 'vitest/config';

// Testes unitários: ficam ao lado do código (*.spec.ts) e não precisam de banco.
export default defineConfig({
  test: {
    root: './',
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/main.ts', 'src/**/*.module.ts'],
      reporter: ['text', 'html'],
    },
  },
});
