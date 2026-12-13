import { requisitar } from './cliente-http';

export interface Planta {
  id: number;
  nome: string;
  codigo: string;
  ativa: boolean | null;
}

export function listarPlantas(sinal?: AbortSignal) {
  return requisitar<{ total: number; itens: Planta[] }>('/api/plantas', undefined, sinal).then((r) => r.itens);
}
