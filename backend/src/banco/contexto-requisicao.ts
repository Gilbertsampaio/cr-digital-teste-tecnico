import { AsyncLocalStorage } from 'node:async_hooks';

// Estado de uma requisição HTTP, visível em toda a cadeia assíncrona dela (sem passar parâmetro).
// Usado para contar as consultas SQL (`consultas_sql`) e medir `tempo_ms`, como o legado expõe.
export interface ContextoRequisicao {
  inicio: number;
  consultas: number;
}

export const armazenamentoRequisicao = new AsyncLocalStorage<ContextoRequisicao>();

export function contextoAtual(): ContextoRequisicao | undefined {
  return armazenamentoRequisicao.getStore();
}
