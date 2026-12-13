import { Inject, Injectable } from '@nestjs/common';
import { BancoService, type ExecutorSql } from '../banco/banco.service.js';
import type { Nivel } from '../common/regras-negocio.js';
import type { LinhaEscalonamento } from '../common/linhas.js';

export interface LinhaTrilha extends LinhaEscalonamento {
  anterior_id: number | null;
  anterior_nivel_origem: string | null;
  anterior_nivel_destino: string | null;
  piap_existe: boolean;
  piap_problema: string | null;
  piap_status: string | null;
  piap_planta_id: number | null;
  profundidade: number | null;
}

export interface FiltroEscalonamentos {
  nivelOrigem?: Nivel;
  nivelDestino?: Nivel;
  piapId?: number;
  cursor: number;
  limite: number;
}

@Injectable()
export class EscalonamentosRepositorio {
  constructor(@Inject(BancoService) private readonly banco: ExecutorSql) {}

  // Uma consulta: a página + o elo anterior da cadeia (campo_escalonado_id) + o resumo do PIAP,
  // todos por chave primária. A profundidade da cadeia (quantos elos até a origem) sai de um CTE
  // recursivo que parte só das linhas da página, no lugar do laço de consultas do legado.
  listar(f: FiltroEscalonamentos): Promise<LinhaTrilha[]> {
    const params: unknown[] = [f.cursor, f.limite + 1]; // +1: detecta se há próxima página
    const condicoes = ['e.id > $1'];
    if (f.nivelOrigem !== undefined) {
      params.push(f.nivelOrigem);
      condicoes.push(`e.nivel_origem = $${params.length}`);
    }
    if (f.nivelDestino !== undefined) {
      params.push(f.nivelDestino);
      condicoes.push(`e.nivel_destino = $${params.length}`);
    }
    if (f.piapId !== undefined) {
      params.push(f.piapId);
      condicoes.push(`e.piap_id = $${params.length}`);
    }
    return this.banco.query<LinhaTrilha>(
      `WITH RECURSIVE pagina AS (
         SELECT e.* FROM escalonamento e
          WHERE ${condicoes.join(' AND ')}
          ORDER BY e.id
          LIMIT $2
       ),
       -- Cada salto busca o elo por chave primária (LATERAL ... LIMIT 1), sem varrer a tabela.
       -- caminho interrompe ciclos em campo_escalonado_id; o teto de 10 elos é só uma salvaguarda.
       cadeia AS (
         SELECT p.id AS raiz, p.campo_escalonado_id AS proximo, 1 AS profundidade, ARRAY[p.id] AS caminho
           FROM pagina p
         UNION ALL
         SELECT c.raiz, s.campo_escalonado_id, c.profundidade + 1, c.caminho || c.proximo
           FROM cadeia c
           CROSS JOIN LATERAL (
                SELECT a.campo_escalonado_id FROM escalonamento a WHERE a.id = c.proximo LIMIT 1) s
          WHERE c.profundidade < 10
            AND NOT c.proximo = ANY (c.caminho)
       )
       SELECT e.id, e.piap_id, e.nivel_origem, e.nivel_destino, e.campo_escalonado_id, e.motivo, e.criado_em,
              a.id AS anterior_id, a.nivel_origem AS anterior_nivel_origem, a.nivel_destino AS anterior_nivel_destino,
              (p.id IS NOT NULL) AS piap_existe, p.problema AS piap_problema, p.status AS piap_status,
              p.planta_id AS piap_planta_id, prof.profundidade
         FROM pagina e
         LEFT JOIN LATERAL (
              SELECT a.id, a.nivel_origem, a.nivel_destino FROM escalonamento a
               WHERE a.id = e.campo_escalonado_id LIMIT 1) a ON TRUE
         LEFT JOIN LATERAL (
              SELECT p.id, p.problema, p.status, p.planta_id FROM piap p WHERE p.id = e.piap_id LIMIT 1) p ON TRUE
         LEFT JOIN LATERAL (
              SELECT MAX(c.profundidade) AS profundidade FROM cadeia c WHERE c.raiz = e.id) prof ON TRUE
        ORDER BY e.id`,
      params,
    );
  }
}
