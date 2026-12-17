#!/usr/bin/env python3
"""Raqobatchi videosini «ko'rish»: yuklab, kadrlar varag'i + subtitr + raqamlar (2026-11-28).

G'oya: bradautomates/claude-video (/watch, MIT) — video → kadrlar + vaqtli matn → agent ko'radi.
Bu o'z kodimiz: yt-dlp + ffmpeg + mavjud korish.py (hook.jpg, varaq_N.jpg, kesimlar.json).

Ishlatish:
  python3 raqobat.py royxat <akkaunt_yoki_playlist_url> [n=8]
      → oxirgi n video (ko'rish bo'yicha saralangan): url, sarlavha, ko'rish, davomiylik, sana — JSON
  python3 raqobat.py kor <video_url> [papka=rq]
      → papka/: meta.json, subtitr.txt, hook.jpg (0–3 s), varaq_N.jpg (1 kadr/s), kesimlar.json; ekranga qisqa JSON

Qoidalar (token): bitta video uchun faqat hook.jpg va varaq_1.jpg ni ko'r; kuniga ko'pi bilan 3 video.
Platformalar (bulutdagi agentda sinalgan, 2026-11-28):
  - TikTok — to'liq: video, hook, varaq, kesimlar, raqamlar.
  - YouTube — royxat ishlaydi; videoni yuklashni YouTube bulutdan bloklaydi («not a bot») — shunda
    zaxira: muqova + avto-kadrlar (~25/50/75 %) → yt_kadrlar.jpg; hook va kesim tezligi bo'lmaydi.
  - Instagram — ko'pincha 429/login: «xato» qaytadi, sahifani WebFetch bilan o'qing.
Cookie ishlatilmaydi.
Video faqat tahlil uchun: hech qayerga joylanmaydi va qayta ishlatilmaydi.
"""
import json, os, re, shutil, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
BILIM_URL = os.environ.get("STUDIYA_URL", "https://studiya-os.vercel.app") + "/api/bilim?f=media-kit/korish.py"


def ishla(cmd, timeout=600):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return subprocess.CompletedProcess(cmd, 124, "", "vaqt tugadi")


def ytdlp():
    """yt-dlp buyrug'ini qaytaradi; yo'q bo'lsa pip bilan o'rnatadi."""
    if shutil.which("yt-dlp"):
        return ["yt-dlp"]
    if ishla([sys.executable, "-m", "yt_dlp", "--version"]).returncode != 0:
        ishla([sys.executable, "-m", "pip", "install", "--break-system-packages", "-q", "yt-dlp"], timeout=300)
    return [sys.executable, "-m", "yt_dlp"]


def xato_izoh(matn, url):
    xl = [s for s in matn.splitlines() if s.startswith("ERROR")]
    matn = "\n".join(xl) or matn
    m = matn.lower()
    if "not a bot" in m:
        return "YouTube bulutdagi so'rovni «bot» deb to'xtatdi — video yuklanmaydi"
    if "instagram" in url and ("429" in m or "login" in m or "rate" in m or "empty media" in m):
        return "Instagram yopiq (429/login) — sahifani WebFetch bilan o'qing; video ko'rilmaydi"
    if "429" in m or "too many requests" in m:
        return "Platforma so'rovlarni cheklayapti (429) — keyinroq yoki boshqa video"
    if "private" in m or "login" in m or "sign in" in m:
        return "Video yopiq yoki kirish talab qiladi — boshqa videoni oling"
    if "duration" in m and "filter" in m:
        return "Video juda uzun (> 4 daqiqa) — qisqa videoni oling"
    return "Yuklanmadi: " + matn.strip().splitlines()[-1][:200] if matn.strip() else "Yuklanmadi"


