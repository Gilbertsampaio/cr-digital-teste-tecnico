import type { Metricas } from '../api/cliente-http';

// Tempo de resposta e número de consultas SQL que a API informa (prova da otimização na própria tela)
export function RodapeMetricas({ metricas }: { metricas: Metricas | null | undefined }) {
  if (!metricas) return null;
  return (
    <p className="mt-4 text-right text-xs text-suave">
      API respondeu em {metricas.tempo_ms} ms com {metricas.consultas_sql}{' '}
      {metricas.consultas_sql === 1 ? 'consulta SQL' : 'consultas SQL'}
    </p>
  );
}
