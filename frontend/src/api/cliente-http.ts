// Cliente HTTP único do painel: monta a URL, trata erros no formato { erro } da API e cancela com AbortSignal

export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly corpo?: unknown,
  ) {
    super(message);
    this.name = 'ErroApi';
  }
}

export type Parametros = Record<string, string | number | boolean | undefined | null>;

export function montarUrl(caminho: string, parametros: Parametros = {}): string {
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== null && valor !== '') busca.set(chave, String(valor));
  }
  const qs = busca.toString();
  return `${API_URL}${caminho}${qs ? `?${qs}` : ''}`;
}

export async function requisitar<T>(caminho: string, parametros?: Parametros, sinal?: AbortSignal): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(montarUrl(caminho, parametros), {
      signal: sinal,
      headers: { Accept: 'application/json' },
    });
  } catch (falha) {
    if ((falha as Error).name === 'AbortError') throw falha;
    throw new ErroApi(0, 'Não foi possível conectar à API. Verifique se o backend está rodando.');
  }
  const corpo: unknown = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const mensagem =
      corpo && typeof corpo === 'object' && 'erro' in corpo && typeof corpo.erro === 'string'
        ? corpo.erro
        : `Erro ${resposta.status}`;
    throw new ErroApi(resposta.status, mensagem, corpo);
  }
  return corpo as T;
}

// Mensagem amigável de qualquer falha (para telas e avisos)
export function mensagemDeErro(falha: unknown, padrao: string): string {
  if (falha instanceof ErroApi) return falha.message;
  return padrao;
}

// Métricas que a API devolve em toda resposta (exibidas no rodapé das telas)
export interface Metricas {
  tempo_ms: number;
  consultas_sql: number;
}

export interface Pagina<T> extends Metricas {
  total: number;
  proximo_cursor: number | null;
  itens: T[];
}
