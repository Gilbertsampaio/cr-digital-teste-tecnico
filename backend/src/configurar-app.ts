import type { INestApplication, NestApplicationOptions } from '@nestjs/common';
import { ErroHttpFilter } from './common/erro-http.filter.js';
import { MetricasInterceptor } from './common/metricas.interceptor.js';

// Sem body parser: a API é só leitura, e o parser do Express lia (e rejeitava) o corpo antes do 405
export const OPCOES_APP: NestApplicationOptions = { bodyParser: false };

// Configuração compartilhada entre o main.ts e os testes e2e (mesmo comportamento nos dois)
export function configurarApp(app: INestApplication) {
  app.enableCors({ origin: true, methods: ['GET', 'HEAD', 'OPTIONS'] });
  app.useGlobalFilters(new ErroHttpFilter());
  app.useGlobalInterceptors(new MetricasInterceptor());
  return app;
}
