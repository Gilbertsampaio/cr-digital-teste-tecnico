// Texto digitado num filtro de número: só dígitos, sem zeros à esquerda; 0 ou vazio vira "sem filtro"
export function numeroPositivo(texto: string): string {
  const digitos = texto.replace(/\D/g, '').replace(/^0+/, '');
  return digitos;
}
