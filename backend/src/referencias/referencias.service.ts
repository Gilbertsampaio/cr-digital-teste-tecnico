import { Inject, Injectable } from '@nestjs/common';
import { BancoService, type ExecutorSql } from '../banco/banco.service.js';
import { CacheTtl } from '../common/cache-ttl.js';
import { carregarConfig } from '../config.js';

export interface Planta {
  id: number;
  nome: string;
  codigo: string;
  ativa: boolean | null;
}

export interface Indicador {
  id: number;
  nome: string;
  unidade: string | null;
  meta: number | null;
  limite_verde: number | null;
  limite_amarelo: number | null;
  ativo: boolean | null;
}

// Tabelas de referência pequenas e quase estáticas (planta, indicador) em cache com TTL.
// O legado buscava a mesma planta/indicador dentro de laços, uma consulta por linha.
@Injectable()
export class ReferenciasService {
  private readonly plantas: CacheTtl<Map<number, Planta>>;
  private readonly indicadores: CacheTtl<Map<number, Indicador>>;

  constructor(@Inject(BancoService) banco: ExecutorSql) {
    const ttl = carregarConfig().cacheReferenciaTtlMs;
    this.plantas = new CacheTtl(async () => {
      const linhas = await banco.query<Planta>('SELECT id, nome, codigo, ativa FROM planta ORDER BY id');
      return new Map(linhas.map((p) => [p.id, p]));
    }, ttl);
    this.indicadores = new CacheTtl(async () => {
      const linhas = await banco.query<Indicador>(
        'SELECT id, nome, unidade, meta, limite_verde, limite_amarelo, ativo FROM indicador ORDER BY id',
      );
      return new Map(linhas.map((i) => [i.id, i]));
    }, ttl);
  }

  async planta(id: number): Promise<Planta | undefined> {
    return (await this.plantas.obter()).get(id);
  }

  async listarPlantas(): Promise<Planta[]> {
    return [...(await this.plantas.obter()).values()];
  }

  mapaIndicadores(): Promise<Map<number, Indicador>> {
    return this.indicadores.obter();
  }

  invalidar() {
    this.plantas.invalidar();
    this.indicadores.invalidar();
  }
}
