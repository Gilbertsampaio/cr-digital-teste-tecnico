import { NIVEIS, type Nivel } from './regras-negocio.js';
import { RequisicaoInvalida } from './erros.js';

type Texto = string | undefined | null;

function vazio(v: Texto): v is undefined | null | '' {
  return v === undefined || v === null || v.trim() === '';
}

export const MAX_INT4 = 2_147_483_647;

/** Identificador numérico positivo obrigatório (rota). `maximo` respeita o tipo da coluna. */
export function exigirId(valor: Texto, nome: string, maximo = Number.MAX_SAFE_INTEGER): number {
  if (vazio(valor) || !/^\d+$/.test(valor.trim())) {
    throw new RequisicaoInvalida(`${nome} inválido`, { valor_recebido: valor ?? null });
  }
  const n = Number(valor.trim());
  if (!Number.isSafeInteger(n) || n <= 0 || n > maximo) {
    throw new RequisicaoInvalida(`${nome} inválido`, { valor_recebido: valor });
  }
  return n;
}

/** Identificador numérico opcional (query string). */
export function idOpcional(valor: Texto, nome: string, maximo = Number.MAX_SAFE_INTEGER): number | undefined {
  return vazio(valor) ? undefined : exigirId(valor, nome, maximo);
}

export function nivelOpcional(valor: Texto, nome = 'nivel'): Nivel | undefined {
  if (vazio(valor)) return undefined;
  const limpo = valor.trim().toUpperCase();
  if (!(NIVEIS as readonly string[]).includes(limpo)) {
    throw new RequisicaoInvalida(`${nome} inválido`, { valores_aceitos: [...NIVEIS] });
  }
  return limpo as Nivel;
}

export type Turno = 'A' | 'B' | 'C';

export function turnoOpcional(valor: Texto): Turno | undefined {
  if (vazio(valor)) return undefined;
  const t = valor.trim().toUpperCase();
  if (t === 'A' || t === 'MANHA') return 'A';
  if (t === 'B' || t === 'TARDE') return 'B';
  if (t === 'C' || t === 'NOITE') return 'C';
  throw new RequisicaoInvalida('turno inválido', { valores_aceitos: ['A', 'B', 'C', 'MANHA', 'TARDE', 'NOITE'] });
}

export function booleanoOpcional(valor: Texto, nome: string): boolean | undefined {
  if (vazio(valor)) return undefined;
  const v = valor.trim().toLowerCase();
  if (['true', '1', 'sim'].includes(v)) return true;
  if (['false', '0', 'nao', 'não'].includes(v)) return false;
  throw new RequisicaoInvalida(`${nome} inválido`, { valores_aceitos: ['true', 'false'] });
}

export function statusOpcional(valor: Texto): string | undefined {
  if (vazio(valor)) return undefined;
  const s = valor.trim().toUpperCase();
  if (!/^[A-Z0-9_]{1,30}$/.test(s)) throw new RequisicaoInvalida('Filtro de status inválido');
  return s;
}

/** Tamanho de página com padrão e teto (evita respostas sem limite). */
export function limite(valor: Texto, padrao: number, maximo = 100, nome = 'limit'): number {
  if (vazio(valor)) return padrao;
  if (!/^\d+$/.test(valor.trim())) throw new RequisicaoInvalida(`${nome} inválido`, { minimo: 1, maximo });
  const n = Number(valor.trim());
  if (n < 1 || n > maximo) throw new RequisicaoInvalida(`${nome} inválido`, { minimo: 1, maximo });
  return n;
}

/** Cursor de paginação por chave (keyset): devolve o último id visto, ou 0. */
export function cursor(valor: Texto): number {
  if (vazio(valor)) return 0;
  if (!/^\d+$/.test(valor.trim())) throw new RequisicaoInvalida('cursor inválido');
  const n = Number(valor.trim());
  if (!Number.isSafeInteger(n)) throw new RequisicaoInvalida('cursor inválido');
  return n;
}
