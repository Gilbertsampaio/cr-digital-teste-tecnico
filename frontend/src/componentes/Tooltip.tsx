import type { ReactNode } from 'react';

interface TooltipProps {
  // Texto vazio desliga o balão (ex.: menu aberto, em que o rótulo já aparece)
  texto: string;
  posicao?: 'top' | 'right';
  children: ReactNode;
}

// Balão de ajuda no passar do mouse e no foco do teclado (no lugar do atributo title)
export function Tooltip({ texto, posicao = 'top', children }: TooltipProps) {
  if (!texto) return <>{children}</>;
  return (
    <span className={`tooltip tooltip-${posicao}`} data-texto={texto}>
      {children}
    </span>
  );
}
