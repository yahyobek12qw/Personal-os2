// video.html → kadrlar (t bo'yicha) → ffmpeg; yoki tanlangan vaqtlar uchun PNG
import { chromium } from '/home/claude/video1/node_modules/playwright-core/index.mjs';
import { spawn } from 'child_process';
const [,, mode, a, b] = process.argv; // mode: 'png' t1,t2,... out_prefix | 'mp4' dur out.mp4
const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--disable-web-security'] });
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
await pg.goto('file:///home/claude/v9/avto/v/video.html'); await pg.waitForFunction(() => document.body.dataset.ok);
if (mode === 'png') {
  for (const t of a.split(',').map(Number)) { await pg.evaluate((t) => window.kadr(t), t); await pg.screenshot({ path: `${b}_${t.toFixed(2)}.jpg`, type: 'jpeg', quality: 85 }); }
} else {
  const dur = Number(a), N = Math.round(dur * 30);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', b], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < N; f++) {
    await pg.evaluate((t) => window.kadr(t), f / 30);
    const buf = await pg.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 150 === 0) console.log(f, '/', N, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
}
await br.close();
