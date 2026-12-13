import type { ReactNode } from 'react';

export function EstadoVazio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="font-medium">{titulo}</p>
      {children && <p className="mt-1 text-sm text-suave">{children}</p>}
    </div>
  );
}
