// node render5.js <sahifa.html> <chiqish> stills 0,1.2,… | frames <fps> <dur> <ishchi> <jami> | tekshir (mashinalar to'qnashuvi, window.TOQNASHUV)   (v4 papkasida, server 8766)
const puppeteer = require('puppeteer-core'); const fs = require('fs');
(async () => {
  const [sahifa, out, mode, a1, a2, a3, a4] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-dev-shm-usage', '--window-size=1080,1920'] });
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('PAGEERR', e.message.slice(0, 300)));
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:8766/${sahifa}`, { waitUntil: 'load', timeout: 300000 }); await page.waitForFunction('window.READY', { timeout: 600000 });
  const shot = async (t, name) => { await page.evaluate((t) => window.setT(t), t); await page.screenshot({ path: `${out}/${name}`, type: 'jpeg', quality: 93, clip: { x: 0, y: 0, width: 1080, height: 1920 } }); };
  if (mode === 'tekshir') { const r = await page.evaluate(() => (window.TOQNASHUV ? window.TOQNASHUV() : null)); console.log(r ? `TOQNASHUV ${r.soni}${r.soni ? ' — ' + r.juftlar.join('; ') : ''}` : 'TOQNASHUV tekshiruvi yo\'q (window.TOQNASHUV)'); await browser.close(); process.exitCode = r && r.soni ? 2 : 0; return; }
  if (mode === 'stills') { for (const t of a1.split(',').map(Number)) await shot(t, `s_${t.toFixed(2).padStart(5, '0')}.jpg`); }
  else { const fps = +a1, dur = +a2, w = +a3, n = +a4, total = Math.round(fps * dur); for (let f = w; f < total; f += n) { const fn = `f_${String(f).padStart(5, '0')}.jpg`; if (!fs.existsSync(`${out}/${fn}`)) await shot(f / fps, fn); } }
  await browser.close();
})();
