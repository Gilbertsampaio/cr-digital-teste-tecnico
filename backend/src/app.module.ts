import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { BancoModule } from './banco/banco.module.js';
import { MetricasMiddleware } from './common/metricas.middleware.js';
import { SomenteGetMiddleware } from './common/somente-get.middleware.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { EscalonamentosModule } from './escalonamentos/escalonamentos.module.js';
import { PiapsModule } from './piaps/piaps.module.js';
import { ReferenciasModule } from './referencias/referencias.module.js';
import { ReunioesModule } from './reunioes/reunioes.module.js';
import { SaudeModule } from './saude/saude.module.js';

@Module({
  imports: [
    BancoModule,
    ReferenciasModule,
    SaudeModule,
    ReunioesModule,
    DashboardModule,
    PiapsModule,
    EscalonamentosModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(SomenteGetMiddleware, MetricasMiddleware).forRoutes('*');
  }
}