def royxat(url, n=8):
    r = ishla(ytdlp() + ["--flat-playlist", "--playlist-end", str(n), "-J", "--no-warnings", url], timeout=180)
    if r.returncode != 0:
        print(json.dumps({"xato": xato_izoh(r.stderr, url)}, ensure_ascii=False)); return 1
    d = json.loads(r.stdout or "{}")
    out = []
    for e in d.get("entries") or []:
        u = e.get("url") or e.get("webpage_url") or ""
        if u and not u.startswith("http"):
            u = f"https://www.youtube.com/shorts/{e.get('id')}" if "youtube" in url else u
        sana = e.get("upload_date") or (time.strftime("%Y%m%d", time.gmtime(e["timestamp"])) if e.get("timestamp") else None)
        out.append({"url": u, "sarlavha": (e.get("title") or "")[:90], "korish": e.get("view_count"),
                    "davomiylik": e.get("duration"), "sana": sana})
    out.sort(key=lambda x: -(x["korish"] or 0))
    print(json.dumps({"akkaunt": d.get("uploader") or d.get("title"), "obunachi": d.get("channel_follower_count"),
                      "videolar": out}, ensure_ascii=False, indent=1))
    return 0


def vtt_matn(yol):
    """VTT → «[ss.s] matn» qatorlari; YouTube avto-subtitrining takror qatorlari olib tashlanadi."""
    qator, oxirgi, vaqt = [], "", None
    for s in open(yol, encoding="utf-8", errors="replace"):
        s = s.strip()
        m = re.match(r"(\d+):(\d+):(\d+)\.(\d+)\s+-->", s) or re.match(r"(\d+):(\d+)\.(\d+)\s+-->", s)
        if m:
            g = [int(x) for x in m.groups()]
            vaqt = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000 if len(g) == 4 else g[0] * 60 + g[1] + g[2] / 1000
            continue
        if not s or s.startswith(("WEBVTT", "Kind:", "Language:", "NOTE")) or s.isdigit():
            continue
        t = re.sub(r"<[^>]+>", "", s).strip()
        if t and t != oxirgi and vaqt is not None:
            qator.append(f"[{vaqt:5.1f}] {t}"); oxirgi = t
    return "\n".join(qator)


def korish_py():
    p = os.path.join(HERE, "korish.py")
    if os.path.exists(p):
        return p
    p = os.path.join(os.getcwd(), "korish.py")
    if not os.path.exists(p):
        key = os.environ.get("STUDIYA_AGENT_KEY", "")
        ishla(["curl", "-sf", "-H", f"Authorization: Bearer agent:{key}", BILIM_URL, "-o", p], timeout=60)
    return p


def yt_id(url):
    m = re.search(r"(?:shorts/|v=|youtu\.be/)([\w-]{11})", url)
    return m.group(1) if m else None


def yt_zaxira(vid, papka):
    """YouTube video yuklanmasa: muqova (oar2/hqdefault) + avto-kadrlar hq1–hq3 → yt_kadrlar.jpg."""
    from PIL import Image, ImageDraw
    rasm = []
    for nom, izoh in (("oar2", "muqova"), ("hqdefault", "muqova"), ("hq1", "~25 %"), ("hq2", "~50 %"), ("hq3", "~75 %")):
        p = os.path.join(papka, f"yt_{nom}.jpg")
        r = ishla(["curl", "-sf", "--max-time", "15", f"https://i.ytimg.com/vi/{vid}/{nom}.jpg", "-o", p], timeout=30)
        if r.returncode == 0 and os.path.exists(p) and os.path.getsize(p) > 2000:
            if nom == "hqdefault" and any(x[1] == "muqova" for x in rasm):
                continue
            rasm.append((p, izoh))
    if not rasm:
        return None
    h = 420
    ims = []
    for p, izoh in rasm:
        im = Image.open(p).convert("RGB")
        if im.width > im.height:  # Shorts 4:3 avto-kadrda vertikal kadr o'rtada (yon tomoni xira) — o'rtasini kesamiz
            w = int(im.height * 9 / 16); x0 = (im.width - w) // 2; im = im.crop((x0, 0, x0 + w, im.height))
        im = im.resize((int(im.width * h / im.height), h)); ims.append((im, izoh))
    c = Image.new("RGB", (sum(i.width + 6 for i, _ in ims) + 6, h + 36), (20, 20, 20)); d = ImageDraw.Draw(c); x = 6
    for im, izoh in ims:
        c.paste(im, (x, 30)); d.text((x + 4, 8), izoh, fill=(255, 255, 0)); x += im.width + 6
    out = os.path.join(papka, "yt_kadrlar.jpg"); c.save(out, quality=82)
    return out


