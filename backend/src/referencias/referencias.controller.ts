import { Controller, Get, Inject } from '@nestjs/common';
import { ReferenciasService } from './referencias.service.js';

// Apoio ao painel: lista de plantas e indicadores para filtros e legendas
@Controller('api')
export class ReferenciasController {
  constructor(@Inject(ReferenciasService) private readonly service: ReferenciasService) {}

  @Get('plantas')
  async plantas() {
    const itens = await this.service.listarPlantas();
    return { total: itens.length, itens };
  }

  @Get('indicadores')
  async indicadores() {
    const itens = [...(await this.service.mapaIndicadores()).values()];
    return { total: itens.length, itens };
  }
}
