import { Link, useParams } from 'react-router-dom';
import { buscarResumoReuniao } from '../api/reunioes';
import { BarrasHorizontais } from '../componentes/BarrasHorizontais';
import { CabecalhoPagina } from '../componentes/CabecalhoPagina';
import { CardSecao } from '../componentes/CardSecao';
import { CarregandoPagina } from '../componentes/Carregando';
import { EstadoVazio } from '../componentes/EstadoVazio';
import { FalhaCarregamento } from '../componentes/FalhaCarregamento';
import { Indicador } from '../componentes/Indicador';
import { RodapeMetricas } from '../componentes/RodapeMetricas';
import { ListaComentarios } from '../componentes/ListaComentarios';
import { CadeiaEscalonamento } from '../componentes/CadeiaEscalonamento';
import { Selo, SeloStatus } from '../componentes/Selo';
import { Tabela } from '../componentes/Tabela';
import { useCarregarDados } from '../componentes/useCarregarDados';
import {
  formatarData,
  formatarDataHora,
  formatarDuracao,
  formatarHora,
  formatarNumero,
  plural,
  proporcao,
} from '../formato';
import { DESCRICAO_NIVEL, SEMAFORO, STATUS_PIAP, STATUS_PLANO, STATUS_REUNIAO, STATUS_TEMPO } from '../status';

