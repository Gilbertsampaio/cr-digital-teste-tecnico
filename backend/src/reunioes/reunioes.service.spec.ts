import { describe, expect, it, vi } from 'vitest';
import type { LinhaReuniao, LinhaReuniaoLista, ReunioesRepositorio } from './reunioes.repositorio.js';
import { ReunioesService, formatarNomePlanta, mapearReuniaoLista } from './reunioes.service.js';

const REUNIAO: LinhaReuniao = {
  id: 10,
  planta_id: 2,
  nivel: 'N2',
  data_reuniao: '2026-10-22',
  dia_semana: 'quinta-feira',
  inicio: '2026-10-22 15:00:00',
  fim: '2026-10-22 15:45:00',
  status: 'CONCLUIDA',
  campo_timer_segundos: 1072,
  resumo_texto: 'Síntese',
  planta_nome: 'Unidade Beta',
  planta_codigo: 'PL-02',
};

type Repo = Pick<ReunioesRepositorio, 'listar'>;

function montar(sobrescrever: Partial<Repo> = {}) {
  const repo: Repo = { listar: vi.fn().mockResolvedValue([]), ...sobrescrever };
  return { service: new ReunioesService(repo), repo };
}

describe('formatarNomePlanta', () => {
  it('nome (código), com reservas para campos ausentes', () => {
    expect(formatarNomePlanta(2, 'Beta', 'PL-02')).toBe('Beta (PL-02)');
    expect(formatarNomePlanta(2, 'Beta', null)).toBe('Beta (N/A)');
    expect(formatarNomePlanta(9, null, null)).toBe('Unidade #9');
  });
});

describe('mapearReuniaoLista', () => {
  const linha: LinhaReuniaoLista = {
    ...REUNIAO,
    total_participantes: 4,
    total_presentes: 3,
    total_piaps: 1,
    total_planos_abertos: 2,
  };

  it('mantém o contrato do legado e acrescenta status_tempo', () => {
    expect(mapearReuniaoLista(linha)).toEqual({
      id: 10,
      planta_id: 2,
      planta_nome: 'Unidade Beta (PL-02)',
      nivel: 'N2',
      data_reuniao: '2026-10-22',
      dia_semana: 'quinta-feira',
      inicio: '2026-10-22 15:00:00',
      fim: '2026-10-22 15:45:00',
      status: 'CONCLUIDA',
      campo_timer_segundos: 1072,
      resumo_texto: 'Síntese',
      total_participantes: 4,
      total_presentes: 3,
      total_piaps: 1,
      total_planos_abertos: 2,
      status_tempo: 'ACIMA_DO_PREVISTO',
    });
  });

  it('aplica os valores padrão do legado para nulos', () => {
    const item = mapearReuniaoLista({
      ...linha,
      nivel: null,
      status: null,
      inicio: null,
      campo_timer_segundos: null,
      resumo_texto: null,
      planta_nome: null,
      planta_codigo: null,
    });
    expect(item).toMatchObject({
      nivel: 'N1',
      status: 'ABERTA',
      inicio: '',
      campo_timer_segundos: 0,
      resumo_texto: '',
      planta_nome: 'Unidade #2',
      status_tempo: 'SEM_REGISTRO',
    });
  });
});

describe('ReunioesService.listar', () => {
  it('repassa o filtro e pagina pelo id', async () => {
    const linhas = [1, 2, 3].map((id) => ({
      ...REUNIAO,
      id,
      total_participantes: 0,
      total_presentes: 0,
      total_piaps: 0,
      total_planos_abertos: 0,
    }));
    const { service, repo } = montar({ listar: vi.fn().mockResolvedValue(linhas) });
    const filtro = { plantaId: 2, nivel: 'N2' as const, cursor: 0, limite: 2 };
    const pagina = await service.listar(filtro);
    expect(repo.listar).toHaveBeenCalledWith(filtro);
    expect(pagina.total).toBe(2);
    expect(pagina.proximo_cursor).toBe(2);
  });
});
