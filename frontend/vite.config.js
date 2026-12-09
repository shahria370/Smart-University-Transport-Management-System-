import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// host: true lets an iPad, iPhone or Android phone on the same Wi-Fi open http://<your-pc-ip>:5173
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
  preview: { host: true, port: 4173, proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } } },
});
