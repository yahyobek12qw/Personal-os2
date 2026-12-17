// node render.js <page.html> <outDir> <mode: stills|frames> [times csv | fps dur worker nworkers]
const puppeteer = require('puppeteer-core');
const fs = require('fs');
(async () => {
  const [page_, out, mode, a1, a2, a3, a4] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--window-size=1080,1920'],
  });
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('PAGE', m.type(), m.text()); });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:8765/' + page_, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.READY === true', { timeout: 180000 });
  const WARP = process.env.WARP ? JSON.parse(fs.readFileSync(process.env.WARP)) : null;
  const wt = (T) => { if (!WARP) return T; const X = WARP.new, Y = WARP.old; if (T <= X[0]) return Y[0]; for (let i = 0; i < X.length - 1; i++) if (T <= X[i + 1]) return Y[i] + (Y[i + 1] - Y[i]) * (T - X[i]) / (X[i + 1] - X[i]); return Y[Y.length - 1]; };
  const shot = async (t, name) => {
    await page.evaluate((t) => window.setT(t), wt(t));
    await page.screenshot({ path: `${out}/${name}`, type: 'jpeg', quality: 94, clip: { x: 0, y: 0, width: 1080, height: 1920 } });
  };
  const t0 = Date.now();
  if (mode === 'stills') {
    for (const t of a1.split(',').map(Number)) await shot(t, `s_${t.toFixed(2)}.jpg`);
  } else {
    const fps = +a1, dur = +a2, w = +a3, n = +a4; const total = Math.round(fps * dur);
    for (let f = w; f < total; f += n) {
      const fn = `f_${String(f).padStart(5, '0')}.jpg`;
      if (fs.existsSync(`${out}/${fn}`)) continue;
      await shot(f / fps, fn);
      if (f % 30 === w) console.log(`w${w} f${f}/${total} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }
  console.log('done', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await browser.close();
})();
