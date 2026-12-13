import { requisitar, type Pagina } from './cliente-http';
import type { TipoMovimento } from './tipos';

export interface FiltroEscalonamentos {
  nivelOrigem?: string;
  nivelDestino?: string;
  piapId?: string;
  limit?: number;
  cursor?: number;
}

export interface ItemTrilha {
  id: number;
  piap_id: number;
  nivel_origem: string;
  nivel_destino: string;
  tipo_movimento: TipoMovimento;
  campo_escalonado_id: number | null;
  escalonamento_anterior: {
    id: number;
    nivel_origem: string | null;
    nivel_destino: string | null;
  } | null;
  profundidade_cadeia: number;
  motivo: string;
  criado_em: string;
  piap_resumo: {
    problema: string | null;
    status: string | null;
    planta_id: number;
  } | null;
}

export function listarEscalonamentos(filtro: FiltroEscalonamentos, sinal?: AbortSignal) {
  return requisitar<Pagina<ItemTrilha>>('/api/escalonamentos', { ...filtro }, sinal);
}
