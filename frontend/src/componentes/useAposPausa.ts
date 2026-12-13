import { useEffect, useRef } from 'react';

// Chama aoAplicar com o valor só depois que a pessoa para de digitar (padrão: 400 ms)
export function useAposPausa(valor: string, aoAplicar: (valor: string) => void, atrasoMs = 400) {
  const ultimo = useRef(aoAplicar);
  useEffect(() => {
    ultimo.current = aoAplicar;
  });

  useEffect(() => {
    const id = window.setTimeout(() => ultimo.current(valor), atrasoMs);
    return () => window.clearTimeout(id);
  }, [valor, atrasoMs]);
}
