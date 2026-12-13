export interface Pagina<T> {
  total: number;
  proximo_cursor: number | null;
  itens: T[];
}

/** Monta a página keyset: há próxima página quando a atual veio cheia. */
export function paginar<T extends { id: number }>(itens: T[], limite: number): Pagina<T> {
  const ultimo = itens[itens.length - 1];
  return {
    total: itens.length,
    proximo_cursor: itens.length === limite && ultimo ? ultimo.id : null,
    itens,
  };
}

/** Agrupa linhas por uma chave preservando a ordem de chegada. */
export function agruparPor<T, K>(linhas: T[], chave: (l: T) => K): Map<K, T[]> {
  const mapa = new Map<K, T[]>();
  for (const l of linhas) {
    const k = chave(l);
    const grupo = mapa.get(k);
    if (grupo) grupo.push(l);
    else mapa.set(k, [l]);
  }
  return mapa;
}
