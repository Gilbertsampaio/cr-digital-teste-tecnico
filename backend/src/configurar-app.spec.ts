import { Controller, Get, Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SomenteGetMiddleware } from './common/somente-get.middleware.js';
import { configurarApp, OPCOES_APP } from './configurar-app.js';

@Controller('ping')
class PingController {
  @Get()
  ping() {
    return { ok: true };
  }
}

@Module({ controllers: [PingController] })
class ModuloTeste implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SomenteGetMiddleware).forRoutes('*');
  }
}

// Monta a aplicação com as mesmas opções do main.ts: o corpo da requisição nunca é lido,
// então métodos de escrita recebem 405 e um GET com corpo inválido continua respondendo
describe('configurarApp + OPCOES_APP', () => {
  let app: Awaited<ReturnType<typeof criar>>;
  async function criar() {
    const modulo = await Test.createTestingModule({ imports: [ModuloTeste] }).compile();
    const nova = configurarApp(modulo.createNestApplication({ ...OPCOES_APP, logger: false }));
    await nova.init();
    return nova;
  }

  beforeAll(async () => {
    app = await criar();
  });
  afterAll(() => app.close());

  it.each(['post', 'put', 'patch', 'delete'] as const)('%s com JSON inválido responde 405', async (metodo) => {
    const resposta = await request(app.getHttpServer())
      [metodo]('/ping')
      .set('content-type', 'application/json')
      .send('{x');
    expect(resposta.status).toBe(405);
    expect(resposta.headers.allow).toBe('GET, HEAD, OPTIONS');
  });

  it('GET com corpo inválido ignora o corpo', async () => {
    const resposta = await request(app.getHttpServer()).get('/ping').set('content-type', 'application/json').send('{x');
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ ok: true });
  });
});
