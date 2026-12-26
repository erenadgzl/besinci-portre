import { defineConfig } from 'vite';
// base './' => dist klasörü herhangi bir statik adreste (alt klasör dahil) çalışır
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1500 } });