// Síntese completa do ritual: presença, pilares, indicadores, planos, PIAPS e comentários
export function ResumoReuniao() {
  const { id = '' } = useParams();
  const { dados, erro, recarregar } = useCarregarDados(
    (sinal) => buscarResumoReuniao(id, sinal),
    'Não foi possível carregar o resumo da reunião.',
    [id],
  );

  const voltar = (
    <Link to="/reunioes" className="text-primaria hover:underline">
      ← Reuniões
    </Link>
  );

  if (erro) {
    return (
      <>
        <CabecalhoPagina titulo={`Reunião #${id}`} voltar={voltar} />
        <FalhaCarregamento mensagem={erro} onTentarNovamente={recarregar} />
      </>
    );
  }
  if (!dados) return <CarregandoPagina />;

  const { reuniao: r, presenca } = dados;
  const planta = r.planta ? `${r.planta.nome} (${r.planta.codigo})` : `Unidade #${r.planta_id}`;

  return (
    <>
      <CabecalhoPagina
        voltar={voltar}
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            Reunião #{r.id}
            <Selo tom="azul">{r.nivel}</Selo>
            <SeloStatus mapa={STATUS_REUNIAO} valor={r.status} />
          </span>
        }
        descricao={`${planta} · ${formatarData(r.data_reuniao)} (${r.dia_semana}) · ${formatarHora(r.inicio)}–${formatarHora(r.fim)} · ${DESCRICAO_NIVEL[r.nivel] ?? ''}`}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Indicador
          rotulo="Presença"
          valor={`${presenca.presentes}/${presenca.total}`}
          detalhe={`${proporcao(presenca.presentes, presenca.total)} dos convocados`}
        />
        <Indicador
          rotulo="Cronômetro"
          valor={formatarDuracao(r.campo_timer_segundos)}
          detalhe={`Pilares somam ${formatarDuracao(dados.tempo_total_pilares_segundos)}`}
          extra={<SeloStatus mapa={STATUS_TEMPO} valor={r.status_tempo} />}
        />
        <Indicador
          rotulo="PIAPS"
          valor={dados.piaps.length}
          detalhe={`${dados.piaps.filter((p) => p.top3).length} no Top 3`}
        />
        <Indicador
          rotulo="Planos de ação"
          valor={dados.planos_acao.length}
          detalhe={`${dados.planos_acao.filter((p) => !p.concluido).length} em aberto`}
        />
      </div>

      {r.resumo_texto && (
        <div className="card mb-6 px-5 py-4 text-sm leading-relaxed">
          <span className="mr-2 font-semibold">Síntese:</span>
          {r.resumo_texto}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <CardSecao titulo="Cronômetro por pilar" descricao="Tempo dedicado a cada pilar, na ordem da pauta">
            {dados.pilares.length === 0 ? (
              <EstadoVazio titulo="Sem pilares registrados" />
            ) : (
              <BarrasHorizontais
                formatar={formatarDuracao}
                barras={dados.pilares.map((p) => ({
                  rotulo: `${p.ordem}. ${p.descricao}`,
                  valor: p.timer_segundos,
                  detalhe: p.observacao,
                }))}
              />
            )}
          </CardSecao>
        </div>

        <div className="lg:col-span-3">
          <CardSecao
            titulo="Lista de presença"
            descricao={`${plural(presenca.presentes, 'presente')}, ${plural(presenca.ausentes, 'ausente')}`}
            semPadding
          >
            <Tabela
              itens={dados.participantes}
              vazio="Sem lista de presença."
              colunas={['Participante', 'Cargo', 'Papel', 'Presença']}
              linha={(p) => (
                <tr key={p.pessoa_id}>
                  <td>
                    <div className="font-medium">{p.nome}</div>
                    <div className="text-xs text-suave">{p.email ?? '—'}</div>
                  </td>
                  <td>{p.cargo ?? '—'}</td>
                  <td>{p.papel}</td>
                  <td>{p.presente ? <Selo tom="bom">Presente</Selo> : <Selo tom="neutro">Ausente</Selo>}</td>
                </tr>
              )}
            />
          </CardSecao>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        <CardSecao
          titulo="Indicadores apurados"
          descricao="Valor efetivo considera o override de contingência, quando houver"
          semPadding
        >
          <Tabela
            itens={dados.indicadores}
            vazio="Nenhum indicador apurado nesta reunião."
            colunas={[
              'KPI',
              { titulo: 'Realizado', className: 'num' },
              { titulo: 'Override', className: 'num' },
              { titulo: 'Efetivo', className: 'num' },
              { titulo: 'Acumulado', className: 'num' },
              { titulo: 'Meta', className: 'num' },
              'Origem',
              'Semáforo',
            ]}
            linha={(i) => (
              <tr key={i.id}>
                <td className="font-medium">{i.nome}</td>
                <td className="num">{formatarNumero(i.real)}</td>
                <td className="num">{i.override_valor === null ? '—' : formatarNumero(i.override_valor)}</td>
                <td className="num font-semibold">
                  {formatarNumero(i.valor_efetivo)} {i.unidade}
                </td>
                <td className="num">{formatarNumero(i.acumulado)}</td>
                <td className="num">
                  {formatarNumero(i.meta)}
                  <div className="text-xs text-suave">{i.tipo_periodo}</div>
                </td>
                <td className="text-xs">{i.origem}</td>
                <td>
                  <SeloStatus mapa={SEMAFORO} valor={i.semaforo} />
                </td>
              </tr>
            )}
          />
        </CardSecao>

        <CardSecao titulo="Planos de ação" semPadding>
          <Tabela
            itens={dados.planos_acao}
            vazio="Nenhum plano de ação nesta reunião."
            colunas={['Ação', 'Dono', 'Prazo', 'Status', 'Prazo (semáforo)']}
            linha={(p) => (
              <tr key={p.id}>
                <td className="max-w-md">
                  {p.descricao}
                  {p.comentarios.length > 0 && <ListaComentarios comentarios={p.comentarios} compacta />}
                </td>
                <td>
                  {p.dono?.nome ?? '—'}
                  <div className="text-xs text-suave">{p.dono?.cargo}</div>
                </td>
                <td className="whitespace-nowrap">{formatarData(p.prazo)}</td>
                <td>
                  <SeloStatus mapa={STATUS_PLANO} valor={p.status} />
                </td>
                <td>
                  <SeloStatus mapa={SEMAFORO} valor={p.semaforo} />
                </td>
              </tr>
            )}
          />
        </CardSecao>

        <CardSecao titulo="Anomalias (PIAPS)" descricao="Problema, impacto, ação imediata e cadeia de escalonamento">
          {dados.piaps.length === 0 ? (
            <EstadoVazio titulo="Nenhuma anomalia registrada" />
          ) : (
            <ul className="divide-y divide-borda">
              {dados.piaps.map((p) => (
                <li key={p.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="font-semibold">PIAP #{p.id}</span>
                    <SeloStatus mapa={STATUS_PIAP} valor={p.status} />
                    {p.top3 && <Selo tom="critico">Top 3</Selo>}
                    {p.go_and_see && <Selo tom="roxo">Go &amp; See</Selo>}
                    {p.suporte_solicitado && <Selo tom="azul">Suporte solicitado</Selo>}
                    <span className="text-xs text-suave">{formatarDataHora(p.criado_em)}</span>
                  </div>
                  <dl className="grid gap-2 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-semibold uppercase text-suave">Problema</dt>
                      <dd>{p.problema}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase text-suave">Impacto</dt>
                      <dd>{p.impacto}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase text-suave">Ação imediata</dt>
                      <dd>{p.acao_imediata}</dd>
                    </div>
                  </dl>
                  {p.escalonamentos.length > 0 && (
                    <div className="mt-3">
                      <CadeiaEscalonamento escalonamentos={p.escalonamentos} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardSecao>

        <CardSecao titulo="Comentários da reunião">
          {dados.comentarios.length === 0 ? (
            <EstadoVazio titulo="Nenhum comentário" />
          ) : (
            <ListaComentarios comentarios={dados.comentarios} />
          )}
        </CardSecao>
      </div>
      <RodapeMetricas metricas={dados} />
    </>
  );
}
