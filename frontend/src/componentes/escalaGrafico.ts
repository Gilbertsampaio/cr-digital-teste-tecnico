// Escala do eixo Y com passo "redondo" (1, 2, 5 ou 10 × 10^n): a grade cai em valores inteiros e legíveis
// (ex.: OEE em 60/70/80/90) em vez de dividir o intervalo em partes iguais quebradas
export function escalaRedonda(valores: number[], passosDesejados: number) {
  const menor = Math.min(...valores);
  const maior = Math.max(...valores);
  const bruto = Math.max(maior - menor, 1) / passosDesejados;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const passo = ([1, 2, 5, 10].find((f) => f * potencia >= bruto) ?? 10) * potencia;
  let minimo = Math.floor(menor / passo) * passo;
  let maximo = Math.ceil(maior / passo) * passo;
  // Ponto encostado no limite ganha uma folga de meio passo para o marcador não ficar cortado
  if (minimo === menor) minimo -= passo / 2;
  if (maximo === maior) maximo += passo / 2;
  return { minimo, maximo, passo };
}
