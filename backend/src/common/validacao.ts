import { NIVEIS, type Nivel } from './regras-negocio.js';
import { RequisicaoInvalida } from './erros.js';

/**
 * Valores crus vindos de rota ou query string. O Express entrega `string[]` quando a chave se repete
 * (`?plantaId=1&plantaId=2`) e objeto para `?x[y]=1`, por isso os validadores aceitam `unknown`.
 */
type Entrada = unknown;

/** Texto aparado, `undefined` quando ausente/vazio; array ou objeto é 400 (o legado juntava e rejeitava). */
function texto(valor: Entrada, nome: string): string | undefined {
  if (valor === undefined || valor === null) return undefined;
  if (typeof valor !== 'string') {
    throw new RequisicaoInvalida(`${nome} inválido`, { motivo: 'informe o parâmetro uma única vez' });
  }
  const limpo = valor.trim();
  return limpo === '' ? undefined : limpo;
}

export const MAX_INT4 = 2_147_483_647;

/** Identificador numérico positivo obrigatório (rota). `maximo` respeita o tipo da coluna. */
export function exigirId(valor: Entrada, nome: string, maximo = Number.MAX_SAFE_INTEGER): number {
  const t = texto(valor, nome);
  const n = t !== undefined && /^\d+$/.test(t) ? Number(t) : NaN;
  if (!Number.isSafeInteger(n) || n <= 0 || n > maximo) {
    throw new RequisicaoInvalida(`${nome} inválido`, { valor_recebido: t ?? null });
  }
  return n;
}

/** Identificador numérico opcional (query string). */
export function idOpcional(valor: Entrada, nome: string, maximo = Number.MAX_SAFE_INTEGER): number | undefined {
  return texto(valor, nome) === undefined ? undefined : exigirId(valor, nome, maximo);
}

export function nivelOpcional(valor: Entrada, nome = 'nivel'): Nivel | undefined {
  const t = texto(valor, nome)?.toUpperCase();
  if (t === undefined) return undefined;
  if (!(NIVEIS as readonly string[]).includes(t)) {
    throw new RequisicaoInvalida(`${nome} inválido`, { valores_aceitos: [...NIVEIS] });
  }
  return t as Nivel;
}

export type Turno = 'A' | 'B' | 'C';

export function turnoOpcional(valor: Entrada): Turno | undefined {
  const t = texto(valor, 'turno')?.toUpperCase();
  if (t === undefined) return undefined;
  if (t === 'A' || t === 'MANHA') return 'A';
  if (t === 'B' || t === 'TARDE') return 'B';
  if (t === 'C' || t === 'NOITE') return 'C';
  throw new RequisicaoInvalida('turno inválido', { valores_aceitos: ['A', 'B', 'C', 'MANHA', 'TARDE', 'NOITE'] });
}

export function booleanoOpcional(valor: Entrada, nome: string): boolean | undefined {
  const v = texto(valor, nome)?.toLowerCase();
  if (v === undefined) return undefined;
  if (['true', '1', 'sim'].includes(v)) return true;
  if (['false', '0', 'nao', 'não'].includes(v)) return false;
  throw new RequisicaoInvalida(`${nome} inválido`, { valores_aceitos: ['true', 'false'] });
}

export function statusOpcional(valor: Entrada): string | undefined {
  const s = texto(valor, 'status')?.toUpperCase();
  if (s === undefined) return undefined;
  if (!/^[A-Z0-9_]{1,30}$/.test(s)) throw new RequisicaoInvalida('Filtro de status inválido');
  return s;
}

/** Tamanho de página com padrão e teto (evita respostas sem limite). */
export function limite(valor: Entrada, padrao: number, maximo = 100, nome = 'limit'): number {
  const t = texto(valor, nome);
  if (t === undefined) return padrao;
  const n = /^\d+$/.test(t) ? Number(t) : NaN;
  if (!(n >= 1 && n <= maximo)) throw new RequisicaoInvalida(`${nome} inválido`, { minimo: 1, maximo });
  return n;
}

/** Cursor de paginação por chave (keyset): devolve o último id visto, ou 0. */
export function cursor(valor: Entrada): number {
  const t = texto(valor, 'cursor');
  if (t === undefined) return 0;
  const n = /^\d+$/.test(t) ? Number(t) : NaN;
  if (!Number.isSafeInteger(n)) throw new RequisicaoInvalida('cursor inválido');
  return n;
}
