import { useCallback, useEffect, useLayoutEffect, useRef, useState, type DependencyList } from 'react';
import { mensagemDeErro } from '../api/cliente-http';

interface Resultado<T> {
  chave: string;
  dados: T | null;
  erro: string | null;
}

// Busca os dados da tela ao abrir e de novo quando deps mudam, cancelando a busca anterior (AbortController).
// Se falhar, guarda o erro para a tela mostrar a FalhaCarregamento com "Tentar novamente".
// Enquanto uma nova busca roda, os dados anteriores continuam na tela (carregando = true).
export function useCarregarDados<T>(
  carregar: (sinal: AbortSignal) => Promise<T>,
  mensagemErro: string,
  deps: DependencyList = [],
) {
  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState<Resultado<T>>({
    chave: '',
    dados: null,
    erro: null,
  });
  // A busca muda a cada renderização (closure nova); fica num ref para não disparar o efeito à toa
  const refCarregar = useRef(carregar);
  useLayoutEffect(() => {
    refCarregar.current = carregar;
  });

  // Identifica a busca pedida: quando a última resposta é de outra chave, a tela está carregando
  const chave = `${versao}|${JSON.stringify(deps)}`;

  useEffect(() => {
    const controle = new AbortController();
    refCarregar
      .current(controle.signal)
      .then((dados) => setResultado({ chave, dados, erro: null }))
      .catch((falha: unknown) => {
        if (controle.signal.aborted) return;
        setResultado((anterior) => ({
          chave,
          dados: anterior.dados,
          erro: mensagemDeErro(falha, mensagemErro),
        }));
      });
    return () => controle.abort();
  }, [chave, mensagemErro]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  return {
    dados: resultado.dados,
    erro: resultado.erro,
    carregando: resultado.chave !== chave,
    recarregar,
  };
}
