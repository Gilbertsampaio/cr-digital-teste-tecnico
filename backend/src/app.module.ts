import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { BancoModule } from './banco/banco.module.js';
import { MetricasMiddleware } from './common/metricas.middleware.js';
import { ReferenciasModule } from './referencias/referencias.module.js';

@Module({
  imports: [
    BancoModule,
    ReferenciasModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(MetricasMiddleware).forRoutes('*');
  }
}
