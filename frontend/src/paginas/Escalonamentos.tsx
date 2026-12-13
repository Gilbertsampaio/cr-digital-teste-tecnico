import { listarEscalonamentos } from '../api/escalonamentos';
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
import { formatarDataHora } from '../formato';
import { DESCRICAO_NIVEL, STATUS_PIAP, TIPO_MOVIMENTO } from '../status';

const FILTROS = ['nivelOrigem', 'nivelDestino', 'piapId'] as const;
const POR_PAGINA = 25;
const OPCOES_NIVEL = NIVEIS.map((n) => ({
  valor: n,
  rotulo: `${n} · ${DESCRICAO_NIVEL[n]}`,
}));

// Trilha de subida hierárquica, com o elo anterior (campo_escalonado_id) e a profundidade da cadeia
export function Escalonamentos() {
  const { filtros, mudar, limpar, algumAtivo } = useFiltrosUrl(FILTROS);
  const paginacao = usePaginacaoCursor(JSON.stringify(filtros));

  const { dados, erro, carregando, recarregar } = useCarregarDados(
    (sinal) => listarEscalonamentos({ ...filtros, limit: POR_PAGINA, cursor: paginacao.cursor }, sinal),
    'Não foi possível carregar os escalonamentos.',
    [filtros, paginacao.cursor],
  );

  return (
    <>
      <CabecalhoPagina
        titulo="Trilha de escalonamentos"
        descricao="Subidas N1 → N5 com rastreio do elo anterior de cada anomalia"
      />

      <BarraFiltros>
        <Filtro
          rotulo="Nível de origem"
          valor={filtros.nivelOrigem}
          onMudar={(v) => mudar('nivelOrigem', v)}
          opcoes={OPCOES_NIVEL}
        />
        <Filtro
          rotulo="Nível de destino"
          valor={filtros.nivelDestino}
          onMudar={(v) => mudar('nivelDestino', v)}
          opcoes={OPCOES_NIVEL}
        />
        <label className="flex flex-col gap-1 text-xs font-medium text-suave">
          PIAP
          <input
            className="controle w-28"
            inputMode="numeric"
            placeholder="Nº"
            value={filtros.piapId}
            onChange={(e) => mudar('piapId', e.target.value.replace(/\D/g, ''))}
          />
        </label>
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
            vazio="Nenhum escalonamento com esses filtros."
            colunas={[
              '#',
              'Subida',
              'Tipo',
              'Elo anterior',
              { titulo: 'Profundidade', className: 'num' },
              'PIAP',
              'Motivo',
              'Quando',
            ]}
            linha={(e) => (
              <tr key={e.id}>
                <td className="font-medium">{e.id}</td>
                <td className="whitespace-nowrap">
                  <Selo tom="neutro">{e.nivel_origem}</Selo> <span className="text-suave">→</span>{' '}
                  <Selo tom="azul">{e.nivel_destino}</Selo>
                </td>
                <td>
                  <SeloStatus mapa={TIPO_MOVIMENTO} valor={e.tipo_movimento} />
                </td>
                <td className="whitespace-nowrap">
                  {e.escalonamento_anterior ? (
                    <span title={`Escalonamento #${e.escalonamento_anterior.id}`}>
                      #{e.escalonamento_anterior.id} · {e.escalonamento_anterior.nivel_origem}→
                      {e.escalonamento_anterior.nivel_destino}
                    </span>
                  ) : (
                    <span className="text-suave">Origem da cadeia</span>
                  )}
                </td>
                <td className="num">{e.profundidade_cadeia}</td>
                <td className="max-w-xs">
                  <button
                    type="button"
                    className="font-medium text-primaria hover:underline"
                    onClick={() => mudar('piapId', String(e.piap_id))}
                  >
                    #{e.piap_id}
                  </button>
                  {e.piap_resumo && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-suave">
                      <SeloStatus mapa={STATUS_PIAP} valor={e.piap_resumo.status} />
                      <span>{e.piap_resumo.problema}</span>
                    </div>
                  )}
                </td>
                <td className="max-w-xs text-sm">{e.motivo}</td>
                <td className="whitespace-nowrap text-sm">{formatarDataHora(e.criado_em)}</td>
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
