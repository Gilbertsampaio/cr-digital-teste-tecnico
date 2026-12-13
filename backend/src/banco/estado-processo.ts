// Contadores do processo que o /health expõe, como no legado (ultimaRequisicaoEm e consultasAcumuladas).
// Valem por instância: com várias réplicas, cada uma responde com os próprios números
export class EstadoProcesso {
  consultasAcumuladas = 0;
  ultimaRequisicaoEm: string | null = null;

  registrarRequisicao(agora = new Date()) {
    this.ultimaRequisicaoEm = agora.toISOString();
  }

  registrarConsulta() {
    this.consultasAcumuladas++;
  }
}

export const estadoProcesso = new EstadoProcesso();
