import { Controller, Get, Inject, Res } from '@nestjs/common';
import type { Response } from 'express';
import { BancoService } from '../banco/banco.service.js';
import { estadoProcesso } from '../banco/estado-processo.js';

export const NOME_SERVICO = 'cr-digital-api';

// Sonda de disponibilidade: 200 com o banco respondendo, 503 sem ele (o legado devolvia 500).
// Mantém os campos do legado (ultimaRequisicaoEm, consultasAcumuladas) e acrescenta uptime_s
@Controller('health')
export class SaudeController {
  constructor(@Inject(BancoService) private readonly banco: Pick<BancoService, 'verificar'>) {}

  @Get()
  async verificar(@Res({ passthrough: true }) res: Pick<Response, 'status'>) {
    const bancoOk = await this.banco.verificar();
    if (!bancoOk) res.status(503);
    return {
      status: bancoOk ? 'ok' : 'erro',
      servico: NOME_SERVICO,
      banco: bancoOk ? 'postgres' : 'offline',
      ultimaRequisicaoEm: estadoProcesso.ultimaRequisicaoEm,
      consultasAcumuladas: estadoProcesso.consultasAcumuladas,
      uptime_s: Math.round(process.uptime()),
    };
  }
}
