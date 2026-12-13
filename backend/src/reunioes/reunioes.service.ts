import {
  calcularSemaforo,
  classificarStatusTempo,
  converterNumeroFlexivel,
  planoEmAberto,
  resolverMeta,
  valorEfetivo,
  type Semaforo,
  type StatusTempo,
} from '../common/regras-negocio.js';
import { Inject, Injectable } from '@nestjs/common';
import { NaoEncontrado } from '../common/erros.js';
import { agruparPor, paginar, type Pagina } from '../common/paginacao.js';
import type { LinhaEscalonamento } from '../common/linhas.js';
import { ReferenciasService } from '../referencias/referencias.service.js';
import { ReunioesRepositorio, type FiltroReunioes, type LinhaReuniaoLista } from './reunioes.repositorio.js';

export interface ReuniaoListaItem {
  id: number;
  planta_id: number;
  planta_nome: string;
  nivel: string;
  data_reuniao: string;
  dia_semana: string;
  inicio: string;
  fim: string;
  status: string;
  campo_timer_segundos: number;
  resumo_texto: string;
  total_participantes: number;
  total_presentes: number;
  total_piaps: number;
  total_planos_abertos: number;
  status_tempo: StatusTempo;
}

export function formatarNomePlanta(plantaId: number, nome: string | null, codigo: string | null): string {
  if (nome === null && codigo === null) return `Unidade #${plantaId}`;
  return `${nome ?? 'Planta'} (${codigo ?? 'N/A'})`;
}

export function mapearReuniaoLista(r: LinhaReuniaoLista): ReuniaoListaItem {
  const plantaId = r.planta_id ?? 0;
  const nivel = r.nivel ?? 'N1';
  const timer = r.campo_timer_segundos ?? 0;
  return {
    id: r.id,
    planta_id: plantaId,
    planta_nome: formatarNomePlanta(plantaId, r.planta_nome, r.planta_codigo),
    nivel,
    data_reuniao: r.data_reuniao ?? '',
    dia_semana: r.dia_semana ?? '',
    inicio: r.inicio ?? '',
    fim: r.fim ?? '',
    status: r.status ?? 'ABERTA',
    campo_timer_segundos: timer,
    resumo_texto: r.resumo_texto ?? '',
    total_participantes: r.total_participantes,
    total_presentes: r.total_presentes,
    total_piaps: r.total_piaps,
    total_planos_abertos: r.total_planos_abertos,
    status_tempo: classificarStatusTempo(nivel, timer),
  };
}

// ------------------------------------------------------------------ resumo

export interface EscalonamentoResumo {
  id: number;
  nivel_origem: string;
  nivel_destino: string;
  campo_escalonado_id: number | null;
  motivo: string;
  criado_em: string;
}

export function mapearEscalonamentoResumo(e: LinhaEscalonamento): EscalonamentoResumo {
  return {
    id: e.id,
    nivel_origem: e.nivel_origem ?? '',
    nivel_destino: e.nivel_destino ?? '',
    campo_escalonado_id: e.campo_escalonado_id,
    motivo: e.motivo ?? '',
    criado_em: e.criado_em ?? '',
  };
}

export interface IndicadorResumo {
  id: number;
  indicador_id: number;
  nome: string;
  unidade: string;
  periodo: string;
  real: number;
  acumulado: number;
  override_valor: number | null;
  valor_efetivo: number;
  meta: number;
  tipo_periodo: string;
  origem: string;
  semaforo: Semaforo;
}

// Repositório e referências entram pelo construtor: nos testes unitários são trocados por simulações
@Injectable()
export class ReunioesService {
  constructor(
    @Inject(ReunioesRepositorio) private readonly repo: Pick<ReunioesRepositorio, keyof ReunioesRepositorio>,
    @Inject(ReferenciasService) private readonly refs: Pick<ReferenciasService, 'mapaIndicadores'>,
  ) {}

  async listar(filtro: FiltroReunioes): Promise<Pagina<ReuniaoListaItem>> {
    const linhas = await this.repo.listar(filtro);
    return paginar(linhas.map(mapearReuniaoLista), filtro.limite);
  }

