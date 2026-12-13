import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

// A API é somente leitura: outros métodos recebem 405 (como no legado). HEAD segue para sondas e
// OPTIONS para o preflight do CORS (o legado respondia 405 aos dois).
@Injectable()
export class SomenteGetMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
    res.setHeader('Allow', 'GET, HEAD, OPTIONS');
    res.status(405).json({ erro: 'Método não permitido', metodo_recebido: req.method });
  }
}
