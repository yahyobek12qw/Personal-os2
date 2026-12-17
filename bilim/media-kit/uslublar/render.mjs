// node render.mjs <html> <out.mp4|png:t1,t2> [dur] — window.kadr(t) bo'yicha kadrlar → MP4 (30 fps)
import { chromium } from 'playwright-core';
import { spawn } from 'child_process';
const [,, html, out, durS] = process.argv;
const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await pg.goto('file://' + html); await pg.waitForFunction(() => document.body.dataset.ok, null, { timeout: 30000 });
if (out.startsWith('png:')) {
  for (const t of out.slice(4).split(',').map(Number)) { await pg.evaluate((t) => window.kadr(t), t); await pg.screenshot({ path: html.replace(/\.html$/, '') + `_${t.toFixed(1)}.jpg`, type: 'jpeg', quality: 85 }); }
} else {
  const N = Math.round(Number(durS || 10) * 30);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < N; f++) {
    await pg.evaluate((t) => window.kadr(t), f / 30);
    const buf = await pg.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 100 === 0) console.log(f, '/', N, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
}
console.log('xatolar:', JSON.stringify(errs).slice(0, 400));
await br.close();
