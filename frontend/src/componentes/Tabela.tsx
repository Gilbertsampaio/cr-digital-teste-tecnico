import type { CSSProperties, ReactNode } from 'react';
import { CarregandoSobreposto } from './Carregando';

export interface ColunaTabela {
  titulo: ReactNode;
  className?: string;
  style?: CSSProperties;
}

interface TabelaProps<T> {
  colunas: (ReactNode | ColunaTabela)[];
  itens: T[];
  linha: (item: T, indice: number) => ReactNode;
  // Mensagem quando não há itens
  vazio?: ReactNode;
  // Mostra o carregando por cima (mantém os dados anteriores na tela)
  carregando?: boolean;
}

function ehColuna(coluna: ReactNode | ColunaTabela): coluna is ColunaTabela {
  return typeof coluna === 'object' && coluna !== null && 'titulo' in coluna;
}

// Tabela das listagens: cabeçalho, linhas e a linha de "nenhum item"
export function Tabela<T>({
  colunas,
  itens,
  linha,
  vazio = 'Nenhum registro encontrado.',
  carregando = false,
}: TabelaProps<T>) {
  const visiveis = colunas.map((c) => (ehColuna(c) ? c : { titulo: c }));
  return (
    <div className="tabela-wrap">
      {carregando && <CarregandoSobreposto />}
      <table className="tabela">
        <thead>
          <tr>
            {visiveis.map((coluna, i) => (
              <th key={i} className={coluna.className} style={coluna.style}>
                {coluna.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {itens.length === 0 && !carregando && (
            <tr>
              <td colSpan={visiveis.length} className="tabela-vazia">
                {vazio}
              </td>
            </tr>
          )}
          {itens.map(linha)}
        </tbody>
      </table>
    </div>
  );
}
