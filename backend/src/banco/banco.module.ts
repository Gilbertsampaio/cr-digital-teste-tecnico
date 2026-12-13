import { Global, Module } from '@nestjs/common';
import { carregarConfig } from '../config.js';
import { BancoService, POOL_PG } from './banco.service.js';
import { criarPool } from './pool.js';

@Global()
@Module({
  providers: [{ provide: POOL_PG, useFactory: () => criarPool(carregarConfig().db) }, BancoService],
  exports: [BancoService],
})
export class BancoModule {}
