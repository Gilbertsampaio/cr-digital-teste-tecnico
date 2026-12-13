import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErroApi, mensagemDeErro, montarUrl, requisitar } from './cliente-http';

afterEach(() => vi.unstubAllGlobals());

describe('cliente-http', () => {
  it('monta a URL ignorando parâmetros vazios', () => {
    expect(
      montarUrl('/api/reunioes', {
        nivel: 'N1',
        plantaId: '',
        cursor: 0,
        turno: undefined,
      }),
    ).toBe('/api/reunioes?nivel=N1&cursor=0');
  });

  it('transforma { erro } da API em ErroApi com status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ erro: 'Reunião não encontrada' }), {
          status: 404,
        }),
      ),
    );
    const falha = await requisitar('/api/reunioes/9/resumo').catch((e: unknown) => e);
    expect(falha).toBeInstanceOf(ErroApi);
    expect((falha as ErroApi).status).toBe(404);
    expect(mensagemDeErro(falha, 'padrão')).toBe('Reunião não encontrada');
  });

  it('API fora do ar vira mensagem amigável', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const falha = await requisitar('/api/piaps').catch((e: unknown) => e);
    expect(mensagemDeErro(falha, 'padrão')).toMatch(/Não foi possível conectar/);
  });
});
