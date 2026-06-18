import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import viteTsconfigPaths from 'vite-tsconfig-paths';
import traeSoloBadge from 'vite-plugin-trae-solo-badge';

export default defineConfig({
  plugins: [react(), viteTsconfigPaths(), traeSoloBadge()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
      '/ws': { target: 'ws://localhost:4000', ws: true, changeOrigin: true },
    },
  },
});
