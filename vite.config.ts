import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // @ts-ignore process.cwd() est valide dans l'environnement Node.js utilisé par Vite, même si TS ne le voit pas.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    define: {
      // Important : Cela permet à ton code "process.env.API_KEY" de fonctionner
      // en remplaçant la variable par sa valeur au moment de la construction du site.
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    }
  };
});