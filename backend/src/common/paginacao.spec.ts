import { describe, expect, it } from 'vitest';
import { agruparPor, paginar } from './paginacao.js';

describe('paginar', () => {
  it('com a linha extra do repositório há próxima página: corta a extra e aponta o cursor para o último item', () => {
    expect(paginar([{ id: 3 }, { id: 7 }, { id: 9 }], 2)).toEqual({
      total: 2,
      proximo_cursor: 7,
      itens: [{ id: 3 }, { id: 7 }],
    });
  });

  it('última página exatamente cheia não promete próxima página', () => {
    expect(paginar([{ id: 3 }, { id: 7 }], 2)).toEqual({
      total: 2,
      proximo_cursor: null,
      itens: [{ id: 3 }, { id: 7 }],
    });
  });

  it('sem próxima página quando veio menos que o limite, inclusive vazia', () => {
    expect(paginar([{ id: 3 }], 2).proximo_cursor).toBeNull();
    expect(paginar([], 2)).toEqual({ total: 0, proximo_cursor: null, itens: [] });
  });
});

describe('agruparPor', () => {
  it('mantém a ordem de chegada dentro de cada grupo', () => {
    const grupos = agruparPor(
      [
        { k: 1, v: 'a' },
        { k: 2, v: 'b' },
        { k: 1, v: 'c' },
      ],
      (x) => x.k,
    );
    expect(grupos.get(1)?.map((x) => x.v)).toEqual(['a', 'c']);
    expect(grupos.get(2)?.map((x) => x.v)).toEqual(['b']);
    expect(grupos.get(3)).toBeUndefined();
  });
});
