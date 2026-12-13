// Formatos de linha do banco usados por mais de um módulo (resumo da reunião, PIAPS e escalonamentos)

export interface LinhaComentario {
  id: number;
  entidade_id: number;
  pessoa_id: number | null;
  autor: string | null;
  texto: string | null;
  criado_em: string | null;
}

export interface LinhaEscalonamento {
  id: number;
  piap_id: number;
  nivel_origem: string | null;
  nivel_destino: string | null;
  campo_escalonado_id: number | null;
  motivo: string | null;
  criado_em: string | null;
}
