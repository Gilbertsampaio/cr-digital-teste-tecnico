import { useState, type ReactNode } from 'react';
import { numeroPositivo } from './numeroPositivo';
import { useAposPausa } from './useAposPausa';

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

interface FiltroNumeroProps {
  rotulo: string;
  valor: string;
  onMudar: (valor: string) => void;
  placeholder?: string;
}

// Filtro por número (ex.: PIAP): aplica só depois que a pessoa para de digitar; 0 ou vazio remove o filtro
export function FiltroNumero({ rotulo, valor, onMudar, placeholder = 'Nº' }: FiltroNumeroProps) {
  const [texto, setTexto] = useState(valor);
  const [valorExterno, setValorExterno] = useState(valor);
  // Filtro mudou por fora (Limpar filtros, voltar no navegador): o campo acompanha
  if (valor !== valorExterno) {
    setValorExterno(valor);
    setTexto(valor);
  }
  useAposPausa(texto, (atual) => {
    const normalizado = numeroPositivo(atual);
    if (normalizado !== valor) onMudar(normalizado);
  });

  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-suave">
      {rotulo}
      <input
        className="controle w-28"
        inputMode="numeric"
        placeholder={placeholder}
        value={texto}
        onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))}
      />
    </label>
  );
}
