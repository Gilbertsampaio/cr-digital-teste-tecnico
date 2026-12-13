import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Request, Response } from 'express';
import { HttpErro } from './erros.js';

// Formato único de erro da API: { erro: "mensagem", ...detalhes }. Erros inesperados viram 500
// sem expor detalhes internos (o legado devolvia a mensagem da exceção ao cliente).
@Catch()
export class ErroHttpFilter implements ExceptionFilter {
  private readonly logger = new Logger('ErroHttp');

  catch(excecao: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    const req = http.getRequest<Request>();
    const { status, corpo } = this.traduzir(excecao, req);
    if (status >= 500) this.logger.error(`${req.method} ${req.originalUrl}`, (excecao as Error)?.stack);
    else if (excecao instanceof HttpException && !(excecao instanceof HttpErro) && status !== 404) {
      this.logger.warn(`${req.method} ${req.originalUrl}: ${excecao.message}`);
    }
    res.status(status).json(corpo);
  }

  traduzir(
    excecao: unknown,
    req: Pick<Request, 'method' | 'path'>,
  ): { status: number; corpo: Record<string, unknown> } {
    if (excecao instanceof HttpErro) {
      return { status: excecao.statusCode, corpo: { erro: excecao.message, ...excecao.detalhes } };
    }
    if (excecao instanceof HttpException) {
      const status = excecao.getStatus();
      if (status === 404) return { status, corpo: { erro: 'Rota não encontrada', caminho: req.path } };
      // Mensagens do Nest/Express vêm em inglês e com detalhes internos: o cliente recebe um texto fixo
      if (status < 500)
        return { status, corpo: { erro: status === 400 ? 'Requisição inválida' : 'Requisição não aceita' } };
      return { status, corpo: { erro: 'Erro interno' } };
    }
    return { status: 500, corpo: { erro: 'Erro interno' } };
  }
}
