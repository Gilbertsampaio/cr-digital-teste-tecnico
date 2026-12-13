import { HttpException, NotFoundException } from '@nestjs/common';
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

  it('outras HttpException mantêm o status', () => {
    expect(filtro.traduzir(new HttpException('Muitas requisições', 429), req).status).toBe(429);
  });

  it('erro inesperado vira 500 sem vazar detalhes internos', () => {
    expect(filtro.traduzir(new Error('senha do banco: x'), req)).toEqual({
      status: 500,
      corpo: { erro: 'Erro interno' },
    });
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

  it('deixa GET passar', () => {
    const next = vi.fn();
    middleware.use({ method: 'GET' } as never, respostaFalsa() as never, next);
    expect(next).toHaveBeenCalled();
  });

  it('responde 405 para métodos de escrita', () => {
    const next = vi.fn();
    const res = respostaFalsa();
    middleware.use({ method: 'DELETE' } as never, res as never, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.json).toHaveBeenCalledWith({ erro: 'Método não permitido', metodo_recebido: 'DELETE' });
  });
});
