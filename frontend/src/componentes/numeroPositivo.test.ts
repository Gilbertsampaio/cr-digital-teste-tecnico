import { describe, expect, it } from 'vitest';
import { numeroPositivo } from './numeroPositivo';

describe('numeroPositivo', () => {
  it.each([
    ['12', '12'],
    ['0', ''],
    ['007', '7'],
    ['1a2', '12'],
    ['', ''],
  ])('%s vira "%s"', (entrada, saida) => {
    expect(numeroPositivo(entrada)).toBe(saida);
  });
});
