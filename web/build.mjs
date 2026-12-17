// Frontend yig'ish: esbuild (Preact JSX), kod bo'linadi (muharrir va montaj alohida yuklanadi).
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

rmSync('public', { recursive: true, force: true });
mkdirSync('public/assets', { recursive: true });
const r = await build({
  entryPoints: ['web/src/main.jsx'],
  bundle: true, splitting: true, format: 'esm', minify: true, sourcemap: false,
  outdir: 'public/assets', entryNames: '[name]-[hash]', chunkNames: 'c-[hash]',
  jsx: 'automatic', jsxImportSource: 'preact', target: ['es2020', 'safari15'],
  metafile: true, logLevel: 'warning',
});
const main = Object.keys(r.metafile.outputs).find((k) => r.metafile.outputs[k].entryPoint === 'web/src/main.jsx').replace(/^public/, '');
const css = readFileSync('web/app.css', 'utf8');
const ch = createHash('sha1').update(css).digest('hex').slice(0, 8);
writeFileSync(`public/assets/app-${ch}.css`, css);
const html = readFileSync('web/index.html', 'utf8').replace('%JS%', main).replace('%CSS%', `/assets/app-${ch}.css`);
writeFileSync('public/index.html', html);
cpSync('web/static', 'public', { recursive: true });
// ffmpeg.wasm (montaj eksporti uchun, o'z domenimizdan)
mkdirSync('public/ffmpeg', { recursive: true });
cpSync('node_modules/@ffmpeg/ffmpeg/dist/esm', 'public/ffmpeg', { recursive: true, filter: (f) => !f.endsWith('.d.ts') && !f.endsWith('.d.mts') });
cpSync('node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js', 'public/ffmpeg/ffmpeg-core.js');
cpSync('node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm', 'public/ffmpeg/ffmpeg-core.wasm');
// Agent bilimi: bilim/**/*.js — kit kodlari (ES modul). Vercel funksiyani yig'ganda includeFiles dagi .js ni Babel bilan
// CommonJS ga o'giradi («use strict»; require("three") → three.cjs → brauzerda «process is not defined»). Asl matn JSON
// ichida saqlanadi (JSON o'girilmaydi) va /api/bilim .js so'ralganda shuni beradi.
{
  const { readdirSync } = await import('node:fs');
  const yur = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? yur(`${d}/${e.name}`) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : []));
  const asl = Object.fromEntries(yur('bilim').map((f) => [f.slice('bilim/'.length), readFileSync(f, 'utf8')]));
  writeFileSync('bilim/_kod-asl.json', JSON.stringify(asl));
  console.log('bilim/_kod-asl.json', Object.keys(asl).length, 'ta .js');
}
const kb = (n) => (n / 1024).toFixed(0) + ' KB';
for (const [k, v] of Object.entries(r.metafile.outputs)) if (k.endsWith('.js')) console.log(k.replace('public/', ''), kb(v.bytes));
