import type { INestApplication } from '@nestjs/common';

// Configuração compartilhada entre o main.ts e os testes e2e (mesmo comportamento nos dois)
export function configurarApp(app: INestApplication) {
  app.enableCors({ origin: true, methods: ['GET', 'HEAD', 'OPTIONS'] });
  return app;
}
