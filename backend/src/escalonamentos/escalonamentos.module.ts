import { Module } from '@nestjs/common';
import { EscalonamentosController } from './escalonamentos.controller.js';
import { EscalonamentosRepositorio } from './escalonamentos.repositorio.js';
import { EscalonamentosService } from './escalonamentos.service.js';

@Module({
  controllers: [EscalonamentosController],
  providers: [EscalonamentosRepositorio, EscalonamentosService],
})
export class EscalonamentosModule {}
