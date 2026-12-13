import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

// Em desenvolvimento o painel conversa com a API pelo proxy do Vite (sem CORS).
// VITE_API_URL aponta para outro endereço quando o painel é publicado separado da API.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const alvo = env.API_PROXY ?? 'http://localhost:3400';
  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, proxy: { '/api': alvo, '/health': alvo } },
    preview: { port: 4173, proxy: { '/api': alvo, '/health': alvo } },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['./src/configurar-testes.ts'],
    },
  };
});
