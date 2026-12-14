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

// Política de seguridad (solo en la versión publicada; el modo desarrollo usa scripts en línea).
// Todo sale del propio sitio: ni fuentes, ni analítica, ni servicios externos. 'wasm-unsafe-eval'
// es lo mínimo que necesita el WebAssembly de Manifold; los estilos en línea son los de React (style=…).
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "worker-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');
const seguridad = (): Plugin => ({
  name: 'politica-seguridad',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`),
});

// BASE_URL: «/» con dominio propio; «/minifabrica3d/» al publicar en dortcal.github.io/minifabrica3d
export default defineConfig({
  base: process.env.BASE_URL ?? '/',
  plugins: [react(), avisoLicencia(), seguridad()],
  worker: { format: 'es', plugins: () => [avisoLicencia()] },
  // Sin mapas de código en producción: el sitio pesa menos y no se publica el código fuente desplegado.
  build: { target: 'es2022', sourcemap: false },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 30000,
  },
});
