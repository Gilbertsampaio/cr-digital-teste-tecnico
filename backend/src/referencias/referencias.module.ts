import { Global, Module } from '@nestjs/common';
import { ReferenciasController } from './referencias.controller.js';
import { ReferenciasService } from './referencias.service.js';

@Global()
@Module({
  controllers: [ReferenciasController],
  providers: [ReferenciasService],
  exports: [ReferenciasService],
})
export class ReferenciasModule {}
