// Eksport: video kadrlar WebCodecs (H.264, apparat tezlatish) bilan, ovoz OfflineAudioContext'da (real vaqtdan tez)
// aralashtiriladi va AAC'ga kodlanadi; MP4 — mp4-muxer. Qurilma AAC bilmasa — ovoz ffmpeg.wasm bilan qo'shiladi
// (video qayta kodlanmaydi). WebCodecs yo'q bo'lsa — MediaRecorder (real vaqtda).
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { asosiyJoy, dav, jamiVaqt, chizKadr, toliqOl, kl } from './dvigatel.js';

// ---------- ovoz ----------
const audioKesh = new Map();
async function audioBuf(dv, m, ac) {
  const k = m.id + ':' + ac.sampleRate;
  if (audioKesh.has(k)) return audioKesh.get(k);
  const src = dv.manba(m);
  let b = null;
  if (src) { try { const blob = await toliqOl(src); b = await ac.decodeAudioData(await blob.arrayBuffer()); } catch { b = null; } }
  audioKesh.set(k, b);
  return b;
}

export async function ovozAralash(p, dv, { rate = 48000, kanal = 2, jami, onHolat } = {}) {
  const T = Math.max(0.1, jami ?? jamiVaqt(p));
  const oc = new OfflineAudioContext(kanal, Math.ceil(T * rate) + 1, rate);
  const aj = asosiyJoy(p);
  const ishlar = [];
  aj.forEach((x, i) => { const kel = aj[i + 1]; ishlar.push([{ ...x.k, fadeIn: Math.max(x.k.fadeIn || 0, x.o), fadeOut: Math.max(x.k.fadeOut || 0, kel ? kel.o : 0) }, x.bosh, x.oxir]); });
  for (const x of p.qatlam) ishlar.push([x, x.bosh, x.bosh + dav(x)]);
  for (const x of p.audio) ishlar.push([x, x.bosh, Math.min(T, x.bosh + dav(x))]);
  let n = 0;
  for (const [x, bosh, oxir] of ishlar) {
    const m = p.media[x.m];
    n++; onHolat && onHolat(`Ovoz tayyorlanmoqda (${n}/${ishlar.length})`);
    if (!m || (m.tur !== 'video' && m.tur !== 'audio') || x.ovozsiz || (x.ovoz ?? 1) <= 0 || oxir <= bosh) continue;
    const buf = await audioBuf(dv, m, oc); if (!buf) continue;
    const tz = x.tezlik || 1, d = oxir - bosh, v = x.ovoz ?? 1;
    const s = oc.createBufferSource(); s.buffer = buf; s.playbackRate.value = tz;
    const g = oc.createGain();
    g.gain.setValueAtTime(x.fadeIn > 0 ? 0 : v, bosh);
    if (x.fadeIn > 0) g.gain.linearRampToValueAtTime(v, bosh + Math.min(x.fadeIn, d));
    if (x.fadeOut > 0) { g.gain.setValueAtTime(v, Math.max(bosh + Math.min(x.fadeIn || 0, d), oxir - x.fadeOut)); g.gain.linearRampToValueAtTime(0, oxir); }
    s.connect(g).connect(oc.destination);
    const ichki = Math.min(x.chiq - x.kir, buf.duration - x.kir, d * tz);
    if (ichki > 0) s.start(bosh, x.kir, ichki);
  }
  onHolat && onHolat('Ovoz aralashtirilmoqda…');
  return oc.startRendering();
}

export function wav(buf, kanal = buf.numberOfChannels) {
  const n = buf.length, rate = buf.sampleRate, b = new DataView(new ArrayBuffer(44 + n * kanal * 2));
  const yoz = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); };
  yoz(0, 'RIFF'); b.setUint32(4, 36 + n * kanal * 2, true); yoz(8, 'WAVE'); yoz(12, 'fmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, kanal, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate * kanal * 2, true); b.setUint16(32, kanal * 2, true); b.setUint16(34, 16, true); yoz(36, 'data'); b.setUint32(40, n * kanal * 2, true);
  const ch = Array.from({ length: kanal }, (_, i) => buf.getChannelData(Math.min(i, buf.numberOfChannels - 1)));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < kanal; c++) { b.setInt16(o, kl(ch[c][i], -1, 1) * 0x7fff, true); o += 2; }
  return new Blob([b.buffer], { type: 'audio/wav' });
}

