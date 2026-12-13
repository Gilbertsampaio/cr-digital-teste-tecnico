import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlvoCabecalhoContexto } from './alvoCabecalho';

interface CabecalhoPaginaProps {
  titulo: ReactNode;
  descricao?: ReactNode;
  // Botões e filtros da página, à direita do título
  acoes?: ReactNode;
  // Link de volta (ex.: do resumo para a lista)
  voltar?: ReactNode;
}

// Título da página desenhado no cabeçalho fixo do painel (no celular, no topo da área que rola)
export function CabecalhoPagina({ titulo, descricao, acoes, voltar }: CabecalhoPaginaProps) {
  const alvo = useContext(AlvoCabecalhoContexto);
  if (!alvo) return null;

  return createPortal(
    <div className="cabecalho-pagina">
      <div className="cabecalho-pagina-texto">
        {voltar && <div className="cabecalho-pagina-voltar">{voltar}</div>}
        <div className="cabecalho-pagina-titulo">
          <h1>{titulo}</h1>
        </div>
        {descricao && <p>{descricao}</p>}
      </div>
      {acoes && <div className="cabecalho-pagina-acoes">{acoes}</div>}
    </div>,
    alvo,
  );
}
