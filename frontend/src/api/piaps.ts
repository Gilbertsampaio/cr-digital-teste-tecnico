import { requisitar, type Pagina } from './cliente-http';
import type { Comentario, Escalonamento, PrioridadePiap } from './tipos';

export interface FiltroPiaps {
  status?: string;
  top3?: string;
  plantaId?: string;
  limit?: number;
  cursor?: number;
}

export interface Piap {
  id: number;
  planta_id: number;
  reuniao_id: number;
  criado_por: { id: number; nome: string | null; cargo: string | null } | null;
  problema: string;
  impacto: string;
  acao_imediata: string;
  top3: boolean;
  go_and_see: boolean;
  suporte_solicitado: boolean;
  status: string;
  criado_em: string;
  nivel_atual: string;
  prioridade: PrioridadePiap;
  escalonamentos: Escalonamento[];
  comentarios: Comentario[];
}

export function listarPiaps(filtro: FiltroPiaps, sinal?: AbortSignal) {
  return requisitar<Pagina<Piap>>('/api/piaps', { ...filtro }, sinal);
}
