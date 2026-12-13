import { useCallback, useMemo, useState } from 'react';

// Paginação por cursor (keyset): guarda a pilha de cursores já visitados para permitir voltar.
// chave muda quando os filtros mudam e reinicia na primeira página.
export function usePaginacaoCursor(chave: string) {
  const [estado, setEstado] = useState<{ chave: string; pilha: number[] }>({
    chave,
    pilha: [0],
  });
  const pilha = useMemo(() => (estado.chave === chave ? estado.pilha : [0]), [estado, chave]);

  const avancar = useCallback(
    (proximoCursor: number | null) => {
      if (proximoCursor === null) return;
      setEstado({ chave, pilha: [...pilha, proximoCursor] });
    },
    [chave, pilha],
  );

  const voltar = useCallback(() => {
    if (pilha.length > 1) setEstado({ chave, pilha: pilha.slice(0, -1) });
  }, [chave, pilha]);

  return useMemo(
    () => ({
      cursor: pilha[pilha.length - 1] ?? 0,
      pagina: pilha.length,
      temAnterior: pilha.length > 1,
      avancar,
      voltar,
    }),
    [pilha, avancar, voltar],
  );
}
