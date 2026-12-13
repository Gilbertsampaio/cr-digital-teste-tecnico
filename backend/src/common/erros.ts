export class HttpErro extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
    readonly detalhes?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'HttpErro';
  }
}

export class RequisicaoInvalida extends HttpErro {
  constructor(message: string, detalhes?: Record<string, unknown>) {
    super(400, message, detalhes);
  }
}

export class NaoEncontrado extends HttpErro {
  constructor(message: string) {
    super(404, message);
  }
}
