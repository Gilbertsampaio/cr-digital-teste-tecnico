// Tipos compartilhados entre as telas

export type Nivel = 'N1' | 'N2' | 'N3' | 'N4' | 'N5';
export const NIVEIS: Nivel[] = ['N1', 'N2', 'N3', 'N4', 'N5'];

export type Semaforo = 'VERDE' | 'AMARELO' | 'VERMELHO';

export type StatusTempo = 'NO_PRAZO' | 'ACIMA_DO_PREVISTO' | 'ESTOURO_CRITICO' | 'MUITO_CURTA' | 'SEM_REGISTRO';

export type PrioridadePiap = 'P0_IMEDIATA' | 'P1_ALTA' | 'P2_MEDIA' | 'P3_ROTINA';

export type SaudeOperacional = 'CRITICO_ESCALONAR_N4' | 'ATENCAO_REVISAR_N3' | 'OBSERVACAO_N2' | 'ESTAVEL_N1';

export type TipoMovimento =
  | 'ESCALONAMENTO_DIRETO'
  | 'ESCALONAMENTO_ACELERADO'
  | 'ESCALONAMENTO_EMERGENCIAL'
  | 'REABERTURA_MESMO_NIVEL'
  | 'DEVOLUCAO_NIVEL_INFERIOR'
  | 'INDEFINIDO';

export interface Escalonamento {
  id: number;
  nivel_origem: string;
  nivel_destino: string;
  campo_escalonado_id: number | null;
  motivo: string;
  criado_em: string;
}

export interface Comentario {
  id: number;
  autor: string;
  texto: string | null;
  criado_em: string;
}
