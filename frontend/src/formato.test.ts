import { describe, expect, it } from 'vitest';
import {
  formatarData,
  formatarDataCurta,
  formatarDataHora,
  formatarDuracao,
  formatarHora,
  formatarNumero,
  formatarPercentual,
  plural,
  proporcao,
} from './formato';

describe('formato', () => {
  it('datas sem deslocar o dia por fuso', () => {
    expect(formatarData('2026-10-22')).toBe('22/10/2026');
    expect(formatarData('')).toBe('—');
    expect(formatarDataCurta('2026-01-05')).toBe('5 jan');
    expect(formatarDataHora('2026-10-22 15:00:00')).toBe('22/10/2026 15:00');
    expect(formatarHora('2026-10-22 08:15:00')).toBe('08:15');
    expect(formatarHora(null)).toBe('—');
  });

  it('durações do cronômetro', () => {
    expect(formatarDuracao(1072)).toBe('17min 52s');
    expect(formatarDuracao(600)).toBe('10min');
    expect(formatarDuracao(45)).toBe('45s');
    expect(formatarDuracao(3725)).toBe('1h 02min');
    expect(formatarDuracao(0)).toBe('—');
  });

  it('números e percentuais em pt-BR', () => {
    expect(formatarNumero(4.5)).toBe('4,50');
    expect(formatarNumero(null)).toBe('—');
    expect(formatarPercentual(85.123)).toBe('85,1%');
    expect(proporcao(3, 4)).toBe('75%');
    expect(proporcao(1, 0)).toBe('—');
  });

  it('plural simples', () => {
    expect(plural(1, 'ausente')).toBe('1 ausente');
    expect(plural(0, 'ausente')).toBe('0 ausentes');
  });
});
