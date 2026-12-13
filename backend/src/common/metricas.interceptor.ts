import { Injectable, type CallHandler, type ExecutionContext, type NestInterceptor } from '@nestjs/common';
import { map, type Observable } from 'rxjs';
import { contextoAtual } from '../banco/contexto-requisicao.js';

// Acrescenta `tempo_ms` e `consultas_sql` às respostas da API (mesmos campos do legado),
// o que permite comparar as duas implementações rota a rota.
@Injectable()
export class MetricasInterceptor implements NestInterceptor {
  intercept(_contexto: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((corpo: unknown) => {
        const ctx = contextoAtual();
        if (!ctx || corpo === null || typeof corpo !== 'object' || Array.isArray(corpo)) return corpo;
        return {
          tempo_ms: Math.round(performance.now() - ctx.inicio),
          consultas_sql: ctx.consultas,
          ...(corpo as Record<string, unknown>),
        };
      }),
    );
  }
}
