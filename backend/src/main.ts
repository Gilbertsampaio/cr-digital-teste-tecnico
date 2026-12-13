import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { carregarConfig } from './config.js';
import { configurarApp } from './configurar-app.js';

async function bootstrap() {
  const config = carregarConfig();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.disable('x-powered-by');
  app.enableShutdownHooks();
  configurarApp(app);
  await app.listen(config.port, config.host);
  console.log(`CR Digital API ouvindo em http://localhost:${config.port}`);
}
void bootstrap();
