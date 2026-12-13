import { describe, expect, it } from 'vitest';
import { escalaRedonda } from './escalaGrafico';

describe('escalaRedonda', () => {
  it('OEE entre 57 e 94 com referências 75 e 85 vira grade de 10 em 10', () => {
    expect(escalaRedonda([57.5, 93.9, 75, 85], 4)).toEqual({ minimo: 50, maximo: 100, passo: 10 });
  });

  it('intervalo pequeno usa passo fracionário redondo', () => {
    expect(escalaRedonda([3.2, 4.9], 4)).toEqual({ minimo: 3, maximo: 5, passo: 0.5 });
  });

  it('valor exatamente no limite ganha folga de meio passo', () => {
    expect(escalaRedonda([60, 80], 4)).toEqual({ minimo: 57.5, maximo: 82.5, passo: 5 });
  });
});
