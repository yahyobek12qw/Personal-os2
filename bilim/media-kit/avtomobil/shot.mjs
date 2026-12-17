import { chromium } from '/home/claude/video1/node_modules/playwright-core/index.mjs';
const [,, inp, out] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--allow-file-access-from-files','--disable-web-security'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto('file://' + inp); await p.waitForFunction(() => document.body.dataset.ok);
console.log('font', await p.evaluate(() => document.body.dataset.ok));
await p.screenshot({ path: out, type: 'png' }); await b.close();
