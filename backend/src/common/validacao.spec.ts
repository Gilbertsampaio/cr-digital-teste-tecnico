import { describe, expect, it } from 'vitest';
import { RequisicaoInvalida } from './erros.js';
import {
  MAX_INT4,
  booleanoOpcional,
  cursor,
  exigirId,
  idOpcional,
  limite,
  nivelOpcional,
  statusOpcional,
  turnoOpcional,
} from './validacao.js';

function erroDe(fn: () => unknown): RequisicaoInvalida {
  try {
    fn();
  } catch (e) {
    if (e instanceof RequisicaoInvalida) return e;
    throw e;
  }
  throw new Error('esperava RequisicaoInvalida');
}

describe('exigirId', () => {
  it('aceita inteiro positivo com espaços', () => {
    expect(exigirId(' 42 ', 'id')).toBe(42);
  });

  it.each([undefined, '', 'abc', '-1', '0', '1.5', '1e3', '1; DROP TABLE reuniao'])('rejeita %j com 400', (v) => {
    const erro = erroDe(() => exigirId(v, 'ID de reunião'));
    expect(erro.statusCode).toBe(400);
    expect(erro.message).toBe('ID de reunião inválido');
  });

  it('respeita o máximo do tipo da coluna (INTEGER)', () => {
    expect(exigirId(String(MAX_INT4), 'plantaId', MAX_INT4)).toBe(MAX_INT4);
    expect(() => exigirId(String(MAX_INT4 + 1), 'plantaId', MAX_INT4)).toThrow(RequisicaoInvalida);
  });

  it('idOpcional devolve undefined quando ausente', () => {
    expect(idOpcional(undefined, 'plantaId')).toBeUndefined();
    expect(idOpcional('3', 'plantaId')).toBe(3);
  });
});

describe('nivelOpcional', () => {
  it('normaliza para maiúsculas', () => {
    expect(nivelOpcional('n2')).toBe('N2');
    expect(nivelOpcional(undefined)).toBeUndefined();
  });

  it('lista os valores aceitos no erro', () => {
    const erro = erroDe(() => nivelOpcional('N7', 'nivelOrigem'));
    expect(erro.message).toBe('nivelOrigem inválido');
    expect(erro.detalhes).toEqual({ valores_aceitos: ['N1', 'N2', 'N3', 'N4', 'N5'] });
  });
});

describe('turnoOpcional', () => {
  it.each([
    ['a', 'A'],
    ['MANHA', 'A'],
    ['tarde', 'B'],
    ['C', 'C'],
    ['noite', 'C'],
  ])('%s -> %s', (entrada, turno) => {
    expect(turnoOpcional(entrada)).toBe(turno);
  });

  it('rejeita turno desconhecido', () => {
    expect(() => turnoOpcional('madrugada')).toThrow(RequisicaoInvalida);
  });
});

describe('booleanoOpcional e statusOpcional', () => {
  it('interpreta booleanos em português e inglês', () => {
    expect(booleanoOpcional('sim', 'top3')).toBe(true);
    expect(booleanoOpcional('0', 'top3')).toBe(false);
    expect(booleanoOpcional('', 'top3')).toBeUndefined();
    expect(() => booleanoOpcional('talvez', 'top3')).toThrow(RequisicaoInvalida);
  });

  it('status em maiúsculas e só com caracteres seguros', () => {
    expect(statusOpcional('em_analise')).toBe('EM_ANALISE');
    expect(() => statusOpcional("ABERTO' OR 1=1")).toThrow(RequisicaoInvalida);
  });
});

describe('limite e cursor', () => {
  it('usa o padrão quando ausente e respeita o teto', () => {
    expect(limite(undefined, 12)).toBe(12);
    expect(limite('100', 12)).toBe(100);
    expect(() => limite('101', 12)).toThrow(RequisicaoInvalida);
    expect(() => limite('0', 12)).toThrow(RequisicaoInvalida);
    expect(erroDe(() => limite('x', 10, 30, 'dias')).detalhes).toEqual({ minimo: 1, maximo: 30 });
  });

  it('cursor começa em 0 e só aceita inteiros', () => {
    expect(cursor(undefined)).toBe(0);
    expect(cursor('120')).toBe(120);
    expect(() => cursor('-1')).toThrow(RequisicaoInvalida);
    expect(() => cursor('99999999999999999999')).toThrow(RequisicaoInvalida);
  });
});

describe('parâmetro repetido ou em formato de objeto na query string', () => {
  // O Express entrega string[] para ?plantaId=1&plantaId=2 e objeto para ?turno[x]=A
  it.each([
    ['idOpcional', () => idOpcional(['1', '2'], 'plantaId')],
    ['exigirId', () => exigirId(['7'], 'ID de reunião')],
    ['nivelOpcional', () => nivelOpcional(['N1', 'N2'])],
    ['turnoOpcional', () => turnoOpcional({ x: 'A' })],
    ['booleanoOpcional', () => booleanoOpcional(['true'], 'top3')],
    ['statusOpcional', () => statusOpcional(['ABERTO', 'FECHADO'])],
    ['limite', () => limite(['5', '6'], 12)],
    ['cursor', () => cursor(['10'])],
    ['número cru', () => idOpcional(5, 'plantaId')],
  ])('%s responde 400 em vez de quebrar', (_nome, chamar) => {
    expect(chamar).toThrow(RequisicaoInvalida);
  });
});
