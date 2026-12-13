import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { armazenamentoRequisicao } from '../banco/contexto-requisicao.js';

// Abre o contexto da requisição (contador de SQL e relógio) antes de qualquer controller rodar
@Injectable()
export class MetricasMiddleware implements NestMiddleware {
  use(_req: Request, _res: Response, next: NextFunction) {
    armazenamentoRequisicao.run({ inicio: performance.now(), consultas: 0 }, next);
  }
}
