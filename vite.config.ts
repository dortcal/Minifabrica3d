/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// BASE_URL: «/» con dominio propio; «/minifabrica3d/» al publicar en dortcal.github.io/minifabrica3d
export default defineConfig({
  base: process.env.BASE_URL ?? '/',
  plugins: [react()],
  worker: { format: 'es' },
  build: { target: 'es2022', sourcemap: true },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 30000,
  },
});
