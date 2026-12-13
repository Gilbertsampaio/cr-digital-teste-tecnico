import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { MAX_INT4, exigirId, limite } from '../common/validacao.js';
import { DashboardService } from './dashboard.service.js';

export const DIAS_PADRAO_DASHBOARD = 10;
export const DIAS_MAXIMO_DASHBOARD = 30;

@Controller('api/dashboard')
export class DashboardController {
  constructor(@Inject(DashboardService) private readonly service: DashboardService) {}

  // GET /api/dashboard/:plantaId?dias=1..30
  @Get(':plantaId')
  painel(@Param('plantaId') plantaId: string, @Query('dias') dias?: string) {
    return this.service.painel(
      exigirId(plantaId, 'ID de planta', MAX_INT4),
      limite(dias, DIAS_PADRAO_DASHBOARD, DIAS_MAXIMO_DASHBOARD, 'dias'),
    );
  }
}
