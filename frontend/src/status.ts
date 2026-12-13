import type { TomSelo } from './componentes/Selo';
import type { PrioridadePiap, SaudeOperacional, Semaforo, StatusTempo, TipoMovimento } from './api/tipos';

// Rótulo e tom do selo de cada status. Uma lista por assunto, usada em todas as telas

export interface InfoStatus {
  rotulo: string;
  tom: TomSelo;
}

export type MapaStatus<K extends string> = Record<K, InfoStatus>;

// Semáforo dos KPIs e dos planos: as cores de status sempre vêm com ícone + rótulo (nunca só a cor)
export const SEMAFORO: MapaStatus<Semaforo> = {
  VERDE: { rotulo: 'Verde', tom: 'bom' },
  AMARELO: { rotulo: 'Amarelo', tom: 'alerta' },
  VERMELHO: { rotulo: 'Vermelho', tom: 'critico' },
};

export const STATUS_TEMPO: MapaStatus<StatusTempo> = {
  NO_PRAZO: { rotulo: 'No tempo', tom: 'bom' },
  MUITO_CURTA: { rotulo: 'Muito curta', tom: 'alerta' },
  ACIMA_DO_PREVISTO: { rotulo: 'Acima do previsto', tom: 'serio' },
  ESTOURO_CRITICO: { rotulo: 'Estouro crítico', tom: 'critico' },
  SEM_REGISTRO: { rotulo: 'Sem registro', tom: 'neutro' },
};

export const STATUS_PIAP: MapaStatus<string> = {
  ABERTO: { rotulo: 'Aberto', tom: 'critico' },
  EM_ANALISE: { rotulo: 'Em análise', tom: 'alerta' },
  EM_TRATATIVA: { rotulo: 'Em tratativa', tom: 'azul' },
  CONCLUIDO: { rotulo: 'Concluído', tom: 'bom' },
};

export const STATUS_PLANO: MapaStatus<string> = {
  NAO_INICIADO: { rotulo: 'Não iniciado', tom: 'neutro' },
  EM_ANDAMENTO: { rotulo: 'Em andamento', tom: 'azul' },
  CONCLUIDO: { rotulo: 'Concluído', tom: 'bom' },
  CANCELADO: { rotulo: 'Cancelado', tom: 'neutro' },
};

export const STATUS_REUNIAO: MapaStatus<string> = {
  CONCLUIDA: { rotulo: 'Concluída', tom: 'bom' },
  EM_ANDAMENTO: { rotulo: 'Em andamento', tom: 'azul' },
  ABERTA: { rotulo: 'Aberta', tom: 'alerta' },
  AGENDADA: { rotulo: 'Agendada', tom: 'neutro' },
  CANCELADA: { rotulo: 'Cancelada', tom: 'neutro' },
};

export const PRIORIDADE_PIAP: MapaStatus<PrioridadePiap> = {
  P0_IMEDIATA: { rotulo: 'P0 · Imediata', tom: 'critico' },
  P1_ALTA: { rotulo: 'P1 · Alta', tom: 'serio' },
  P2_MEDIA: { rotulo: 'P2 · Média', tom: 'alerta' },
  P3_ROTINA: { rotulo: 'P3 · Rotina', tom: 'neutro' },
};

export const SAUDE_OPERACIONAL: MapaStatus<SaudeOperacional> = {
  ESTAVEL_N1: { rotulo: 'Estável · rotina N1', tom: 'bom' },
  OBSERVACAO_N2: { rotulo: 'Observação · N2', tom: 'alerta' },
  ATENCAO_REVISAR_N3: { rotulo: 'Atenção · revisar em N3', tom: 'serio' },
  CRITICO_ESCALONAR_N4: {
    rotulo: 'Crítico · escalonar para N4',
    tom: 'critico',
  },
};

export const TIPO_MOVIMENTO: MapaStatus<TipoMovimento> = {
  ESCALONAMENTO_DIRETO: { rotulo: 'Direto (+1)', tom: 'azul' },
  ESCALONAMENTO_ACELERADO: { rotulo: 'Acelerado (+2)', tom: 'serio' },
  ESCALONAMENTO_EMERGENCIAL: { rotulo: 'Emergencial (+3)', tom: 'critico' },
  REABERTURA_MESMO_NIVEL: { rotulo: 'Reabertura', tom: 'neutro' },
  DEVOLUCAO_NIVEL_INFERIOR: { rotulo: 'Devolução', tom: 'roxo' },
  INDEFINIDO: { rotulo: 'Indefinido', tom: 'neutro' },
};

export const TENDENCIA: MapaStatus<string> = {
  MELHORA: { rotulo: 'Melhora', tom: 'bom' },
  ESTAVEL: { rotulo: 'Estável', tom: 'neutro' },
  QUEDA: { rotulo: 'Queda', tom: 'critico' },
};

export const DESCRICAO_NIVEL: Record<string, string> = {
  N1: 'Operação e chão de fábrica',
  N2: 'Coordenação de área',
  N3: 'Gerência de área',
  N4: 'Gerência geral da planta',
  N5: 'Diretoria corporativa',
};
