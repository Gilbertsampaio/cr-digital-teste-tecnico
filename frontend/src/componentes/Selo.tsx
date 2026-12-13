import type { ReactNode } from 'react';
import type { MapaStatus } from '../status';

// Tons dos selos (classes .selo-* do global.css). bom/alerta/serio/critico são cores de status
export type TomSelo = 'neutro' | 'azul' | 'roxo' | 'bom' | 'alerta' | 'serio' | 'critico';

// Ícone por tom de status: a forma diferencia o estado mesmo sem cor (daltonismo, impressão)
const ICONES: Partial<Record<TomSelo, ReactNode>> = {
  bom: <circle cx="4" cy="4" r="4" />,
  alerta: <path d="M4 0 8 8H0z" />,
  serio: <path d="M4 0 8 4 4 8 0 4z" />,
  critico: <rect width="8" height="8" rx="1" />,
};

interface SeloProps {
  tom: TomSelo;
  children: ReactNode;
  titulo?: string;
}

// Selo pequeno e arredondado com o status de um item
export function Selo({ tom, children, titulo }: SeloProps) {
  const icone = ICONES[tom];
  return (
    <span className={`selo selo-${tom}`} title={titulo}>
      {icone && (
        <svg className="selo-icone" viewBox="0 0 8 8" fill="currentColor" aria-hidden="true">
          {icone}
        </svg>
      )}
      {children}
    </span>
  );
}

interface SeloStatusProps<K extends string> {
  mapa: MapaStatus<K>;
  valor: K | string | null | undefined;
  children?: ReactNode;
}

// Selo com rótulo e tom tirados de um mapa de status.ts; valor desconhecido aparece cru, em neutro
export function SeloStatus<K extends string>({ mapa, valor, children }: SeloStatusProps<K>) {
  if (!valor) return <Selo tom="neutro">—</Selo>;
  const info = (mapa as Record<string, { rotulo: string; tom: TomSelo } | undefined>)[valor];
  if (!info) return <Selo tom="neutro">{children ?? valor}</Selo>;
  return <Selo tom={info.tom}>{children ?? info.rotulo}</Selo>;
}
