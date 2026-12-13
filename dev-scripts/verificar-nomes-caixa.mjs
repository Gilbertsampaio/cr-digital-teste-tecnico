// Falha se houver, na mesma pasta, nomes que só mudam na caixa (ex.: Selo.tsx e selo.ts).
// No Windows e no macOS esses nomes viram o mesmo arquivo e o build quebra só lá.
import { readdirSync } from 'node:fs';
import { join, parse } from 'node:path';

const IGNORAR = new Set(['node_modules', '.git', 'dist', 'coverage', 'bin', 'obj']);
const conflitos = [];

function varrer(pasta) {
  const vistos = new Map();
  for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
    if (IGNORAR.has(entrada.name)) continue;
    const base = entrada.isDirectory() ? entrada.name : parse(entrada.name).name;
    const anterior = vistos.get(base.toLowerCase());
    // Mesmo nome com outra caixa (carga.sh e carga.ps1 têm a mesma base e caixa: tudo bem)
    if (anterior && anterior.base !== base) conflitos.push(`${join(pasta, anterior.nome)}  x  ${join(pasta, entrada.name)}`);
    else vistos.set(base.toLowerCase(), { base, nome: entrada.name });
    if (entrada.isDirectory()) varrer(join(pasta, entrada.name));
  }
}

varrer(process.cwd());
if (conflitos.length > 0) {
  console.error(`Nomes que só mudam na caixa:\n${conflitos.join('\n')}`);
  process.exit(1);
}
console.log('Nenhum par de nomes que só muda na caixa.');
