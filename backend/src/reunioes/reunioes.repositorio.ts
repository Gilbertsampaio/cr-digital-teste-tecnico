import { Inject, Injectable } from '@nestjs/common';
import { BancoService, type ExecutorSql } from '../banco/banco.service.js';
import type { Nivel } from '../common/regras-negocio.js';
import type { Turno } from '../common/validacao.js';

export interface LinhaReuniao {
  id: number;
  planta_id: number | null;
  nivel: string | null;
  data_reuniao: string | null;
  dia_semana: string | null;
  inicio: string | null;
  fim: string | null;
  status: string | null;
  campo_timer_segundos: number | null;
  resumo_texto: string | null;
  planta_nome: string | null;
  planta_codigo: string | null;
}

export interface LinhaReuniaoLista extends LinhaReuniao {
  total_participantes: number;
  total_presentes: number;
  total_piaps: number;
  total_planos_abertos: number;
}

export interface FiltroReunioes {
  plantaId?: number;
  nivel?: Nivel;
  turno?: Turno;
  cursor: number;
  limite: number;
}

export interface LinhaParticipante {
  pessoa_id: number;
  presente: boolean | null;
  papel: string | null;
  nome: string | null;
  email: string | null;
  cargo: string | null;
}

export interface LinhaPilar {
  pilar_id: number;
  timer_segundos: number | null;
  observacao: string | null;
  descricao: string | null;
  ordem: number | null;
}

export interface LinhaIndicadorReuniao {
  id: number;
  indicador_id: number;
  periodo: string | null;
  real: number | null;
  acumulado: number | null;
  override_valor: string | null;
  origem: string | null;
  tem_meta: boolean;
  meta_valor: string | null;
  meta_tipo_periodo: string | null;
}

export interface LinhaPlano {
  id: number;
  dono_id: number | null;
  dono_existe: boolean;
  dono_nome: string | null;
  dono_cargo: string | null;
  descricao: string | null;
  prazo: string | null;
  status: string | null;
  semaforo: string | null;
  concluido: boolean | null;
}

export interface LinhaComentario {
  id: number;
  entidade_id: number;
  pessoa_id: number | null;
  autor: string | null;
  texto: string | null;
  criado_em: string | null;
}

export interface LinhaPiapReuniao {
  id: number;
  criado_por: number | null;
  problema: string | null;
  impacto: string | null;
  acao_imediata: string | null;
  top3: boolean | null;
  go_and_see: boolean | null;
  suporte_solicitado: boolean | null;
  status: string | null;
  criado_em: string | null;
}

export interface LinhaEscalonamento {
  id: number;
  piap_id: number;
  nivel_origem: string | null;
  nivel_destino: string | null;
  campo_escalonado_id: number | null;
  motivo: string | null;
  criado_em: string | null;
}

// Consultas de reuniões. Nenhuma consulta roda dentro de laço: os agregados da listagem saem
// do próprio SQL e cada bloco do resumo é uma consulta por índice em reuniao_id.
@Injectable()
export class ReunioesRepositorio {
  constructor(@Inject(BancoService) private readonly banco: ExecutorSql) {}

  listar(f: FiltroReunioes): Promise<LinhaReuniaoLista[]> {
    const params: unknown[] = [f.cursor, f.limite + 1]; // +1: detecta se há próxima página
    const condicoes = ['r.id > $1'];
    if (f.plantaId !== undefined) {
      params.push(f.plantaId);
      condicoes.push(`r.planta_id = $${params.length}`);
    }
    if (f.nivel !== undefined) {
      params.push(f.nivel);
      condicoes.push(`r.nivel = $${params.length}`);
    }
    if (f.turno === 'A') condicoes.push('EXTRACT(HOUR FROM r.inicio) >= 6 AND EXTRACT(HOUR FROM r.inicio) < 14');
    if (f.turno === 'B') condicoes.push('EXTRACT(HOUR FROM r.inicio) >= 14 AND EXTRACT(HOUR FROM r.inicio) < 22');
    if (f.turno === 'C') condicoes.push('(EXTRACT(HOUR FROM r.inicio) >= 22 OR EXTRACT(HOUR FROM r.inicio) < 6)');

    // A página (keyset por id) é resolvida primeiro; os agregados são calculados só para ela
    return this.banco.query<LinhaReuniaoLista>(
      `WITH pagina AS (
         SELECT r.id, r.planta_id, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim,
                r.status, r.campo_timer_segundos, r.resumo_texto
           FROM reuniao r
          WHERE ${condicoes.join(' AND ')}
          ORDER BY r.id
          LIMIT $2
       )
       SELECT p.*, pl.nome AS planta_nome, pl.codigo AS planta_codigo,
              COALESCE(ru.total, 0)     AS total_participantes,
              COALESCE(ru.presentes, 0) AS total_presentes,
              COALESCE(pi.total, 0)     AS total_piaps,
              COALESCE(pa.abertos, 0)   AS total_planos_abertos
         FROM pagina p
         LEFT JOIN planta pl ON pl.id = p.planta_id
         LEFT JOIN LATERAL (
              SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE presente) AS presentes
                FROM reuniao_usuario WHERE reuniao_id = p.id) ru ON TRUE
         LEFT JOIN LATERAL (
              SELECT COUNT(*) AS total FROM piap WHERE reuniao_id = p.id) pi ON TRUE
         LEFT JOIN LATERAL (
              SELECT COUNT(*) FILTER (
                       WHERE NOT COALESCE(concluido, FALSE)
                         AND UPPER(COALESCE(status, '')) NOT IN ('CONCLUIDO', 'CANCELADO')) AS abertos
                FROM plano_acao WHERE reuniao_id = p.id) pa ON TRUE
        ORDER BY p.id`,
      params,
    );
  }

