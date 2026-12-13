import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { armazenamentoRequisicao } from '../banco/contexto-requisicao.js';
import { estadoProcesso } from '../banco/estado-processo.js';

// Abre o contexto da requisição (contador de SQL e relógio) antes de qualquer controller rodar
// e marca a hora da última requisição, que o /health mostra
@Injectable()
export class MetricasMiddleware implements NestMiddleware {
  use(_req: Request, _res: Response, next: NextFunction) {
    estadoProcesso.registrarRequisicao();
    armazenamentoRequisicao.run({ inicio: performance.now(), consultas: 0 }, next);
  }
}
