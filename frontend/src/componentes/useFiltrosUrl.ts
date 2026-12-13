import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

// Filtros da lista guardados na URL (?nivel=N1&plantaId=3): recarregar a página ou compartilhar o link mantém a busca
export function useFiltrosUrl<K extends string>(chaves: readonly K[]) {
  const [params, setParams] = useSearchParams();

  const filtros = useMemo(
    () => Object.fromEntries(chaves.map((k) => [k, params.get(k) ?? ''])) as Record<K, string>,
    // chaves é uma lista fixa de quem chama
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params],
  );

  const mudar = useCallback(
    (chave: K, valor: string) => {
      setParams(
        (atual) => {
          const novo = new URLSearchParams(atual);
          if (valor) novo.set(chave, valor);
          else novo.delete(chave);
          return novo;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const limpar = useCallback(() => setParams(new URLSearchParams(), { replace: true }), [setParams]);
  const algumAtivo = chaves.some((k) => filtros[k] !== '');

  return { filtros, mudar, limpar, algumAtivo };
}
