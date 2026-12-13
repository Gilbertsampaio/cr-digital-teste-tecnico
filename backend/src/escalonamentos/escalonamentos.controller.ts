import { Controller, Get, Inject, Query } from '@nestjs/common';
import { cursor, idOpcional, limite, nivelOpcional } from '../common/validacao.js';
import { EscalonamentosService } from './escalonamentos.service.js';

export const LIMITE_PADRAO_ESCALONAMENTOS = 15;

@Controller('api/escalonamentos')
export class EscalonamentosController {
  constructor(@Inject(EscalonamentosService) private readonly service: EscalonamentosService) {}

  // GET /api/escalonamentos?nivelOrigem=&nivelDestino=&piapId=&limit=&cursor=
  @Get()
  listar(@Query() q: Record<string, unknown>) {
    return this.service.listar({
      nivelOrigem: nivelOpcional(q.nivelOrigem, 'nivelOrigem'),
      nivelDestino: nivelOpcional(q.nivelDestino, 'nivelDestino'),
      piapId: idOpcional(q.piapId, 'piapId'),
      limite: limite(q.limit, LIMITE_PADRAO_ESCALONAMENTOS),
      cursor: cursor(q.cursor),
    });
  }
}
