import { useMemo, useState } from 'react';
import { escalaRedonda } from './escalaGrafico';

export interface PontoSerie {
  rotulo: string;
  // Linha extra no tooltip (ex.: qual snapshot, quando há vários no mesmo dia)
  detalhe?: string;
  valor: number;
}

interface FaixaReferencia {
  valor: number;
  rotulo: string;
}

interface GraficoLinhaProps {
  pontos: PontoSerie[];
  // Linhas horizontais de referência (ex.: limites verde/amarelo do OEE)
  referencias?: FaixaReferencia[];
  formatar: (valor: number) => string;
  altura?: number;
  descricao: string;
}

const LARGURA = 1000;
const PASSOS_GRADE = 4;

const MARGEM = { topo: 16, direita: 130, base: 28, esquerda: 48 };

// Série única ao longo do tempo: linha de 2px, marcadores de 8px, grade discreta e tooltip no hover.
// Uma série só: sem legenda; a tabela da tela é a visão acessível dos mesmos dados.
export function GraficoLinha({ pontos, referencias = [], formatar, altura = 220, descricao }: GraficoLinhaProps) {
  const [ativo, setAtivo] = useState<number | null>(null);

  const geo = useMemo(() => {
    const valores = [...pontos.map((p) => p.valor), ...referencias.map((r) => r.valor)];
    const { minimo, maximo, passo } = escalaRedonda(valores, PASSOS_GRADE);
    const larguraUtil = LARGURA - MARGEM.esquerda - MARGEM.direita;
    const alturaUtil = altura - MARGEM.topo - MARGEM.base;
    const x = (i: number) =>
      MARGEM.esquerda + (pontos.length === 1 ? larguraUtil / 2 : (i / (pontos.length - 1)) * larguraUtil);
    const y = (v: number) => MARGEM.topo + (1 - (v - minimo) / (maximo - minimo || 1)) * alturaUtil;
    const primeira = Math.ceil(minimo / passo) * passo;
    const grade = Array.from({ length: Math.floor((maximo - primeira) / passo) + 1 }, (_, i) => primeira + i * passo);
    return { x, y, grade, larguraUtil };
  }, [pontos, referencias, altura]);

  if (pontos.length === 0) return null;
  const caminho = pontos.map((p, i) => `${i === 0 ? 'M' : 'L'}${geo.x(i)},${geo.y(p.valor)}`).join(' ');
  const pontoAtivo = ativo !== null ? pontos[ativo] : undefined;
  const faixa = geo.larguraUtil / Math.max(pontos.length, 1);

  return (
    <figure className="relative" aria-label={descricao}>
      <svg viewBox={`0 0 ${LARGURA} ${altura}`} className="h-auto w-full" role="img" aria-label={descricao}>
        {geo.grade.map((v) => (
          <g key={v}>
            <line
              x1={MARGEM.esquerda}
              x2={LARGURA - MARGEM.direita}
              y1={geo.y(v)}
              y2={geo.y(v)}
              stroke="var(--cor-grade)"
            />
            <text x={MARGEM.esquerda - 8} y={geo.y(v) + 4} textAnchor="end" fontSize="11" fill="var(--cor-texto-suave)">
              {formatar(v)}
            </text>
          </g>
        ))}
        {referencias.map((r) => (
          <g key={r.rotulo}>
            <line
              x1={MARGEM.esquerda}
              x2={LARGURA - MARGEM.direita}
              y1={geo.y(r.valor)}
              y2={geo.y(r.valor)}
              stroke="var(--cor-eixo)"
              strokeDasharray="4 4"
            />
            <text
              x={LARGURA - MARGEM.direita + 8}
              y={geo.y(r.valor) + 4}
              textAnchor="start"
              fontSize="11"
              fill="var(--cor-texto-suave)"
            >
              {r.rotulo}
            </text>
          </g>
        ))}
        {ativo !== null && (
          <line
            x1={geo.x(ativo)}
            x2={geo.x(ativo)}
            y1={MARGEM.topo}
            y2={altura - MARGEM.base}
            stroke="var(--cor-eixo)"
          />
        )}
        <path d={caminho} fill="none" stroke="var(--cor-serie)" strokeWidth="2" strokeLinejoin="round" />
        {pontos.map((p, i) => (
          <g key={p.rotulo + i}>
            <circle
              cx={geo.x(i)}
              cy={geo.y(p.valor)}
              r={ativo === i ? 5 : 4}
              fill="var(--cor-serie)"
              stroke="var(--cor-superficie)"
              strokeWidth="2"
            />
            {/* Rótulo do eixo só quando muda (vários snapshots no mesmo dia mostram a data uma vez) */}
            {p.rotulo !== pontos[i - 1]?.rotulo && (
              <text x={geo.x(i)} y={altura - 8} textAnchor="middle" fontSize="11" fill="var(--cor-texto-suave)">
                {p.rotulo}
              </text>
            )}
            {/* Área de captura maior que o marcador */}
            <rect
              x={geo.x(i) - faixa / 2}
              y={MARGEM.topo}
              width={faixa}
              height={altura - MARGEM.topo - MARGEM.base}
              fill="transparent"
              onMouseEnter={() => setAtivo(i)}
              onMouseLeave={() => setAtivo(null)}
            />
          </g>
        ))}
      </svg>
      {pontoAtivo && ativo !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-md border border-borda bg-white px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: `${(geo.x(ativo) / LARGURA) * 100}%`, top: 0 }}
        >
          <div className="text-suave">
            {pontoAtivo.rotulo}
            {pontoAtivo.detalhe && ` · ${pontoAtivo.detalhe}`}
          </div>
          <div className="font-semibold tabular-nums">{formatar(pontoAtivo.valor)}</div>
        </div>
      )}
    </figure>
  );
}
