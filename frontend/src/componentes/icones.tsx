import type { ReactNode } from 'react';

// Ícones de traço (24x24) usados no menu e nos botões do painel
function Icone({ children, tamanho = 18 }: { children: ReactNode; tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function IconeReunioes() {
  return (
    <Icone>
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </Icone>
  );
}

export function IconePainel() {
  return (
    <Icone>
      <path d="M3 3v18h18" />
      <path d="m7 15 4-4 3 3 5-6" />
    </Icone>
  );
}

export function IconePiaps() {
  return (
    <Icone>
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </Icone>
  );
}

export function IconeEscalonamentos() {
  return (
    <Icone>
      <path d="M6 20V14M12 20V9M18 20V4" />
      <path d="m15 7 3-3 3 3" />
    </Icone>
  );
}

export function IconeMenu() {
  return (
    <Icone tamanho={22}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </Icone>
  );
}

export function IconeFechar() {
  return (
    <Icone tamanho={22}>
      <path d="M18 6 6 18M6 6l12 12" />
    </Icone>
  );
}

export function IconeAnterior() {
  return (
    <Icone>
      <path d="m15 18-6-6 6-6" />
    </Icone>
  );
}

export function IconeProxima() {
  return (
    <Icone>
      <path d="m9 18 6-6-6-6" />
    </Icone>
  );
}
