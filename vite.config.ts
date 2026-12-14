/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { AVISO_LICENCIA } from './src/creditos.ts';

// Aviso de autoría y licencia al principio de cada archivo JavaScript publicado (también el worker).
const banner = `/*! ${AVISO_LICENCIA} */`;
const avisoLicencia = (): Plugin => ({
  name: 'aviso-licencia',
  enforce: 'post',
  generateBundle(_, bundle) {
    for (const f of Object.values(bundle)) {
      if (f.type === 'chunk' && !f.code.startsWith(banner)) f.code = `${banner}\n${f.code}`;
      if (f.type === 'asset' && f.fileName.endsWith('.css') && typeof f.source === 'string') f.source = `${banner}\n${f.source}`;
    }
  },
});

// BASE_URL: «/» con dominio propio; «/minifabrica3d/» al publicar en dortcal.github.io/minifabrica3d
export default defineConfig({
  base: process.env.BASE_URL ?? '/',
  plugins: [react(), avisoLicencia()],
  worker: { format: 'es', plugins: () => [avisoLicencia()] },
  build: { target: 'es2022', sourcemap: true },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 30000,
  },
});