  async resumo(id: number) {
    const repo = this.repo;
    const r = await repo.buscar(id);
    if (!r) throw new NaoEncontrado('Reunião não encontrada');

    // As consultas abaixo são independentes entre si: rodam em paralelo no pool,
    // cada uma resolvida por índice em reuniao_id (ver sql/indices.sql).
    const [participantes, pilares, indicadores, planos, comentariosPlanos, piaps, escalonamentos, comentarios, defs] =
      await Promise.all([
        repo.participantes(id),
        repo.pilares(id),
        repo.indicadores(id, r.planta_id),
        repo.planos(id),
        repo.comentariosDosPlanos(id),
        repo.piaps(id),
        repo.escalonamentosDosPiaps(id),
        repo.comentarios(id),
        this.refs.mapaIndicadores(),
      ]);

    const comentariosPorPlano = agruparPor(comentariosPlanos, (c) => c.entidade_id);
    const escalonamentosPorPiap = agruparPor(escalonamentos, (e) => e.piap_id);

    const pilaresSaida = pilares.map((p) => ({
      pilar_id: p.pilar_id,
      descricao: p.descricao ?? 'Pilar',
      ordem: p.ordem ?? 0,
      timer_segundos: p.timer_segundos ?? 0,
      observacao: p.observacao ?? '',
    }));

    const presentes = participantes.filter((p) => p.presente === true).length;

    return {
      reuniao: {
        id: r.id,
        planta_id: r.planta_id ?? 0,
        planta:
          r.planta_nome !== null || r.planta_codigo !== null ? { nome: r.planta_nome, codigo: r.planta_codigo } : null,
        nivel: r.nivel ?? 'N1',
        data_reuniao: r.data_reuniao ?? '',
        dia_semana: r.dia_semana ?? '',
        inicio: r.inicio ?? '',
        fim: r.fim ?? '',
        status: r.status ?? '',
        campo_timer_segundos: r.campo_timer_segundos ?? 0,
        resumo_texto: r.resumo_texto ?? '',
        status_tempo: classificarStatusTempo(r.nivel, r.campo_timer_segundos ?? 0),
      },
      tempo_total_pilares_segundos: pilaresSaida.reduce((s, p) => s + p.timer_segundos, 0),
      presenca: {
        total: participantes.length,
        presentes,
        ausentes: participantes.length - presentes,
      },
      participantes: participantes.map((p) => ({
        pessoa_id: p.pessoa_id,
        nome: p.nome ?? 'Desconhecido',
        email: p.email,
        cargo: p.cargo,
        presente: p.presente === true,
        papel: p.papel ?? 'PARTICIPANTE',
      })),
      pilares: pilaresSaida,
      indicadores: indicadores.map((iv): IndicadorResumo => {
        const def = defs.get(iv.indicador_id);
        const real = iv.real ?? 0;
        const override = converterNumeroFlexivel(iv.override_valor);
        const efetivo = valorEfetivo(real, override);
        const { meta, tipo_periodo } = resolverMeta(
          iv.tem_meta ? { valor: iv.meta_valor, tipo_periodo: iv.meta_tipo_periodo } : undefined,
          def,
        );
        return {
          id: iv.id,
          indicador_id: iv.indicador_id,
          nome: def?.nome ?? 'KPI',
          unidade: def?.unidade ?? '%',
          periodo: iv.periodo ?? '',
          real,
          acumulado: iv.acumulado ?? 0,
          override_valor: override,
          valor_efetivo: efetivo,
          meta,
          tipo_periodo,
          origem: iv.origem ?? 'SISTEMA',
          semaforo: def ? calcularSemaforo(efetivo, def) : 'VERDE',
        };
      }),
      planos_acao: planos.map((p) => ({
        id: p.id,
        dono: p.dono_existe ? { id: p.dono_id, nome: p.dono_nome, cargo: p.dono_cargo } : null,
        descricao: p.descricao ?? '',
        prazo: p.prazo ?? '',
        status: p.status ?? '',
        semaforo: p.semaforo ?? '',
        concluido: p.concluido === true,
        // Mesma regra da contagem total_planos_abertos da listagem: cancelado não conta como aberto
        em_aberto: planoEmAberto(p.concluido, p.status),
        comentarios: (comentariosPorPlano.get(p.id) ?? []).map((c) => ({
          id: c.id,
          autor: c.autor ?? 'N/A',
          texto: c.texto,
          criado_em: c.criado_em ?? '',
        })),
      })),
      piaps: piaps.map((p) => ({
        id: p.id,
        criado_por_id: p.criado_por ?? 0,
        problema: p.problema,
        impacto: p.impacto,
        acao_imediata: p.acao_imediata,
        top3: p.top3 === true,
        go_and_see: p.go_and_see === true,
        suporte_solicitado: p.suporte_solicitado === true,
        status: p.status,
        criado_em: p.criado_em ?? '',
        escalonamentos: (escalonamentosPorPiap.get(p.id) ?? []).map(mapearEscalonamentoResumo),
      })),
      comentarios: comentarios.map((c) => ({
        id: c.id,
        autor: c.autor ?? 'N/A',
        texto: c.texto,
        criado_em: c.criado_em ?? '',
      })),
    };
  }
}
