import type { Escalonamento } from '../api/tipos';
import { formatarDataHora } from '../formato';
import { Selo } from './Selo';

// Cadeia de subida N1 -> N5 de uma anomalia, na ordem em que aconteceu
export function CadeiaEscalonamento({ escalonamentos }: { escalonamentos: Escalonamento[] }) {
  const primeiro = escalonamentos[0];
  if (!primeiro) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="Cadeia de escalonamento">
      <span className="mr-1 font-semibold uppercase text-suave">Escalonamento</span>
      <Selo tom="neutro">{primeiro.nivel_origem}</Selo>
      {escalonamentos.map((e) => (
        <span key={e.id} className="flex items-center gap-1.5" title={`${e.motivo} (${formatarDataHora(e.criado_em)})`}>
          <span className="text-suave" aria-hidden="true">
            →
          </span>
          <Selo tom="azul">{e.nivel_destino}</Selo>
        </span>
      ))}
    </div>
  );
}