// ---------- kodek tanlash ----------
async function videoKodek(W, H, fps, bitrate) {
  if (typeof VideoEncoder === 'undefined') return null;
  for (const c of ['avc1.640028', 'avc1.4d0028', 'avc1.640033', 'avc1.42e028', 'avc1.42001f']) {
    try { const r = await VideoEncoder.isConfigSupported({ codec: c, width: W, height: H, bitrate, framerate: fps }); if (r.supported) return c; } catch {}
  }
  return null;
}
async function aacBormi() {
  if (typeof AudioEncoder === 'undefined') return false;
  try { return (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 })).supported; } catch { return false; }
}
export async function imkoniyat() {
  return { video: !!(await videoKodek(1080, 1920, 30, 8e6)), aac: await aacBormi(), recorder: typeof MediaRecorder !== 'undefined' };
}

// Kadr tayyorligini kutish (seek tugashi) — eksport kadrlari qora chiqmasligi uchun
const kut = (ms) => new Promise((r) => setTimeout(r, ms));
async function tayyorKut(dv, p, t, ms = 4000) { const t0 = performance.now(); while (!dv.tayyormi(p, t) && performance.now() - t0 < ms) await kut(30); }

// Real vaqtli ijro bilan kadrlarni olish. Kadr kodlovchiga vaqt belgisi bilan beriladi (VFR emas — doimiy fps).
function kadrlarniOl(p, dv, W, H, fps, T, onKadr, onFoiz, bekor) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { alpha: false });
  const N = Math.max(1, Math.ceil(T * fps));
  return new Promise((ok, no) => {
    let k = 0, soat = 0, oxirgi = performance.now(), kutish = 0;
    const tick = async () => {
      try {
        if (bekor()) { dv.toxta(); return no(new Error('Bekor qilindi')); }
        const hozir = performance.now(); const dt = (hozir - oxirgi) / 1000; oxirgi = hozir;
        const t = Math.min(soat, T - 1e-3);
        dv.sinxron(p, t, true, true);
        // Kerakli videolar kadrga tayyor bo'lmasa — soat to'xtab turadi (qora kadr yo'q)
        if (!dv.tayyormi(p, t) && kutish < 2.5) { kutish += dt; return schedule(); }
        kutish = 0; soat += Math.min(dt, 0.1);
        let chizildi = false;
        while (k < N && k / fps <= soat) {
          if (!chizildi) { chizKadr(ctx, W, H, p, t, dv); chizildi = true; }
          await onKadr(cv, k);
          k++;
        }
        onFoiz(k / N);
        if (k >= N) { dv.toxta(); return ok(); }
        schedule();
      } catch (e) { dv.toxta(); no(e); }
    };
    const schedule = () => (document.hidden ? setTimeout(tick, 16) : requestAnimationFrame(tick));
    dv.sinxron(p, 0, false, true);
    tayyorKut(dv, p, 0).then(() => { oxirgi = performance.now(); schedule(); });
  });
}

let ffmpegP = null;
async function ffmpeg(log) {
  if (!ffmpegP) ffmpegP = (async () => { const yol = '/ffmpeg/index.js'; const mod = await import(/* @vite-ignore */ yol); const ff = new mod.FFmpeg(); await ff.load({ coreURL: '/ffmpeg/ffmpeg-core.js', wasmURL: '/ffmpeg/ffmpeg-core.wasm' }); return ff; })();
  const ff = await ffmpegP; ff.on('log', ({ message }) => log && log(message)); return ff;
}

