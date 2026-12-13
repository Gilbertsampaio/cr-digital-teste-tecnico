import type { INestApplication } from '@nestjs/common';
import { ErroHttpFilter } from './common/erro-http.filter.js';
import { MetricasInterceptor } from './common/metricas.interceptor.js';

// Configuração compartilhada entre o main.ts e os testes e2e (mesmo comportamento nos dois)
export function configurarApp(app: INestApplication) {
  app.enableCors({ origin: true, methods: ['GET', 'HEAD', 'OPTIONS'] });
  app.useGlobalFilters(new ErroHttpFilter());
  app.useGlobalInterceptors(new MetricasInterceptor());
  return app;
}
