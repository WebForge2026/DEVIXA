import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), {
    name: 'devixa-design-preview',
    configureServer(server) {
      execFileSync(process.execPath, ['scripts/design-build.mjs']);
      execFileSync(process.execPath, ['--import', 'tsx', 'scripts/design-legal.ts']);
      execFileSync(process.execPath, ['--import', 'tsx', 'scripts/design-content.ts']);
      const root = resolve('dist');
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url ?? '/', 'http://localhost').pathname;
        let file: string | null = null;
        const home = /^\/(bg|en|de)\/?$/.exec(path);
        if (home) file = `${home[1]}.html`;
        else if (/^\/(bg|en|de)\/(imprint|privacy|terms)\/?$/.test(path)) file = `${path.replace(/\/$/, '').slice(1)}.html`;
        else if (/^\/(bg|en|de)\/(services|insights)\/[a-z0-9-]+\/?$/.test(path)) file = `${path.replace(/\/$/, '').slice(1)}.html`;
        else if (/^\/(bg|en|de)\/projects\/[a-z0-9-]+\.html$/.test(path)) file = path.slice(1);
        else if (/^\/design\/[a-zA-Z0-9_./-]+$/.test(path) && !path.includes('..')) file = path.slice(1);
        if (!file) return next();
        const absolute = resolve(root, file);
        if (!absolute.startsWith(root + '/') || !existsSync(absolute)) return next();
        const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
        res.setHeader('Content-Type', types[extname(absolute)] ?? 'application/octet-stream');
        res.end(readFileSync(absolute));
      });
    },
  }],
  resolve: {
    alias: { '@': new URL('.', import.meta.url).pathname },
  },
  server: {
    port: 3000,
    proxy: {
      // PHP backend for local development: run `php -S 127.0.0.1:8099 -t …`
      // (see README) or point PHP_ORIGIN at the deployed site.
      '/api': { target: process.env.PHP_ORIGIN ?? 'http://127.0.0.1:8099', changeOrigin: true },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
});
