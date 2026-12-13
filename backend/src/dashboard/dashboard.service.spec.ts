import { describe, expect, it, vi } from 'vitest';
import { NaoEncontrado } from '../common/erros.js';
import type { Indicador, Planta } from '../referencias/referencias.service.js';
import type { DashboardRepositorio, LinhaSnapshot } from './dashboard.repositorio.js';
import {
  DashboardService,
  MEDICOES_POR_SNAPSHOT,
  resumirSnapshots,
  type SnapshotDashboard,
} from './dashboard.service.js';

const PLANTA: Planta = { id: 1, nome: 'Unidade Alfa', codigo: 'PL-01', ativa: true };
const INDICADORES = new Map<number, Indicador>([
  [1, { id: 1, nome: 'Delay', unidade: '%', meta: 8, limite_verde: 4, limite_amarelo: 8, ativo: true }],
  [4, { id: 4, nome: 'OEE', unidade: '%', meta: 85, limite_verde: 85, limite_amarelo: 75, ativo: true }],
]);

function snapshot(id: number, periodo: string, oee: number, kpi_json: unknown = {}): LinhaSnapshot {
  return { id, planta_id: 1, periodo, delay: 5, speed_loss: 4, waste: 2, oee, kpi_json, recalculado: null };
}

type Repo = Pick<DashboardRepositorio, keyof DashboardRepositorio>;

function montar(repoParcial: Partial<Repo> = {}, planta: Planta | null = PLANTA) {
  const repo: Repo = {
    snapshots: vi
      .fn()
      .mockResolvedValue([
        snapshot(20, '2026-12-02', 80, { tendencia: 'MELHORA' }),
        snapshot(19, '2026-12-01', 90),
        snapshot(18, '2026-11-30', 70),
      ]),
    medicoes: vi.fn().mockResolvedValue([
      {
        id: 1,
        indicador_id: 4,
        reuniao_id: 3,
        periodo: '2026-12-02',
        real: 80,
        acumulado: 81,
        override_valor: null,
        origem: 'TELEMETRIA',
      },
      {
        id: 2,
        indicador_id: 1,
        reuniao_id: 3,
        periodo: '2026-12-02',
        real: 9,
        acumulado: 9,
        override_valor: '3,5',
        origem: 'OVERRIDE_MANUAL',
      },
      {
        id: 3,
        indicador_id: 1,
        reuniao_id: 4,
        periodo: '2026-12-01',
        real: 5,
        acumulado: 5,
        override_valor: null,
        origem: null,
      },
    ]),
    metas: vi.fn().mockResolvedValue([{ indicador_id: 4, periodo: '2026-12-02', valor: '83', tipo_periodo: 'MES' }]),
    ...repoParcial,
  };
  const refs = {
    planta: vi.fn().mockResolvedValue(planta ?? undefined),
    mapaIndicadores: vi.fn().mockResolvedValue(INDICADORES),
  };
  return { service: new DashboardService(repo, refs), repo };
}

describe('DashboardService.painel', () => {
  it('404 quando a planta não existe, sem consultar snapshots', async () => {
    const { service, repo } = montar({}, null);
    await expect(service.painel(99, 10)).rejects.toBeInstanceOf(NaoEncontrado);
    expect(repo.snapshots).not.toHaveBeenCalled();
  });

  it('busca medições e metas uma única vez para todos os períodos', async () => {
    const { service, repo } = montar();
    await service.painel(1, 3);
    expect(repo.snapshots).toHaveBeenCalledWith(1, 3);
    expect(repo.medicoes).toHaveBeenCalledTimes(1);
    expect(repo.medicoes).toHaveBeenCalledWith(1, ['2026-12-02', '2026-12-01', '2026-11-30'], MEDICOES_POR_SNAPSHOT);
    expect(repo.metas).toHaveBeenCalledTimes(1);
  });

  it('distribui KPIs por período com meta, override e semáforo', async () => {
    const { service } = montar();
    const { planta, snapshots } = await service.painel(1, 3);
    expect(planta).toEqual({ id: 1, nome: 'Unidade Alfa', codigo: 'PL-01' });

    const [oee, delay] = snapshots[0]!.kpis;
    expect(oee).toMatchObject({ nome: 'OEE', meta: 83, tipo_periodo: 'MES', semaforo: 'AMARELO' });
    expect(delay).toMatchObject({
      override_valor: 3.5,
      valor_efetivo: 3.5,
      meta: 8,
      tipo_periodo: 'DIA',
      semaforo: 'VERDE',
    });
    expect(snapshots[1]!.kpis).toHaveLength(1);
    expect(snapshots[2]!.kpis).toEqual([]);
  });

  it('tendência do JSON ou derivada do snapshot cronologicamente anterior', async () => {
    const { service } = montar();
    const { snapshots } = await service.painel(1, 3);
    expect(snapshots.map((s) => s.tendencia)).toEqual(['MELHORA', 'MELHORA', 'ESTAVEL']);
  });

  it('planta sem snapshots devolve lista vazia e resumo nulo', async () => {
    const { service, repo } = montar({ snapshots: vi.fn().mockResolvedValue([]) });
    const painel = await service.painel(1, 10);
    expect(painel.snapshots).toEqual([]);
    expect(painel.resumo).toBeNull();
    expect(repo.medicoes).toHaveBeenCalledWith(1, [], MEDICOES_POR_SNAPSHOT);
  });
});

describe('resumirSnapshots', () => {
  const kpi = (medicao_id: number, semaforo: 'VERDE' | 'AMARELO' | 'VERMELHO', override: number | null = null) => ({
    medicao_id,
    indicador_id: 1,
    nome: 'Delay',
    unidade: '%',
    real: 1,
    acumulado: 1,
    override_valor: override,
    valor_efetivo: 1,
    meta: 1,
    tipo_periodo: 'DIA',
    origem: 'SISTEMA',
    semaforo,
  });
  const snap = (oee: number, kpis: SnapshotDashboard['kpis']): SnapshotDashboard => ({
    id: 1,
    planta_id: 1,
    periodo: '2026-12-01',
    delay: 6,
    speed_loss: 3,
    waste: 1,
    oee,
    tendencia: 'ESTAVEL',
    recalculado: false,
    kpis,
  });

  it('médias, contagem de semáforos e overrides com a saúde da planta', () => {
    const resumo = resumirSnapshots([
      snap(70, [kpi(1, 'VERMELHO', 3), kpi(2, 'VERDE')]),
      snap(76, [kpi(3, 'AMARELO')]),
    ]);
    expect(resumo).toEqual({
      medias: { delay: 6, speed_loss: 3, waste: 1, oee: 73 },
      semaforos: { VERDE: 1, AMARELO: 1, VERMELHO: 1 },
      overrides: 1,
      saude_operacional: 'ATENCAO_REVISAR_N3', // 40 (OEE) + 10 (delay)
    });
  });

  it('snapshots do mesmo dia compartilham medições: cada medição conta uma vez', () => {
    const medicoesDoDia = [kpi(1, 'VERMELHO', 3), kpi(2, 'VERMELHO')];
    const resumo = resumirSnapshots([snap(80, medicoesDoDia), snap(80, medicoesDoDia), snap(80, medicoesDoDia)]);
    expect(resumo?.semaforos).toEqual({ VERDE: 0, AMARELO: 0, VERMELHO: 2 });
    expect(resumo?.overrides).toBe(1);
  });
});
