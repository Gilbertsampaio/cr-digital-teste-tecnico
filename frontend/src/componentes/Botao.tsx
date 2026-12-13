import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'primario' | 'secundario';
  icone?: ReactNode;
}

export function Botao({ variante = 'primario', icone, children, className, type = 'button', ...resto }: BotaoProps) {
  return (
    <button type={type} className={`botao botao-${variante} ${className ?? ''}`} {...resto}>
      {icone}
      {children}
    </button>
  );
}
