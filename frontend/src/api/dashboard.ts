import { requisitar, type Metricas } from './cliente-http';
import type { SaudeOperacional, Semaforo } from './tipos';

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

export interface PainelPlanta extends Metricas {
  planta: { id: number; nome: string; codigo: string };
  resumo: {
    medias: { delay: number; speed_loss: number; waste: number; oee: number };
    semaforos: Record<Semaforo, number>;
    overrides: number;
    saude_operacional: SaudeOperacional;
  } | null;
  snapshots: SnapshotDashboard[];
}

export function buscarPainelPlanta(plantaId: number | string, dias: number, sinal?: AbortSignal) {
  return requisitar<PainelPlanta>(`/api/dashboard/${plantaId}`, { dias }, sinal);
}
