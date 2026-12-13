import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { buscarPainelPlanta } from '../api/dashboard';
import { CabecalhoPagina } from '../componentes/CabecalhoPagina';
import { CardSecao } from '../componentes/CardSecao';
import { CarregandoPagina } from '../componentes/Carregando';
import { EstadoVazio } from '../componentes/EstadoVazio';
import { FalhaCarregamento } from '../componentes/FalhaCarregamento';
import { GraficoLinha } from '../componentes/GraficoLinha';
import { Indicador } from '../componentes/Indicador';
import { RodapeMetricas } from '../componentes/RodapeMetricas';
import { Selo, SeloStatus } from '../componentes/Selo';
import { Tabela } from '../componentes/Tabela';
import { useCarregarDados } from '../componentes/useCarregarDados';
import { usePlantas } from '../componentes/usePlantas';
import { formatarData, formatarDataCurta, formatarNumero, formatarPercentual } from '../formato';
import { SAUDE_OPERACIONAL, SEMAFORO, TENDENCIA } from '../status';

const JANELAS = [7, 10, 15, 30];
// Limites do OEE no cadastro de indicadores (maior é melhor): verde >= 85, amarelo >= 75
const REFERENCIAS_OEE = [
  { valor: 85, rotulo: 'Meta verde 85%' },
  { valor: 75, rotulo: 'Limite amarelo 75%' },
];

export function DashboardRedirecionar() {
  return <Navigate to="/dashboard/1" replace />;
}

