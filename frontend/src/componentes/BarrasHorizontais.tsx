export interface Barra {
  rotulo: string;
  valor: number;
  detalhe?: string;
}

interface BarrasHorizontaisProps {
  barras: Barra[];
  formatar: (valor: number) => string;
}

// Barras finas de uma só cor (magnitude), rotuladas diretamente; usadas no cronômetro por pilar
export function BarrasHorizontais({ barras, formatar }: BarrasHorizontaisProps) {
  const maximo = Math.max(...barras.map((b) => b.valor), 1);
  return (
    <ul className="space-y-3">
      {barras.map((b) => (
        <li key={b.rotulo} title={b.detalhe}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">{b.rotulo}</span>
            <span className="tabular-nums text-suave">{formatar(b.valor)}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full"
              style={{
                width: `${(b.valor / maximo) * 100}%`,
                background: 'var(--cor-serie)',
              }}
            />
          </div>
          {b.detalhe && <p className="mt-1 text-xs text-suave">{b.detalhe}</p>}
        </li>
      ))}
    </ul>
  );
}
