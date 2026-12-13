import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarPiaps } from '../api/piaps';
import { Botao } from '../componentes/Botao';
import { CabecalhoPagina } from '../componentes/CabecalhoPagina';
import { CadeiaEscalonamento } from '../componentes/CadeiaEscalonamento';
import { CarregandoPagina } from '../componentes/Carregando';
import { FalhaCarregamento } from '../componentes/FalhaCarregamento';
import { BarraFiltros, Filtro } from '../componentes/Filtro';
import { ListaComentarios } from '../componentes/ListaComentarios';
import { PaginacaoCursor } from '../componentes/PaginacaoCursor';
import { RodapeMetricas } from '../componentes/RodapeMetricas';
import { Selo, SeloStatus } from '../componentes/Selo';
import { Tabela } from '../componentes/Tabela';
import { useCarregarDados } from '../componentes/useCarregarDados';
import { useFiltrosUrl } from '../componentes/useFiltrosUrl';
import { usePaginacaoCursor } from '../componentes/usePaginacaoCursor';
import { usePlantas } from '../componentes/usePlantas';
import { formatarDataHora } from '../formato';
import { PRIORIDADE_PIAP, STATUS_PIAP } from '../status';

const FILTROS = ['status', 'top3', 'plantaId'] as const;
const POR_PAGINA = 20;

// Triagem de anomalias: prioridade, marcadores (Top 3, Go & See, suporte), escalonamento e comentários
export function Piaps() {
  const plantas = usePlantas();
  const { filtros, mudar, limpar, algumAtivo } = useFiltrosUrl(FILTROS);
  const paginacao = usePaginacaoCursor(JSON.stringify(filtros));
  const [aberto, setAberto] = useState<number | null>(null);

  const { dados, erro, carregando, recarregar } = useCarregarDados(
    (sinal) => listarPiaps({ ...filtros, limit: POR_PAGINA, cursor: paginacao.cursor }, sinal),
    'Não foi possível carregar os PIAPS.',
    [filtros, paginacao.cursor],
  );

  return (
    <>
      <CabecalhoPagina
        titulo="PIAPS"
        descricao="Problemas, impacto, ação imediata e escalonamento das anomalias de turno"
      />

      <BarraFiltros>
        <Filtro
          rotulo="Status"
          valor={filtros.status}
          onMudar={(v) => mudar('status', v)}
          opcoes={Object.entries(STATUS_PIAP).map(([valor, info]) => ({
            valor,
            rotulo: info.rotulo,
          }))}
        />
        <Filtro
          rotulo="Top 3"
          valor={filtros.top3}
          onMudar={(v) => mudar('top3', v)}
          opcoes={[
            { valor: 'true', rotulo: 'Somente Top 3' },
            { valor: 'false', rotulo: 'Fora do Top 3' },
          ]}
        />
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
            vazio="Nenhum PIAP com esses filtros."
            colunas={['#', 'Problema', 'Autor', 'Prioridade', 'Marcadores', 'Nível', 'Status', '']}
            linha={(p) => (
              <Fragment key={p.id}>
                <tr className="tabela-linha-clicavel" onClick={() => setAberto(aberto === p.id ? null : p.id)}>
                  <td className="font-medium">{p.id}</td>
                  <td className="max-w-md">
                    {p.problema}
                    <div className="text-xs text-suave">
                      {formatarDataHora(p.criado_em)} ·{' '}
                      <Link
                        to={`/reunioes/${p.reuniao_id}`}
                        className="text-primaria hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        reunião #{p.reuniao_id}
                      </Link>
                    </div>
                  </td>
                  <td>
                    {p.criado_por?.nome ?? '—'}
                    <div className="text-xs text-suave">{p.criado_por?.cargo}</div>
                  </td>
                  <td>
                    <SeloStatus mapa={PRIORIDADE_PIAP} valor={p.prioridade} />
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {p.top3 && <Selo tom="critico">Top 3</Selo>}
                      {p.go_and_see && <Selo tom="roxo">Go &amp; See</Selo>}
                      {p.suporte_solicitado && <Selo tom="azul">Suporte</Selo>}
                      {!p.top3 && !p.go_and_see && !p.suporte_solicitado && <span className="text-suave">—</span>}
                    </div>
                  </td>
                  <td>
                    <Selo tom="azul">{p.nivel_atual}</Selo>
                  </td>
                  <td>
                    <SeloStatus mapa={STATUS_PIAP} valor={p.status} />
                  </td>
                  <td>
                    {/* Botão para teclado e leitor de tela; o clique na linha é só um atalho */}
                    <button
                      type="button"
                      className="botao-icone"
                      aria-expanded={aberto === p.id}
                      aria-controls={`piap-detalhe-${p.id}`}
                      aria-label={`Detalhes do PIAP ${p.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setAberto(aberto === p.id ? null : p.id);
                      }}
                    >
                      <span aria-hidden="true">{aberto === p.id ? '▴' : '▾'}</span>
                    </button>
                  </td>
                </tr>
                {aberto === p.id && (
                  <tr id={`piap-detalhe-${p.id}`}>
                    <td colSpan={8} className="bg-slate-50">
                      <div className="grid gap-4 py-2 text-sm md:grid-cols-2">
                        <div className="space-y-2">
                          <p>
                            <span className="font-semibold">Impacto: </span>
                            {p.impacto}
                          </p>
                          <p>
                            <span className="font-semibold">Ação imediata: </span>
                            {p.acao_imediata}
                          </p>
                          {p.escalonamentos.length > 0 ? (
                            <CadeiaEscalonamento escalonamentos={p.escalonamentos} />
                          ) : (
                            <p className="text-suave">Sem escalonamento: tratado no nível de origem.</p>
                          )}
                        </div>
                        <div>
                          <p className="mb-2 font-semibold">Comentários recentes</p>
                          {p.comentarios.length > 0 ? (
                            <ListaComentarios comentarios={p.comentarios} compacta />
                          ) : (
                            <p className="text-suave">Nenhum comentário.</p>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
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
