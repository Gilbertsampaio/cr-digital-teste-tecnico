import { Link, useNavigate } from 'react-router-dom';
import { listarReunioes } from '../api/reunioes';
import { NIVEIS } from '../api/tipos';
import { Botao } from '../componentes/Botao';
import { CabecalhoPagina } from '../componentes/CabecalhoPagina';
import { CarregandoPagina } from '../componentes/Carregando';
import { FalhaCarregamento } from '../componentes/FalhaCarregamento';
import { BarraFiltros, Filtro } from '../componentes/Filtro';
import { PaginacaoCursor } from '../componentes/PaginacaoCursor';
import { RodapeMetricas } from '../componentes/RodapeMetricas';
import { Selo, SeloStatus } from '../componentes/Selo';
import { Tabela } from '../componentes/Tabela';
import { useCarregarDados } from '../componentes/useCarregarDados';
import { useFiltrosUrl } from '../componentes/useFiltrosUrl';
import { usePaginacaoCursor } from '../componentes/usePaginacaoCursor';
import { usePlantas } from '../componentes/usePlantas';
import { formatarData, formatarDuracao, formatarHora, proporcao } from '../formato';
import { DESCRICAO_NIVEL, STATUS_REUNIAO, STATUS_TEMPO } from '../status';

const FILTROS = ['plantaId', 'nivel', 'turno'] as const;
const POR_PAGINA = 20;

const TURNOS = [
  { valor: 'A', rotulo: 'A · manhã (6h-14h)' },
  { valor: 'B', rotulo: 'B · tarde (14h-22h)' },
  { valor: 'C', rotulo: 'C · noite (22h-6h)' },
];

// Lista dos rituais de rotina N1-N5 com presença, PIAPS e planos em aberto
export function Reunioes() {
  const navegar = useNavigate();
  const plantas = usePlantas();
  const { filtros, mudar, limpar, algumAtivo } = useFiltrosUrl(FILTROS);
  const paginacao = usePaginacaoCursor(JSON.stringify(filtros));

  const { dados, erro, carregando, recarregar } = useCarregarDados(
    (sinal) => listarReunioes({ ...filtros, limit: POR_PAGINA, cursor: paginacao.cursor }, sinal),
    'Não foi possível carregar as reuniões.',
    [filtros, paginacao.cursor],
  );

  return (
    <>
      <CabecalhoPagina titulo="Reuniões de rotina" descricao="Rituais N1 a N5 com presença, cronômetro e tratativas" />

      <BarraFiltros>
        <Filtro
          rotulo="Planta"
          valor={filtros.plantaId}
          onMudar={(v) => mudar('plantaId', v)}
          todos="Todas"
          opcoes={plantas.map((p) => ({
            valor: String(p.id),
            rotulo: `${p.codigo} · ${p.nome}`,
          }))}
        />
        <Filtro
          rotulo="Nível"
          valor={filtros.nivel}
          onMudar={(v) => mudar('nivel', v)}
          opcoes={NIVEIS.map((n) => ({
            valor: n,
            rotulo: `${n} · ${DESCRICAO_NIVEL[n]}`,
          }))}
        />
        <Filtro rotulo="Turno" valor={filtros.turno} onMudar={(v) => mudar('turno', v)} opcoes={TURNOS} />
        {algumAtivo && (
          <Botao variante="secundario" onClick={limpar}>
            Limpar filtros
          </Botao>
        )}
      </BarraFiltros>

      {erro && dados && <FalhaCarregamento compacto mensagem={erro} onTentarNovamente={recarregar} />}

      {erro && !dados ? (
        <FalhaCarregamento mensagem={erro} onTentarNovamente={recarregar} />
      ) : !dados ? (
        <CarregandoPagina />
      ) : (
        <div className="card overflow-hidden">
          <Tabela
            carregando={carregando}
            itens={dados.itens}
            vazio="Nenhuma reunião com esses filtros."
            colunas={[
              '#',
              'Data',
              'Planta',
              'Nível',
              'Horário',
              { titulo: 'Cronômetro', className: 'num' },
              { titulo: 'Presença', className: 'num' },
              { titulo: 'PIAPS', className: 'num' },
              { titulo: 'Planos abertos', className: 'num' },
              'Status',
            ]}
            linha={(r) => (
              <tr key={r.id} className="tabela-linha-clicavel" onClick={() => navegar(`/reunioes/${r.id}`)}>
                <td>
                  <Link
                    to={`/reunioes/${r.id}`}
                    className="font-medium text-primaria hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {r.id}
                  </Link>
                </td>
                <td className="whitespace-nowrap">
                  {formatarData(r.data_reuniao)}
                  <div className="text-xs text-suave">{r.dia_semana}</div>
                </td>
                <td>{r.planta_nome}</td>
                <td>
                  <Selo tom="azul" titulo={DESCRICAO_NIVEL[r.nivel]}>
                    {r.nivel}
                  </Selo>
                </td>
                <td className="whitespace-nowrap">
                  {formatarHora(r.inicio)}–{formatarHora(r.fim)}
                </td>
                <td className="num">
                  {formatarDuracao(r.campo_timer_segundos)}
                  <div className="mt-1">
                    <SeloStatus mapa={STATUS_TEMPO} valor={r.status_tempo} />
                  </div>
                </td>
                <td className="num">
                  {r.total_presentes}/{r.total_participantes}
                  <div className="text-xs text-suave">{proporcao(r.total_presentes, r.total_participantes)}</div>
                </td>
                <td className="num">{r.total_piaps}</td>
                <td className="num">{r.total_planos_abertos}</td>
                <td>
                  <SeloStatus mapa={STATUS_REUNIAO} valor={r.status} />
                </td>
              </tr>
            )}
          />
          <PaginacaoCursor
            pagina={paginacao.pagina}
            temAnterior={paginacao.temAnterior}
            temProxima={dados.proximo_cursor !== null}
            onAnterior={paginacao.voltar}
            onProxima={() => paginacao.avancar(dados.proximo_cursor)}
            carregando={carregando}
          />
        </div>
      )}
      <RodapeMetricas metricas={dados} />
    </>
  );
}
