import type { Escalonamento } from '../api/tipos';
import { formatarDataHora } from '../formato';
import { Selo } from './Selo';
import { Tooltip } from './Tooltip';

// Cadeia de subida N1 -> N5 de uma anomalia, na ordem em que aconteceu
export function CadeiaEscalonamento({ escalonamentos }: { escalonamentos: Escalonamento[] }) {
  const primeiro = escalonamentos[0];
  if (!primeiro) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="Cadeia de escalonamento">
      <span className="mr-1 font-semibold uppercase text-suave">Escalonamento</span>
      <Selo tom="neutro">{primeiro.nivel_origem}</Selo>
      {escalonamentos.map((e) => (
        <span key={e.id} className="flex items-center gap-1.5">
          <span className="text-suave" aria-hidden="true">
            →
          </span>
          {/* Motivo e data no foco do teclado e no toque, não só no passar do mouse */}
          <Tooltip texto={`${e.motivo} (${formatarDataHora(e.criado_em)})`}>
            <span tabIndex={0} className="rounded-full focus-visible:outline-2 focus-visible:outline-primaria">
              <Selo tom="azul">{e.nivel_destino}</Selo>
            </span>
          </Tooltip>
        </span>
      ))}
    </div>
  );
}