def meta_yoz(papka):
    info = {}
    ij = os.path.join(papka, "video.info.json")
    if os.path.exists(ij):
        info = json.load(open(ij, encoding="utf-8"))
    meta = {k: info.get(k) for k in ("webpage_url", "title", "uploader", "channel_follower_count", "view_count", "like_count",
                                       "comment_count", "repost_count", "duration", "upload_date", "width", "height")}
    meta["tavsif"] = (info.get("description") or "")[:500]
    meta["teglar"] = (info.get("tags") or [])[:15]
    if meta.get("view_count") and meta.get("like_count"):
        meta["layk_ulushi_%"] = round(100 * meta["like_count"] / meta["view_count"], 2)
    json.dump(meta, open(os.path.join(papka, "meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return meta


def kor(url, papka="rq"):
    os.makedirs(papka, exist_ok=True)
    y = ytdlp()
    video = os.path.join(papka, "video.mp4")
    r = ishla(y + ["-f", "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/b[height<=720]/b",
                   "--merge-output-format", "mp4", "--match-filter", "duration <= 240", "--max-filesize", "120M",
                   "--no-playlist", "--no-warnings", "--write-info-json", "-o", os.path.join(papka, "video.%(ext)s"), url])
    if r.returncode != 0 or not os.path.exists(video):
        javob = {"url": url, "xato": xato_izoh(r.stderr + r.stdout, url)}
        vid = yt_id(url) if ("youtube" in url or "youtu.be" in url) else None
        if vid:
            meta = meta_yoz(papka)
            sheet = yt_zaxira(vid, papka)
            javob.update({"sarlavha": meta.get("title"), "akkaunt": meta.get("uploader"), "korish": meta.get("view_count"),
                          "zaxira": "YouTube bulutdan yuklashni bloklaydi: faqat muqova va avto-kadrlar (hook, kesim tezligi yo'q)",
                          "kor": [os.path.basename(sheet)] if sheet else []})
        print(json.dumps(javob, ensure_ascii=False, indent=1)); return 1
    # Subtitr (bo'lsa): asl til + en/uz/ru; xato bo'lsa ham davom etiladi
    ishla(y + ["--skip-download", "--no-playlist", "--no-warnings", "--write-subs", "--write-auto-subs",
               "--sub-langs", "uz,ru,en,en-orig,.*-orig", "--sub-format", "vtt", "-o", os.path.join(papka, "sub.%(ext)s"), url], timeout=180)
    subs = sorted(f for f in os.listdir(papka) if f.startswith("sub.") and f.endswith(".vtt"))
    matn = ""
    if subs:
        tanla = next((f for f in subs if "-orig" in f), None) or next((f for f in subs if re.search(r"\.(uz|ru|en)\.vtt$", f)), subs[0])
        matn = vtt_matn(os.path.join(papka, tanla))
    open(os.path.join(papka, "subtitr.txt"), "w", encoding="utf-8").write(matn or "(subtitr yo'q — ovoz matnini kadrdagi yozuvlardan va sarlavhadan taxmin qiling)")
    meta = meta_yoz(papka)
    k = ishla([sys.executable, korish_py(), video, papka], timeout=600)
    kes = {}
    try:
        kes = json.loads(k.stdout.strip().splitlines()[-1])
    except Exception:
        kes = {"xato": (k.stderr or "korish.py ishlamadi")[-200:]}
    print(json.dumps({"url": url, "sarlavha": meta.get("title"), "akkaunt": meta.get("uploader"), "korish": meta.get("view_count"),
                      "layk": meta.get("like_count"), "sana": meta.get("upload_date"), "davomiylik": meta.get("duration"),
                      "kesimlar": kes, "subtitr": matn[:400], "papka": os.path.abspath(papka),
                      "kor": ["hook.jpg", "varaq_1.jpg"]}, ensure_ascii=False, indent=1))
    return 0


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in ("royxat", "kor"):
        print(__doc__); sys.exit(2)
    if sys.argv[1] == "royxat":
        sys.exit(royxat(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 8))
    sys.exit(kor(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "rq"))
