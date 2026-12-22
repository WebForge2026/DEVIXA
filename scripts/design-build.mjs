/** Install the supplied design into the existing multilingual build. */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

for (const dir of ['assets', 'css', 'js']) cpSync(`devixa/${dir}`, `dist/design/${dir}`, { recursive: true });
cpSync('scripts/design-runtime.js', 'dist/design/runtime.js');
for (const font of ['manrope', 'unbounded', 'jetbrains-mono']) {
  mkdirSync(`dist/design/fonts/${font}`, { recursive: true });
  cpSync(`node_modules/@fontsource-variable/${font}/index.css`, `dist/design/fonts/${font}/index.css`, { recursive: true });
  cpSync(`node_modules/@fontsource-variable/${font}/files`, `dist/design/fonts/${font}/files`, { recursive: true });
}
const slugs = ['snow-school', 'modelo-mes', 'manwalt', 'vinaro', 'klinikplan', 'frachtpilot', 'documind', 'baltica-stay'];
for (const lang of ['bg', 'en', 'de']) {
  const prefix = lang === 'bg' ? '' : `${lang}/`;
  for (const page of ['', ...slugs.map(slug => `projects/${slug}.html`)]) {
    const source = `${prefix}${page || 'index.html'}`;
    const out = page ? `dist/${lang}/${page}` : `dist/${lang}.html`;
    const original = new URL(source, 'https://design.local/');
    let html = readFileSync(`devixa/${source}`, 'utf8');
    html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet">/, ['manrope', 'unbounded', 'jetbrains-mono'].map(font => `<link rel="stylesheet" href="/design/fonts/${font}/index.css">`).join('\n'));
    html = html.replace(/\b(href|src)="([^"]+)"/g, (whole, attr, value) => {
      if (value.startsWith('#') || /^(?:mailto:|tel:|data:|javascript:)/i.test(value)) return whole;
      const u = new URL(value, original);
      if (u.origin === 'https://devixa.de') return `${attr}="${u.pathname}${u.search}${u.hash}"`;
      if (u.origin !== 'https://design.local') return whole;
      const path = u.pathname.slice(1);
      if (/^(assets|css|js)\//.test(path)) return `${attr}="/design/${path}${u.search}${u.hash}"`;
      const match = /^(?:(en|de)\/)?(?:projects\/([^/]+\.html))?$/.exec(path);
      if (match) return `${attr}="/${match[1] || 'bg'}${match[2] ? `/projects/${match[2]}` : ''}${u.hash}"`;
      return whole;
    });
    html = html.replace('</body>', '<script src="/design/runtime.js" defer></script>\n</body>');
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, html);
  }
}
console.log('design-build: installed 3 home pages and 24 project pages');
