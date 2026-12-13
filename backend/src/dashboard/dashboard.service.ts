import { Inject, Injectable } from '@nestjs/common';
import { NaoEncontrado } from '../common/erros.js';
import {
  arredondar,
  avaliarSaudePlanta,
  calcularSemaforo,
  converterNumeroFlexivel,
  resolverMeta,
  resolverTendencia,
  valorEfetivo,
  type SaudeOperacional,
  type Semaforo,
} from '../common/regras-negocio.js';
import { ReferenciasService } from '../referencias/referencias.service.js';
import { DashboardRepositorio, type LinhaMetaPeriodo } from './dashboard.repositorio.js';

export const MEDICOES_POR_SNAPSHOT = 8;

export interface KpiDetalhado {
  medicao_id: number;
  indicador_id: number;
  nome: string;
  unidade: string;
  real: number;
  acumulado: number;
  override_valor: number | null;
  valor_efetivo: number;
  meta: number;
  tipo_periodo: string;
  origem: string;
  semaforo: Semaforo;
}

export interface SnapshotDashboard {
  id: number;
  planta_id: number;
  periodo: string;
  delay: number;
  speed_loss: number;
  waste: number;
  oee: number;
  tendencia: string;
  recalculado: boolean;
  kpis: KpiDetalhado[];
}

export interface ResumoDashboard {
  medias: { delay: number; speed_loss: number; waste: number; oee: number };
  semaforos: Record<Semaforo, number>;
  overrides: number;
  saude_operacional: SaudeOperacional;
}

// Consolida as médias do período e classifica a saúde da planta (regra de cascateamento N1 -> N4)
export function resumirSnapshots(snapshots: SnapshotDashboard[]): ResumoDashboard | null {
  if (snapshots.length === 0) return null;
  const n = snapshots.length;
  const soma = (campo: 'delay' | 'speed_loss' | 'waste' | 'oee') => snapshots.reduce((s, x) => s + x[campo], 0);
  const semaforos: Record<Semaforo, number> = { VERDE: 0, AMARELO: 0, VERMELHO: 0 };
  let overrides = 0;
  // Snapshots do mesmo dia compartilham as medições do período: cada medição conta uma vez só
  // (o legado somava por snapshot, com repetição, mas só registrava isso em log)
  const medicoes = new Map(snapshots.flatMap((s) => s.kpis).map((k) => [k.medicao_id, k]));
  for (const kpi of medicoes.values()) {
    semaforos[kpi.semaforo]++;
    if (kpi.override_valor !== null) overrides++;
  }
  const medias = {
    delay: arredondar(soma('delay') / n),
    speed_loss: arredondar(soma('speed_loss') / n),
    waste: arredondar(soma('waste') / n),
    oee: arredondar(soma('oee') / n),
  };
  return {
    medias,
    semaforos,
    overrides,
    saude_operacional: avaliarSaudePlanta({
      mediaOee: medias.oee,
      mediaDelay: medias.delay,
      mediaSpeedLoss: medias.speed_loss,
      mediaWaste: medias.waste,
      qtdVermelhos: semaforos.VERMELHO,
      qtdAmarelos: semaforos.AMARELO,
      qtdOverrides: overrides,
    }),
  };
}

@Injectable()
export class DashboardService {
  constructor(
    @Inject(DashboardRepositorio) private readonly repo: Pick<DashboardRepositorio, keyof DashboardRepositorio>,
    @Inject(ReferenciasService) private readonly refs: Pick<ReferenciasService, 'planta' | 'mapaIndicadores'>,
  ) {}

  async painel(plantaId: number, dias: number) {
    const planta = await this.refs.planta(plantaId);
    if (!planta) throw new NaoEncontrado('Planta não encontrada');

    const snapshots = await this.repo.snapshots(plantaId, dias);
    const periodos = [...new Set(snapshots.map((s) => s.periodo))];
    const [medicoes, metas, defs] = await Promise.all([
      this.repo.medicoes(plantaId, periodos, MEDICOES_POR_SNAPSHOT),
      this.repo.metas(plantaId, periodos),
      this.refs.mapaIndicadores(),
    ]);

    const metaPorChave = new Map<string, LinhaMetaPeriodo>(metas.map((m) => [`${m.indicador_id}|${m.periodo}`, m]));
    const kpisPorPeriodo = new Map<string, KpiDetalhado[]>();
    for (const m of medicoes) {
      const def = defs.get(m.indicador_id);
      const real = m.real ?? 0;
      const override = converterNumeroFlexivel(m.override_valor);
      const efetivo = valorEfetivo(real, override);
      const { meta, tipo_periodo } = resolverMeta(metaPorChave.get(`${m.indicador_id}|${m.periodo}`), def);
      const kpi: KpiDetalhado = {
        medicao_id: m.id,
        indicador_id: m.indicador_id,
        nome: def?.nome ?? 'Desconhecido',
        unidade: def?.unidade ?? '%',
        real,
        acumulado: m.acumulado ?? 0,
        override_valor: override,
        valor_efetivo: efetivo,
        meta,
        tipo_periodo,
        origem: m.origem ?? 'SISTEMA',
        semaforo: def ? calcularSemaforo(efetivo, def) : 'VERDE',
      };
      const lista = kpisPorPeriodo.get(m.periodo);
      if (lista) lista.push(kpi);
      else kpisPorPeriodo.set(m.periodo, [kpi]);
    }

    // Snapshots vêm do mais recente para o mais antigo: o "anterior" cronológico é o próximo da lista
    const saida: SnapshotDashboard[] = snapshots.map((s, i) => {
      const anterior = snapshots[i + 1];
      const oee = s.oee ?? 0;
      return {
        id: s.id,
        planta_id: s.planta_id,
        periodo: s.periodo,
        delay: s.delay ?? 0,
        speed_loss: s.speed_loss ?? 0,
        waste: s.waste ?? 0,
        oee,
        tendencia: resolverTendencia(s.kpi_json, oee, anterior ? (anterior.oee ?? 0) : null),
        recalculado: s.recalculado === true,
        kpis: kpisPorPeriodo.get(s.periodo) ?? [],
      };
    });

    return {
      planta: { id: planta.id, nome: planta.nome, codigo: planta.codigo },
      resumo: resumirSnapshots(saida),
      snapshots: saida,
    };
  }
}
