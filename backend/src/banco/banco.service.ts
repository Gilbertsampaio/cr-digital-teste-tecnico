import { Inject, Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import type pg from 'pg';
import { contextoAtual } from './contexto-requisicao.js';
import { estadoProcesso } from './estado-processo.js';

export const POOL_PG = Symbol('POOL_PG');

// Contrato mínimo de acesso ao banco usado pelos repositórios (fácil de simular nos testes)
export interface ExecutorSql {
  query<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params?: unknown[]): Promise<T[]>;
}

// Único ponto de acesso ao PostgreSQL: pool de conexões compartilhado, consultas sempre parametrizadas
@Injectable()
export class BancoService implements ExecutorSql, OnModuleDestroy {
  private readonly logger = new Logger(BancoService.name);

  constructor(@Inject(POOL_PG) private readonly pool: pg.Pool) {}

  async query<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
    const contexto = contextoAtual();
    if (contexto) contexto.consultas++;
    estadoProcesso.registrarConsulta();
    const resultado = await this.pool.query<T>(sql, params);
    return resultado.rows;
  }

  async verificar(): Promise<boolean> {
    try {
      const [linha] = await this.query<{ ok: number }>('SELECT 1 AS ok');
      return linha?.ok === 1;
    } catch (erro) {
      this.logger.warn(`Banco indisponível: ${(erro as Error).message}`);
      return false;
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
