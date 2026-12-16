import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
// Dedicated Surokkha.shop project — single entry, no multi-site mode switching.
export default defineConfig({
  root: path.resolve(import.meta.dirname, 'src/shop'),
  envDir: path.resolve(import.meta.dirname),
  publicDir: path.resolve(import.meta.dirname, 'public'),
  plugins: [react()],
  resolve: {
    alias: {
      '@common': path.resolve(import.meta.dirname, 'src/common'),
      '@shop': path.resolve(import.meta.dirname, 'src/shop'),
      '@': path.resolve(import.meta.dirname, 'src/common'),
      '@offer': path.resolve(import.meta.dirname, 'src/common/offer-landing'),
      '@flashSale': path.resolve(import.meta.dirname, 'src/common/flash-sale-landing'),
    },
  },
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
  },
  server: {
    host: '0.0.0.0',
    port: 8050,
    allowedHosts: true,
  },
});
