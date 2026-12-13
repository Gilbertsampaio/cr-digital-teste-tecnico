import { Controller, Get, Inject, Query } from '@nestjs/common';
import { MAX_INT4, cursor, idOpcional, limite, nivelOpcional, turnoOpcional } from '../common/validacao.js';
import { ReunioesService } from './reunioes.service.js';

export const LIMITE_PADRAO_REUNIOES = 12;

@Controller('api/reunioes')
export class ReunioesController {
  constructor(@Inject(ReunioesService) private readonly service: ReunioesService) {}

  // GET /api/reunioes?plantaId=&nivel=&turno=&limit=&cursor=
  @Get()
  listar(@Query() q: Record<string, string | undefined>) {
    return this.service.listar({
      plantaId: idOpcional(q.plantaId, 'plantaId', MAX_INT4),
      nivel: nivelOpcional(q.nivel),
      turno: turnoOpcional(q.turno),
      limite: limite(q.limit, LIMITE_PADRAO_REUNIOES),
      cursor: cursor(q.cursor),
    });
  }

}
