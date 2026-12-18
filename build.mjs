// Build a single self-contained HTML file (dist/index.html) by inlining src/style.css and the src/*.js scripts.
// Usage: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
let html = read('./index.html');
html = html.replace('<link rel="stylesheet" href="src/style.css">', () => `<style>\n${read('./src/style.css')}</style>`);
html = html.replace(/<!-- build:scripts -->[\s\S]*?<!-- \/build:scripts -->/, block => {
  const files = [...block.matchAll(/src="([^"]+)"/g)].map(m => m[1]);
  return files.map(f => `<script>\n/* ${f} */\n${read('./' + f)}</script>`).join('\n');
});
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/index.html', import.meta.url), html);
console.log('dist/index.html', html.length, 'bytes');