// Painel de KPIs da planta: Delay, Speed Loss, Waste e OEE por snapshot, com semáforo e saúde operacional
export function Dashboard() {
  const { plantaId = '1' } = useParams();
  const [params, setParams] = useSearchParams();
  const dias = Number(params.get('dias')) || 10;
  const navegar = useNavigate();
  const plantas = usePlantas();
  const [selecionado, setSelecionado] = useState<number | null>(null);

  const { dados, erro, carregando, recarregar } = useCarregarDados(
    (sinal) => buscarPainelPlanta(plantaId, dias, sinal),
    'Não foi possível carregar o painel da planta.',
    [plantaId, dias],
  );

  const seletores = (
    <>
      <select
        className="controle"
        aria-label="Planta"
        value={plantaId}
        onChange={(e) => {
          setSelecionado(null);
          navegar(`/dashboard/${e.target.value}?dias=${dias}`);
        }}
      >
        {plantas.length === 0 && <option value={plantaId}>Planta {plantaId}</option>}
        {plantas.map((p) => (
          <option key={p.id} value={p.id}>
            {p.codigo} · {p.nome}
          </option>
        ))}
      </select>
      <select
        className="controle"
        aria-label="Janela"
        value={dias}
        onChange={(e) => {
          setSelecionado(null);
          setParams({ dias: e.target.value });
        }}
      >
        {JANELAS.map((d) => (
          <option key={d} value={d}>
            Últimos {d} snapshots
          </option>
        ))}
      </select>
    </>
  );

  if (erro && !dados) {
    return (
      <>
        <CabecalhoPagina titulo="Painel de KPIs" acoes={seletores} />
        <FalhaCarregamento mensagem={erro} onTentarNovamente={recarregar} />
      </>
    );
  }
  if (!dados) return <CarregandoPagina />;

  const { resumo, snapshots } = dados;
  const ultimo = snapshots[0];
  const detalhe = snapshots.find((s) => s.id === selecionado) ?? ultimo;
  const cronologico = [...snapshots].reverse();

  return (
    <div className={carregando ? 'opacity-60 transition-opacity' : ''}>
      <CabecalhoPagina
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            {dados.planta.nome}
            <Selo tom="neutro">{dados.planta.codigo}</Selo>
          </span>
        }
        descricao="Delay, Speed Loss, Waste e OEE por período apurado"
        acoes={seletores}
      />
      {erro && <FalhaCarregamento compacto mensagem={erro} onTentarNovamente={recarregar} />}

      {!resumo || !ultimo ? (
        <div className="card">
          <EstadoVazio titulo="Sem snapshots para esta planta" />
        </div>
      ) : (
        <>
          <div className="card mb-6 flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-suave">Saúde operacional da planta</p>
              <div className="mt-1.5">
                <SeloStatus mapa={SAUDE_OPERACIONAL} valor={resumo.saude_operacional} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <SeloStatus mapa={SEMAFORO} valor="VERDE">
                {resumo.semaforos.VERDE} verdes
              </SeloStatus>
              <SeloStatus mapa={SEMAFORO} valor="AMARELO">
                {resumo.semaforos.AMARELO} amarelos
              </SeloStatus>
              <SeloStatus mapa={SEMAFORO} valor="VERMELHO">
                {resumo.semaforos.VERMELHO} vermelhos
              </SeloStatus>
              <Selo tom="roxo">{resumo.overrides} overrides</Selo>
            </div>
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Indicador
              rotulo="OEE"
              valor={formatarPercentual(ultimo.oee)}
              detalhe={`Média ${formatarPercentual(resumo.medias.oee)}`}
              extra={<SeloStatus mapa={TENDENCIA} valor={ultimo.tendencia} />}
            />
            <Indicador
              rotulo="Delay"
              valor={formatarPercentual(ultimo.delay)}
              detalhe={`Média ${formatarPercentual(resumo.medias.delay)}`}
            />
            <Indicador
              rotulo="Speed Loss"
              valor={formatarPercentual(ultimo.speed_loss)}
              detalhe={`Média ${formatarPercentual(resumo.medias.speed_loss)}`}
            />
            <Indicador
              rotulo="Waste"
              valor={formatarPercentual(ultimo.waste)}
              detalhe={`Média ${formatarPercentual(resumo.medias.waste)}`}
            />
          </div>

          <div className="mb-6">
            <CardSecao titulo="Evolução do OEE" descricao={`Snapshot mais recente: ${formatarData(ultimo.periodo)}`}>
              <GraficoLinha
                descricao="OEE por período"
                pontos={cronologico.map((s) => ({
                  rotulo: formatarDataCurta(s.periodo),
                  valor: s.oee,
                }))}
                referencias={REFERENCIAS_OEE}
                formatar={(v) => `${formatarNumero(v, 0)}%`}
              />
            </CardSecao>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <CardSecao titulo="Snapshots" descricao="Clique em uma linha para ver as medições do período" semPadding>
              <Tabela
                itens={snapshots}
                colunas={[
                  'Período',
                  { titulo: 'Delay', className: 'num' },
                  { titulo: 'Speed Loss', className: 'num' },
                  { titulo: 'Waste', className: 'num' },
                  { titulo: 'OEE', className: 'num' },
                  'Tendência',
                ]}
                linha={(s) => (
                  <tr
                    key={s.id}
                    className={`tabela-linha-clicavel ${detalhe?.id === s.id ? 'bg-blue-50/60' : ''}`}
                    onClick={() => setSelecionado(s.id)}
                    aria-selected={detalhe?.id === s.id}
                  >
                    <td className="whitespace-nowrap">
                      {formatarData(s.periodo)}
                      {s.recalculado && <div className="text-xs text-suave">recalculado</div>}
                    </td>
                    <td className="num">{formatarNumero(s.delay)}</td>
                    <td className="num">{formatarNumero(s.speed_loss)}</td>
                    <td className="num">{formatarNumero(s.waste)}</td>
                    <td className="num font-semibold">{formatarNumero(s.oee)}</td>
                    <td>
                      <SeloStatus mapa={TENDENCIA} valor={s.tendencia} />
                    </td>
                  </tr>
                )}
              />
            </CardSecao>

            <CardSecao
              titulo={`Medições de ${detalhe ? formatarData(detalhe.periodo) : '—'}`}
              descricao="Realizado, override de contingência, meta do período e semáforo"
              semPadding
            >
              <Tabela
                itens={detalhe?.kpis ?? []}
                vazio="Nenhuma medição neste período."
                colunas={[
                  'KPI',
                  { titulo: 'Real', className: 'num' },
                  { titulo: 'Efetivo', className: 'num' },
                  { titulo: 'Meta', className: 'num' },
                  'Origem',
                  'Semáforo',
                ]}
                linha={(k) => (
                  <tr key={k.medicao_id}>
                    <td className="font-medium">{k.nome}</td>
                    <td className="num">{formatarNumero(k.real)}</td>
                    <td className="num font-semibold">
                      {formatarNumero(k.valor_efetivo)}
                      {k.override_valor !== null && <div className="text-xs font-normal text-suave">override</div>}
                    </td>
                    <td className="num">
                      {formatarNumero(k.meta)}
                      <div className="text-xs text-suave">{k.tipo_periodo}</div>
                    </td>
                    <td className="text-xs">{k.origem}</td>
                    <td>
                      <SeloStatus mapa={SEMAFORO} valor={k.semaforo} />
                    </td>
                  </tr>
                )}
              />
            </CardSecao>
          </div>
        </>
      )}
      <RodapeMetricas metricas={dados} />
    </div>
  );
}