// Asosiy eksport. Qaytaradi: { blob, mime, nom }
export async function eksport(p, dv, { olcham, fps = 30, onFoiz = () => {}, onHolat = () => {}, bekor = () => false }) {
  const [W, H] = olcham;
  const T = jamiVaqt(p);
  if (T < 0.2) throw new Error('Montaj bo‘sh');
  const bitrate = Math.round(W * H * fps * 0.14);
  const vk = await videoKodek(W, H, fps, bitrate);
  onHolat('Ovoz tayyorlanmoqda…');
  const aud = await ovozAralash(p, dv, { jami: T, onHolat });
  if (bekor()) throw new Error('Bekor qilindi');
  const aac = vk ? await aacBormi() : false;

  if (vk) {
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({ target, video: { codec: 'avc', width: W, height: H, frameRate: fps }, audio: aac ? { codec: 'aac', numberOfChannels: 2, sampleRate: 48000 } : undefined, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
    let xato = null;
    const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { xato = e; } });
    venc.configure({ codec: vk, width: W, height: H, bitrate, framerate: fps, latencyMode: 'quality', avc: { format: 'avc' } });
    if (aac) {
      onHolat('Ovoz kodlanmoqda…');
      const aenc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => { xato = e; } });
      aenc.configure({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 });
      const c0 = aud.getChannelData(0), c1 = aud.numberOfChannels > 1 ? aud.getChannelData(1) : c0;
      for (let i = 0; i < aud.length; i += 4800) {
        const n = Math.min(4800, aud.length - i), d = new Float32Array(n * 2);
        d.set(c0.subarray(i, i + n), 0); d.set(c1.subarray(i, i + n), n);
        aenc.encode(new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / 48000) * 1e6), data: d }));
      }
      await aenc.flush(); aenc.close();
    }
    onHolat('Video yozilmoqda…');
    await kadrlarniOl(p, dv, W, H, fps, T, async (cv, k) => {
      if (xato) throw xato;
      while (venc.encodeQueueSize > 8) await kut(4);
      const vf = new VideoFrame(cv, { timestamp: Math.round((k * 1e6) / fps), duration: Math.round(1e6 / fps) });
      venc.encode(vf, { keyFrame: k % (fps * 2) === 0 }); vf.close();
    }, onFoiz, bekor);
    onHolat('Yakunlanmoqda…');
    await venc.flush(); venc.close();
    if (xato) throw xato;
    muxer.finalize();
    let blob = new Blob([target.buffer], { type: 'video/mp4' });
    if (!aac && aud) {
      // Ovozni ffmpeg bilan qo'shamiz: video qayta kodlanmaydi (tez)
      onHolat('Ovoz qo‘shilmoqda (ffmpeg)…');
      const ff = await ffmpeg();
      await ff.writeFile('v.mp4', new Uint8Array(await blob.arrayBuffer()));
      await ff.writeFile('a.wav', new Uint8Array(await wav(aud, 2).arrayBuffer()));
      await ff.exec(['-i', 'v.mp4', '-i', 'a.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', 'out.mp4']);
      const out = await ff.readFile('out.mp4');
      blob = new Blob([out.buffer], { type: 'video/mp4' });
      for (const f of ['v.mp4', 'a.wav', 'out.mp4']) await ff.deleteFile(f).catch(() => {});
    }
    return { blob, mime: 'video/mp4', kengaytma: 'mp4' };
  }

  // Zaxira: MediaRecorder (real vaqtda)
  if (typeof MediaRecorder === 'undefined') throw new Error('Bu brauzerda video eksport qilib bo‘lmaydi');
  const mime = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d', { alpha: false });
  const ac = new AudioContext({ sampleRate: 48000 }); const dst = ac.createMediaStreamDestination();
  const st = new MediaStream([...cv.captureStream(fps).getVideoTracks(), ...dst.stream.getAudioTracks()]);
  const rec = new MediaRecorder(st, { mimeType: mime || undefined, videoBitsPerSecond: bitrate });
  const ch = []; rec.ondataavailable = (e) => e.data.size && ch.push(e.data);
  const tugadi = new Promise((r) => (rec.onstop = r));
  dv.sinxron(p, 0, false, true); await tayyorKut(dv, p, 0);
  const s = ac.createBufferSource(); s.buffer = aud; s.connect(dst);
  rec.start(500); s.start(); const t0 = performance.now();
  await new Promise((ok) => { const tick = () => { if (bekor()) return ok(); const t = (performance.now() - t0) / 1000; if (t >= T) return ok(); dv.sinxron(p, t, true, true); chizKadr(ctx, W, H, p, t, dv); onFoiz(t / T); document.hidden ? setTimeout(tick, 16) : requestAnimationFrame(tick); }; tick(); });
  rec.stop(); dv.toxta(); await tugadi; ac.close();
  if (bekor()) throw new Error('Bekor qilindi');
  const tur = (rec.mimeType || mime || 'video/webm').split(';')[0];
  return { blob: new Blob(ch, { type: tur }), mime: tur, kengaytma: tur.includes('mp4') ? 'mp4' : 'webm' };
}

// Avto-subtitr uchun ovoz: 16 kHz mono WAV (≤ 110 s)
export async function subtitrOvoz(p, dv) {
  const T = Math.min(jamiVaqt(p), 110);
  const b = await ovozAralash(p, dv, { rate: 16000, kanal: 1, jami: T });
  return wav(b, 1);
}
