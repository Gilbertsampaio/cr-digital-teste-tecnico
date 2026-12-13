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

// Consultas de reuniões. Nenhuma consulta roda dentro de laço: os agregados da listagem saem
// do próprio SQL, calculados só para a página pedida.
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
}