  async buscar(id: number): Promise<LinhaReuniao | undefined> {
    const [linha] = await this.banco.query<LinhaReuniao>(
      `SELECT r.id, r.planta_id, r.nivel, r.data_reuniao, r.dia_semana, r.inicio, r.fim, r.status,
              r.campo_timer_segundos, r.resumo_texto, pl.nome AS planta_nome, pl.codigo AS planta_codigo
         FROM reuniao r
         LEFT JOIN planta pl ON pl.id = r.planta_id
        WHERE r.id = $1`,
      [id],
    );
    return linha;
  }

  participantes(id: number): Promise<LinhaParticipante[]> {
    return this.banco.query<LinhaParticipante>(
      `SELECT ru.pessoa_id, ru.presente, ru.papel, pe.nome, pe.email, pe.cargo
         FROM reuniao_usuario ru
         LEFT JOIN pessoa pe ON pe.id = ru.pessoa_id
        WHERE ru.reuniao_id = $1
        ORDER BY ru.pessoa_id`,
      [id],
    );
  }

  pilares(id: number): Promise<LinhaPilar[]> {
    return this.banco.query<LinhaPilar>(
      `SELECT rp.pilar_id, rp.timer_segundos, rp.observacao, pi.descricao, pi.ordem
         FROM reuniao_pilar rp
         LEFT JOIN pilar pi ON pi.id = rp.pilar_id
        WHERE rp.reuniao_id = $1
        ORDER BY pi.ordem NULLS LAST, rp.pilar_id`,
      [id],
    );
  }

  indicadores(id: number, plantaId: number | null): Promise<LinhaIndicadorReuniao[]> {
    return this.banco.query<LinhaIndicadorReuniao>(
      `SELECT iv.id, iv.indicador_id, iv.periodo, iv.real, iv.acumulado, iv.override_valor, iv.origem,
              (m.id IS NOT NULL) AS tem_meta, m.valor AS meta_valor, m.tipo_periodo AS meta_tipo_periodo
         FROM indicador_valor iv
         LEFT JOIN LATERAL (
              SELECT mi.id, mi.valor, mi.tipo_periodo
                FROM meta_indicador mi
               WHERE mi.planta_id = $2 AND mi.indicador_id = iv.indicador_id AND mi.periodo = iv.periodo
               ORDER BY mi.id
               LIMIT 1) m ON TRUE
        WHERE iv.reuniao_id = $1
        ORDER BY iv.indicador_id, iv.id`,
      [id, plantaId],
    );
  }

  planos(id: number): Promise<LinhaPlano[]> {
    return this.banco.query<LinhaPlano>(
      `SELECT pa.id, pa.dono_id, (pe.id IS NOT NULL) AS dono_existe, pe.nome AS dono_nome, pe.cargo AS dono_cargo,
              pa.descricao, pa.prazo, pa.status, pa.semaforo, pa.concluido
         FROM plano_acao pa
         LEFT JOIN pessoa pe ON pe.id = pa.dono_id
        WHERE pa.reuniao_id = $1
        ORDER BY pa.id`,
      [id],
    );
  }

  comentariosDosPlanos(id: number): Promise<LinhaComentario[]> {
    return this.banco.query<LinhaComentario>(
      `SELECT c.id, c.entidade_id, c.pessoa_id, pe.nome AS autor, c.texto, c.criado_em
         FROM comentario c
         LEFT JOIN pessoa pe ON pe.id = c.pessoa_id
        WHERE c.entidade_tipo = 'PLANO'
          AND c.entidade_id IN (SELECT pa.id FROM plano_acao pa WHERE pa.reuniao_id = $1)
        ORDER BY c.entidade_id, c.criado_em, c.id`,
      [id],
    );
  }

  piaps(id: number): Promise<LinhaPiapReuniao[]> {
    return this.banco.query<LinhaPiapReuniao>(
      `SELECT id, criado_por, problema, impacto, acao_imediata, top3, go_and_see, suporte_solicitado, status, criado_em
         FROM piap
        WHERE reuniao_id = $1
        ORDER BY id`,
      [id],
    );
  }

  escalonamentosDosPiaps(id: number): Promise<LinhaEscalonamento[]> {
    return this.banco.query<LinhaEscalonamento>(
      `SELECT e.id, e.piap_id, e.nivel_origem, e.nivel_destino, e.campo_escalonado_id, e.motivo, e.criado_em
         FROM escalonamento e
        WHERE e.piap_id IN (SELECT p.id FROM piap p WHERE p.reuniao_id = $1)
        ORDER BY e.piap_id, e.id`,
      [id],
    );
  }

  comentarios(id: number): Promise<LinhaComentario[]> {
    return this.banco.query<LinhaComentario>(
      `SELECT c.id, c.entidade_id, c.pessoa_id, pe.nome AS autor, c.texto, c.criado_em
         FROM comentario c
         LEFT JOIN pessoa pe ON pe.id = c.pessoa_id
        WHERE c.entidade_tipo = 'REUNIAO' AND c.entidade_id = $1
        ORDER BY c.criado_em, c.id`,
      [id],
    );
  }
}
