import { requisitar, type Metricas, type Pagina } from './cliente-http';
import type { Comentario, Escalonamento, Nivel, Semaforo, StatusTempo } from './tipos';

export type Turno = 'A' | 'B' | 'C';

export interface FiltroReunioes {
  plantaId?: string;
  nivel?: string;
  turno?: string;
  limit?: number;
  cursor?: number;
}

export interface ReuniaoLista {
  id: number;
  planta_id: number;
  planta_nome: string;
  nivel: Nivel;
  data_reuniao: string;
  dia_semana: string;
  inicio: string;
  fim: string;
  status: string;
  campo_timer_segundos: number;
  resumo_texto: string;
  total_participantes: number;
  total_presentes: number;
  total_piaps: number;
  total_planos_abertos: number;
  status_tempo: StatusTempo;
}

export function listarReunioes(filtro: FiltroReunioes, sinal?: AbortSignal) {
  return requisitar<Pagina<ReuniaoLista>>('/api/reunioes', { ...filtro }, sinal);
}

export interface ResumoReuniao extends Metricas {
  reuniao: {
    id: number;
    planta_id: number;
    planta: { nome: string | null; codigo: string | null } | null;
    nivel: Nivel;
    data_reuniao: string;
    dia_semana: string;
    inicio: string;
    fim: string;
    status: string;
    campo_timer_segundos: number;
    resumo_texto: string;
    status_tempo: StatusTempo;
  };
  tempo_total_pilares_segundos: number;
  presenca: { total: number; presentes: number; ausentes: number };
  participantes: {
    pessoa_id: number;
    nome: string;
    email: string | null;
    cargo: string | null;
    presente: boolean;
    papel: string;
  }[];
  pilares: {
    pilar_id: number;
    descricao: string;
    ordem: number;
    timer_segundos: number;
    observacao: string;
  }[];
  indicadores: {
    id: number;
    indicador_id: number;
    nome: string;
    unidade: string;
    periodo: string;
    real: number;
    acumulado: number;
    override_valor: number | null;
    valor_efetivo: number;
    meta: number;
    tipo_periodo: string;
    origem: string;
    semaforo: Semaforo;
  }[];
  planos_acao: {
    id: number;
    dono: { id: number; nome: string | null; cargo: string | null } | null;
    descricao: string;
    prazo: string;
    status: string;
    semaforo: string;
    concluido: boolean;
    // Calculado na API com a mesma regra da listagem (cancelado não conta)
    em_aberto: boolean;
    comentarios: Comentario[];
  }[];
  piaps: {
    id: number;
    criado_por_id: number;
    problema: string | null;
    impacto: string | null;
    acao_imediata: string | null;
    top3: boolean;
    go_and_see: boolean;
    suporte_solicitado: boolean;
    status: string | null;
    criado_em: string;
    escalonamentos: Escalonamento[];
  }[];
  comentarios: Comentario[];
}

export function buscarResumoReuniao(id: number | string, sinal?: AbortSignal) {
  return requisitar<ResumoReuniao>(`/api/reunioes/${id}/resumo`, undefined, sinal);
}
