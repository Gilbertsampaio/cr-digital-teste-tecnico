import { describe, expect, it, vi } from 'vitest';
import type { LinhaTrilha } from './escalonamentos.repositorio.js';
import { EscalonamentosService, mapearTrilha } from './escalonamentos.service.js';

const linha = (extra: Partial<LinhaTrilha> = {}): LinhaTrilha => ({
  id: 17,
  piap_id: 11,
  nivel_origem: 'N4',
  nivel_destino: 'N5',
  campo_escalonado_id: 16,
  motivo: 'Subida',
  criado_em: '2026-11-18 13:00:00',
  anterior_id: 16,
  anterior_nivel_origem: 'N3',
  anterior_nivel_destino: 'N4',
  piap_existe: true,
  piap_problema: 'Desvio',
  piap_status: 'ABERTO',
  piap_planta_id: 6,
  profundidade: 3,
  ...extra,
});

describe('mapearTrilha', () => {
  it('expõe o elo anterior, a profundidade e o tipo de movimento', () => {
    expect(mapearTrilha(linha())).toEqual({
      id: 17,
      piap_id: 11,
      nivel_origem: 'N4',
      nivel_destino: 'N5',
      tipo_movimento: 'ESCALONAMENTO_DIRETO',
      campo_escalonado_id: 16,
      escalonamento_anterior: { id: 16, nivel_origem: 'N3', nivel_destino: 'N4' },
      profundidade_cadeia: 3,
      motivo: 'Subida',
      criado_em: '2026-11-18 13:00:00',
      piap_resumo: { problema: 'Desvio', status: 'ABERTO', planta_id: 6 },
    });
  });

  it('primeiro elo da cadeia e PIAP removido', () => {
    const item = mapearTrilha(
      linha({
        campo_escalonado_id: null,
        anterior_id: null,
        piap_existe: false,
        profundidade: null,
        nivel_destino: 'N2',
        nivel_origem: 'N4',
      }),
    );
    expect(item).toMatchObject({
      escalonamento_anterior: null,
      piap_resumo: null,
      profundidade_cadeia: 1,
      tipo_movimento: 'DEVOLUCAO_NIVEL_INFERIOR',
    });
  });
});

describe('EscalonamentosService.listar', () => {
  it('pagina a trilha', async () => {
    const repo = { listar: vi.fn().mockResolvedValue([linha(), { ...linha(), id: 18 }]) };
    const filtro = { nivelOrigem: 'N4' as const, cursor: 16, limite: 1 };
    const pagina = await new EscalonamentosService(repo).listar(filtro);
    expect(repo.listar).toHaveBeenCalledWith(filtro);
    expect(pagina).toMatchObject({ total: 1, proximo_cursor: 17 });
  });
});
