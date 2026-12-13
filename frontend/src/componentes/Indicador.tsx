import type { ReactNode } from 'react';

interface IndicadorProps {
  rotulo: string;
  valor: ReactNode;
  // Linha menor abaixo do número
  detalhe?: ReactNode;
  // Selo ou ícone no canto
  extra?: ReactNode;
}

// Número de destaque com rótulo, em cartão (stat tile)
export function Indicador({ rotulo, valor, detalhe, extra }: IndicadorProps) {
  return (
    <div className="indicador">
      <div className="indicador-topo">
        <span className="indicador-rotulo">{rotulo}</span>
        {extra}
      </div>
      <strong className="indicador-valor">{valor}</strong>
      {detalhe && <span className="indicador-detalhe">{detalhe}</span>}
    </div>
  );
}
