import type { Semaforo } from '../api/tipos';
import { formatarNumero } from '../formato';
import { SEMAFORO } from '../status';
import { SeloStatus } from './Selo';
import { Tabela } from './Tabela';

export interface MedicaoLinha {
  id: number;
  nome: string;
  unidade?: string;
  real: number;
  acumulado?: number;
  override_valor: number | null;
  valor_efetivo: number;
  meta: number;
  tipo_periodo: string;
  origem: string;
  semaforo: Semaforo;
}

interface TabelaMedicoesProps {
  itens: MedicaoLinha[];
  vazio: string;
  // Colunas extras do resumo da reunião: override e acumulado em colunas próprias
  completa?: boolean;
}

// Medições de KPI (resumo da reunião e painel da planta): realizado, efetivo, meta do período e semáforo
export function TabelaMedicoes({ itens, vazio, completa = false }: TabelaMedicoesProps) {
  return (
    <Tabela
      itens={itens}
      vazio={vazio}
      colunas={[
        'KPI',
        { titulo: 'Realizado', className: 'num' },
        ...(completa ? [{ titulo: 'Override', className: 'num' }] : []),
        { titulo: 'Efetivo', className: 'num' },
        ...(completa ? [{ titulo: 'Acumulado', className: 'num' }] : []),
        { titulo: 'Meta', className: 'num' },
        'Origem',
        'Semáforo',
      ]}
      linha={(m) => (
        <tr key={m.id}>
          <td className="font-medium">{m.nome}</td>
          <td className="num">{formatarNumero(m.real)}</td>
          {completa && <td className="num">{m.override_valor === null ? '—' : formatarNumero(m.override_valor)}</td>}
          <td className="num font-semibold">
            {formatarNumero(m.valor_efetivo)} {m.unidade}
            {!completa && m.override_valor !== null && <div className="text-xs font-normal text-suave">override</div>}
          </td>
          {completa && <td className="num">{m.acumulado === undefined ? '—' : formatarNumero(m.acumulado)}</td>}
          <td className="num">
            {formatarNumero(m.meta)}
            <div className="text-xs text-suave">{m.tipo_periodo}</div>
          </td>
          <td className="text-xs">{m.origem}</td>
          <td>
            <SeloStatus mapa={SEMAFORO} valor={m.semaforo} />
          </td>
        </tr>
      )}
    />
  );
}
