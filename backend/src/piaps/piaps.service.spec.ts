import { describe, expect, it, vi } from 'vitest';
import type { LinhaPiap, PiapsRepositorio } from './piaps.repositorio.js';
import { COMENTARIOS_POR_PIAP, PiapsService, mapearPiap } from './piaps.service.js';

function piap(id: number, extra: Partial<LinhaPiap> = {}): LinhaPiap {
  return {
    id,
    planta_id: 1,
    reuniao_id: 2,
    criado_por: 3,
    autor_existe: true,
    autor_nome: 'Ana',
    autor_cargo: 'Operadora',
    problema: 'Vazamento',
    impacto: 'perda de ritmo',
    acao_imediata: 'Isolar',
    top3: false,
    go_and_see: false,
    suporte_solicitado: false,
    status: 'ABERTO',
    criado_em: '2026-10-22 08:15:00',
    ...extra,
  };
}

const esc = (id: number, piapId: number, origem: string, destino: string) => ({
  id,
  piap_id: piapId,
  nivel_origem: origem,
  nivel_destino: destino,
  campo_escalonado_id: null,
  motivo: null,
  criado_em: null,
});

describe('mapearPiap', () => {
  it('sem escalonamentos: nível atual N1 e prioridade calculada', () => {
    const item = mapearPiap(piap(1), [], []);
    expect(item).toMatchObject({ nivel_atual: 'N1', prioridade: 'P3_ROTINA', criado_por: { id: 3, nome: 'Ana' } });
  });

  it('nível atual é o maior destino alcançado', () => {
    const item = mapearPiap(
      piap(1, { top3: true, suporte_solicitado: true }),
      [esc(1, 1, 'N1', 'N2'), esc(2, 1, 'N2', 'N4')],
      [],
    );
    expect(item.nivel_atual).toBe('N4');
    expect(item.prioridade).toBe('P0_IMEDIATA'); // 35 + 25 + 20 + 25 + 10
  });

  it('autor inexistente vira null e nulos ganham os padrões', () => {
    const item = mapearPiap(
      piap(1, { autor_existe: false, problema: null, top3: null, status: null }),
      [{ ...esc(1, 1, 'N1', 'N2'), nivel_origem: null, nivel_destino: null }],
      [{ id: 9, entidade_id: 1, pessoa_id: null, autor: null, texto: 'oi', criado_em: null }],
    );
    expect(item).toMatchObject({ criado_por: null, problema: '', top3: false, status: '', nivel_atual: 'N2' });
    expect(item.escalonamentos[0]).toMatchObject({
      nivel_origem: 'N1',
      nivel_destino: 'N2',
      motivo: '',
      criado_em: '',
    });
    expect(item.comentarios[0]).toEqual({ id: 9, autor: 'N/A', texto: 'oi', criado_em: '' });
  });
});

describe('PiapsService.listar', () => {
  it('carrega escalonamentos e comentários em lote para a página toda', async () => {
    const repo: Pick<PiapsRepositorio, keyof PiapsRepositorio> = {
      listar: vi.fn().mockResolvedValue([piap(1), piap(2), piap(3)]),
      escalonamentos: vi.fn().mockResolvedValue([esc(10, 2, 'N1', 'N2')]),
      comentariosRecentes: vi
        .fn()
        .mockResolvedValue([
          { id: 5, entidade_id: 1, pessoa_id: 1, autor: 'Bia', texto: 'a', criado_em: '2026-01-02 00:00:00' },
        ]),
    };
    const pagina = await new PiapsService(repo).listar({ status: 'ABERTO', cursor: 0, limite: 2 });

    expect(repo.escalonamentos).toHaveBeenCalledWith([1, 2]);
    expect(repo.comentariosRecentes).toHaveBeenCalledWith([1, 2], COMENTARIOS_POR_PIAP);
    expect(pagina.proximo_cursor).toBe(2);
    expect(pagina.itens[0]?.comentarios).toHaveLength(1);
    expect(pagina.itens[0]?.escalonamentos).toEqual([]);
    expect(pagina.itens[1]?.escalonamentos).toHaveLength(1);
  });
});
