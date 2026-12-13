import { useEffect, useState } from 'react';
import { listarPlantas, type Planta } from '../api/referencias';

let cache: Promise<Planta[]> | null = null;

// Plantas para filtros e seletores: uma busca só por sessão do navegador
export function usePlantas() {
  const [plantas, setPlantas] = useState<Planta[]>([]);
  useEffect(() => {
    let ativo = true;
    cache ??= listarPlantas().catch((falha) => {
      cache = null;
      throw falha;
    });
    cache.then((lista) => ativo && setPlantas(lista)).catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, []);
  return plantas;
}
