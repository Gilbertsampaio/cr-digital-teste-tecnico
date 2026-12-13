import type { ReactNode } from 'react';

export interface OpcaoFiltro {
  valor: string;
  rotulo: string;
}

interface FiltroProps {
  rotulo: string;
  valor: string;
  opcoes: OpcaoFiltro[];
  onMudar: (valor: string) => void;
  // Texto da opção vazia (sem filtro)
  todos?: string;
}

// Filtro de lista em combobox com rótulo; a opção vazia remove o filtro
export function Filtro({ rotulo, valor, opcoes, onMudar, todos = 'Todos' }: FiltroProps) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-suave">
      {rotulo}
      <select className="controle min-w-36" value={valor} onChange={(e) => onMudar(e.target.value)}>
        <option value="">{todos}</option>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    </label>
  );
}

// Linha de filtros acima da lista
export function BarraFiltros({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-end gap-3">{children}</div>;
}
