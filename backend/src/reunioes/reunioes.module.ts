import { Module } from '@nestjs/common';
import { ReunioesController } from './reunioes.controller.js';
import { ReunioesRepositorio } from './reunioes.repositorio.js';
import { ReunioesService } from './reunioes.service.js';

@Module({
  controllers: [ReunioesController],
  providers: [ReunioesRepositorio, ReunioesService],
})
export class ReunioesModule {}
