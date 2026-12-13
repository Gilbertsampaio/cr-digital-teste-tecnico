import { Inject, Injectable } from '@nestjs/common';
import { BancoService, type ExecutorSql } from '../banco/banco.service.js';

export interface LinhaSnapshot {
  id: number;
  planta_id: number;
  periodo: string;
  delay: number | null;
  speed_loss: number | null;
  waste: number | null;
  oee: number | null;
  kpi_json: unknown;
  recalculado: boolean | null;
}

export interface LinhaMedicao {
  id: number;
  indicador_id: number;
  reuniao_id: number | null;
  periodo: string;
  real: number | null;
  acumulado: number | null;
  override_valor: string | null;
  origem: string | null;
}

export interface LinhaMetaPeriodo {
  indicador_id: number;
  periodo: string;
  valor: string | null;
  tipo_periodo: string | null;
}

// Três consultas fixas, qualquer que seja o número de snapshots (+ até 2 quando expiram os caches de
// planta e indicador). O legado fazia 1 + N × (1 + 8 metas) + 3 contagens de PIAP: cerca de 100 para 10 snapshots.
@Injectable()
export class DashboardRepositorio {
  constructor(@Inject(BancoService) private readonly banco: ExecutorSql) {}

  snapshots(plantaId: number, limite: number): Promise<LinhaSnapshot[]> {
    return this.banco.query<LinhaSnapshot>(
      `SELECT id, planta_id, periodo, delay, speed_loss, waste, oee, kpi_json, recalculado
         FROM dashboard_snapshot
        WHERE planta_id = $1
        ORDER BY periodo DESC, id DESC
        LIMIT $2`,
      [plantaId, limite],
    );
  }

  // Até `porPeriodo` medições da planta em cada dia (o legado usava LIMIT 8 sem ORDER BY,
  // resultado não determinístico; aqui a ordem é por id)
  medicoes(plantaId: number, periodos: string[], porPeriodo: number): Promise<LinhaMedicao[]> {
    if (periodos.length === 0) return Promise.resolve([]);
    return this.banco.query<LinhaMedicao>(
      `SELECT id, indicador_id, reuniao_id, periodo, real, acumulado, override_valor, origem
         FROM (
              SELECT iv.id, iv.indicador_id, iv.reuniao_id, iv.periodo, iv.real, iv.acumulado,
                     iv.override_valor, iv.origem,
                     ROW_NUMBER() OVER (PARTITION BY iv.periodo ORDER BY iv.id) AS rn
                FROM indicador_valor iv
               WHERE iv.planta_id = $1 AND iv.periodo = ANY($2::date[])) x
        WHERE rn <= $3
        ORDER BY periodo DESC, id`,
      [plantaId, periodos, porPeriodo],
    );
  }

  // Meta de cada (indicador, dia); havendo mais de uma, vale a de menor id
  metas(plantaId: number, periodos: string[]): Promise<LinhaMetaPeriodo[]> {
    if (periodos.length === 0) return Promise.resolve([]);
    return this.banco.query<LinhaMetaPeriodo>(
      `SELECT DISTINCT ON (indicador_id, periodo) indicador_id, periodo, valor, tipo_periodo
         FROM meta_indicador
        WHERE planta_id = $1 AND periodo = ANY($2::date[])
        ORDER BY indicador_id, periodo, id`,
      [plantaId, periodos],
    );
  }
}
