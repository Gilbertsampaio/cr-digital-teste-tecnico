import { Module } from '@nestjs/common';
import { PiapsController } from './piaps.controller.js';
import { PiapsRepositorio } from './piaps.repositorio.js';
import { PiapsService } from './piaps.service.js';

@Module({
  controllers: [PiapsController],
  providers: [PiapsRepositorio, PiapsService],
})
export class PiapsModule {}
