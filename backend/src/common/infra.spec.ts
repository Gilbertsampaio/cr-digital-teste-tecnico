import { HttpException, Logger, NotFoundException } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { armazenamentoRequisicao } from '../banco/contexto-requisicao.js';
import { ErroHttpFilter } from './erro-http.filter.js';
import { NaoEncontrado, RequisicaoInvalida } from './erros.js';
import { MetricasInterceptor } from './metricas.interceptor.js';
import { SomenteGetMiddleware } from './somente-get.middleware.js';

describe('ErroHttpFilter.traduzir', () => {
  const filtro = new ErroHttpFilter();
  const req = { method: 'GET', path: '/api/x' };

  it('erros de domínio viram { erro, ...detalhes }', () => {
    expect(filtro.traduzir(new RequisicaoInvalida('nivel inválido', { valores_aceitos: ['N1'] }), req)).toEqual({
      status: 400,
      corpo: { erro: 'nivel inválido', valores_aceitos: ['N1'] },
    });
    expect(filtro.traduzir(new NaoEncontrado('Reunião não encontrada'), req)).toEqual({
      status: 404,
      corpo: { erro: 'Reunião não encontrada' },
    });
  });

  it('rota inexistente do Nest vira 404 com o caminho', () => {
    expect(filtro.traduzir(new NotFoundException(), req)).toEqual({
      status: 404,
      corpo: { erro: 'Rota não encontrada', caminho: '/api/x' },
    });
  });

  it('outras HttpException mantêm o status, com mensagem fixa em português', () => {
    expect(filtro.traduzir(new HttpException('Too Many Requests', 429), req)).toEqual({
      status: 429,
      corpo: { erro: 'Requisição não aceita' },
    });
    expect(filtro.traduzir(new HttpException("Failed to decode param '%E0%A4%A'", 400), req)).toEqual({
      status: 400,
      corpo: { erro: 'Requisição inválida' },
    });
  });

  it('erro inesperado vira 500 sem vazar detalhes internos', () => {
    expect(filtro.traduzir(new Error('senha do banco: x'), req)).toEqual({
      status: 500,
      corpo: { erro: 'Erro interno' },
    });
  });
});

describe('ErroHttpFilter.catch', () => {
  function hostFalso() {
    const res = { status: vi.fn(), json: vi.fn() };
    res.status.mockReturnValue(res);
    const req = { method: 'GET', path: '/api/x', originalUrl: '/api/x?a=1' };
    const host = { switchToHttp: () => ({ getResponse: () => res, getRequest: () => req }) };
    return { res, host: host as never };
  }

  it('responde com o status e o corpo traduzidos e registra a pilha só no 500', () => {
    const filtro = new ErroHttpFilter();
    const erro = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { res, host } = hostFalso();
    filtro.catch(new Error('falha interna'), host);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ erro: 'Erro interno' });
    expect(erro).toHaveBeenCalledTimes(1);

    const outro = hostFalso();
    filtro.catch(new RequisicaoInvalida('nivel inválido'), outro.host);
    expect(outro.res.status).toHaveBeenCalledWith(400);
    expect(erro).toHaveBeenCalledTimes(1);
    erro.mockRestore();
  });

  it('manda a mensagem original do framework para o log em warn', () => {
    const aviso = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const { res, host } = hostFalso();
    new ErroHttpFilter().catch(new HttpException('Failed to decode param', 400), host);
    expect(res.json).toHaveBeenCalledWith({ erro: 'Requisição inválida' });
    expect(aviso).toHaveBeenCalledWith('GET /api/x?a=1: Failed to decode param');
    aviso.mockRestore();
  });
});

describe('MetricasInterceptor', () => {
  const interceptor = new MetricasInterceptor();
  const executar = (corpo: unknown) => lastValueFrom(interceptor.intercept({} as never, { handle: () => of(corpo) }));

  it('acrescenta tempo_ms e consultas_sql dentro do contexto da requisição', async () => {
    const resultado = await armazenamentoRequisicao.run({ inicio: performance.now(), consultas: 3 }, () =>
      executar({ total: 1 }),
    );
    expect(resultado).toMatchObject({ consultas_sql: 3, total: 1 });
    expect((resultado as { tempo_ms: number }).tempo_ms).toBeGreaterThanOrEqual(0);
  });

  it('fora de uma requisição, devolve o corpo intacto', async () => {
    expect(await executar({ total: 1 })).toEqual({ total: 1 });
  });

  it('não mexe em listas', async () => {
    const lista = [1, 2];
    expect(await armazenamentoRequisicao.run({ inicio: 0, consultas: 0 }, () => executar(lista))).toBe(lista);
  });
});

describe('SomenteGetMiddleware', () => {
  const middleware = new SomenteGetMiddleware();

  function respostaFalsa() {
    const res = { status: vi.fn(), json: vi.fn(), setHeader: vi.fn() };
    res.status.mockReturnValue(res);
    return res;
  }

  it.each(['GET', 'HEAD', 'OPTIONS'])('deixa %s passar', (metodo) => {
    const next = vi.fn();
    middleware.use({ method: metodo } as never, respostaFalsa() as never, next);
    expect(next).toHaveBeenCalled();
  });

  it('responde 405 para métodos de escrita', () => {
    const next = vi.fn();
    const res = respostaFalsa();
    middleware.use({ method: 'DELETE' } as never, res as never, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.json).toHaveBeenCalledWith({ erro: 'Método não permitido', metodo_recebido: 'DELETE' });
    expect(res.setHeader).toHaveBeenCalledWith('Allow', 'GET, HEAD, OPTIONS');
  });
});
