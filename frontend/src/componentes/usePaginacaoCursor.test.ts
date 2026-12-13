import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePaginacaoCursor } from './usePaginacaoCursor';

describe('usePaginacaoCursor', () => {
  it('avança e volta pela pilha de cursores', () => {
    const { result } = renderHook(() => usePaginacaoCursor('f'));
    expect(result.current).toMatchObject({
      cursor: 0,
      pagina: 1,
      temAnterior: false,
    });
    act(() => result.current.avancar(20));
    expect(result.current).toMatchObject({
      cursor: 20,
      pagina: 2,
      temAnterior: true,
    });
    act(() => result.current.avancar(40));
    act(() => result.current.voltar());
    expect(result.current).toMatchObject({ cursor: 20, pagina: 2 });
  });

  it('ignora próximo cursor nulo (última página)', () => {
    const { result } = renderHook(() => usePaginacaoCursor('f'));
    act(() => result.current.avancar(null));
    expect(result.current.pagina).toBe(1);
  });

  it('volta para a primeira página quando os filtros mudam', () => {
    const { result, rerender } = renderHook(({ chave }) => usePaginacaoCursor(chave), { initialProps: { chave: 'a' } });
    act(() => result.current.avancar(20));
    rerender({ chave: 'b' });
    expect(result.current).toMatchObject({ cursor: 0, pagina: 1 });
  });

  it('não recupera a página antiga ao voltar para os filtros anteriores', () => {
    const { result, rerender } = renderHook(({ chave }) => usePaginacaoCursor(chave), { initialProps: { chave: 'a' } });
    act(() => result.current.avancar(20));
    rerender({ chave: 'b' });
    rerender({ chave: 'a' });
    expect(result.current).toMatchObject({ cursor: 0, pagina: 1 });
  });
});
