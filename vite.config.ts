import { defineConfig } from 'vite';

export default defineConfig({
  server: { host: '0.0.0.0', port: 5173, strictPort: false, allowedHosts: ['.e2b.app', 'localhost', '127.0.0.1'] },
  preview: { host: '0.0.0.0', port: 5173, strictPort: false, allowedHosts: ['.e2b.app', 'localhost', '127.0.0.1'] },
  build: { target: 'es2022', assetsInlineLimit: 4096 },
});
