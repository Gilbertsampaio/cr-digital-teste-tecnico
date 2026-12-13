import { Controller, Get, Inject, Query } from '@nestjs/common';
import { MAX_INT4, booleanoOpcional, cursor, idOpcional, limite, statusOpcional } from '../common/validacao.js';
import { PiapsService } from './piaps.service.js';

export const LIMITE_PADRAO_PIAPS = 12;

@Controller('api/piaps')
export class PiapsController {
  constructor(@Inject(PiapsService) private readonly service: PiapsService) {}

  // GET /api/piaps?status=&top3=&plantaId=&limit=&cursor=
  @Get()
  listar(@Query() q: Record<string, unknown>) {
    return this.service.listar({
      status: statusOpcional(q.status),
      top3: booleanoOpcional(q.top3, 'top3'),
      plantaId: idOpcional(q.plantaId, 'plantaId', MAX_INT4),
      limite: limite(q.limit, LIMITE_PADRAO_PIAPS),
      cursor: cursor(q.cursor),
    });
  }
}
