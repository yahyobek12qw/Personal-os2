# Real media qidirish va yuklash (litsenziya bilan): Wikimedia Commons (foto, video), Mixkit (bepul stok video).
# python3 media.py commons "so'rov" [n]          — ro'yxat
# python3 media.py cget "File:Nom.jpg" chiqish.jpg [kenglik]   — yuklash + manbalar.json ga yozish
# python3 media.py cvideo "File:Nom.webm" chiqish.webm [480p|720p]
# python3 media.py mixkit "so'z"                — ro'yxat (id, nom)
# python3 media.py mget ID chiqish.mp4 [720|1080]
# --- Kalitli manbalar (kalitlar faqat Vercel'da, Studiya OS /api/stok orqali; muhit: STUDIYA_AGENT_KEY, STUDIYA_LOYIHA=<loyiha nomi yoki id>) ---
# Har yuklash (barcha buyruqlar) Tahlil → Resurslar'ga «ishlatildi» deb yoziladi (agent kaliti bo'lsa).
# python3 media.py stok pixabay|unsplash|openverse "so'rov" [foto|video|audio] [vertikal|gorizontal] [n]  — ro'yxat (stok_oxirgi.json)
# python3 media.py sget N chiqish.jpg|mp4      — oxirgi ro'yxatdan N-chi natijani yuklash (Unsplash: download trigger) + manbalar.json
# --- Kalitsiz manbalar ---
# python3 media.py coverr "so'z"                — Coverr video ro'yxati (AI kliplar chiqarib tashlanadi)
# python3 media.py cvget SLUG chiqish.mp4 [1080p|720p]
# python3 media.py nasa "so'z" [video|image]    — NASA kutubxonasi (jamoat mulki)
# python3 media.py nget NASA_ID chiqish [orig|large|medium]
# python3 media.py prelinger "so'z"             — archive.org Prelinger arxivi (eski filmlar)
# python3 media.py aget IDENTIFIER chiqish.mp4  — archive.org fayli (mp4/ogv)
import sys, json, re, os, urllib.parse, urllib.request
UA = 'StudiyaBot/1.0 (Yahyobek content studio; https://github.com)'
API = 'https://commons.wikimedia.org/w/api.php'


def get(url, binary=False):
    import time, urllib.error
    for k in range(7):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=90).read()
            time.sleep(1.2); return r if binary else r.decode()
        except urllib.error.HTTPError as e:
            if e.code != 429 or k == 6: raise
            w = int(e.headers.get('Retry-After') or 0) or 4 * (k + 1); time.sleep(min(w, 40))


def q(params):
    return json.loads(get(API + '?' + urllib.parse.urlencode({**params, 'format': 'json'})))


def toza(h):
    return re.sub(r'<[^>]+>', '', h or '').strip()[:80]


STUDIYA = os.environ.get('STUDIYA_URL', 'https://studiya-os.vercel.app')
LOYIHA = os.environ.get('STUDIYA_LOYIHA', '')  # brend id yoki nomi (masalan «Kino») — Tahlil'da loyiha bo'yicha hisob


def ishlat(fayl, d):
    # Tahlil → Resurslar: qaysi manbadan qaysi loyihaga nechta media ishlatilgani (ixtiyoriy, xato bo'lsa jim)
    kalit = os.environ.get('STUDIYA_AGENT_KEY')
    if not kalit: return
    nom = str(d.get('nom', '')); mb = d.get('stok_manba') or (nom.split(' ')[0].split('#')[0].strip().lower() if nom else 'boshqa')
    if nom.startswith('File:'): mb = 'commons'
    tur = 'video' if fayl.lower().endswith(('.mp4', '.webm', '.mov', '.ogv')) else 'audio' if fayl.lower().endswith(('.mp3', '.wav', '.ogg')) else 'foto'
    par = {'ishlat': 1, 'manba': mb, 'tur': tur, 'id': d.get('id') or nom, 'sahifa': d.get('manba') or '', 'muallif': d.get('muallif') or '', 'litsenziya': d.get('litsenziya') or '', 'korinish': d.get('korinish') or '', 'loyiha': LOYIHA}
    try: urllib.request.urlopen(urllib.request.Request(STUDIYA + '/api/stok?' + urllib.parse.urlencode(par), headers={'Authorization': 'Bearer agent:' + kalit}), timeout=20).read()
    except Exception: pass


def manba(fayl, d):
    p = 'manbalar.json'; L = json.load(open(p)) if os.path.exists(p) else []
    L = [x for x in L if x['fayl'] != fayl] + [{'fayl': fayl, **{k: v for k, v in d.items() if k not in ('stok_manba', 'korinish', 'id')}}]; json.dump(L, open(p, 'w'), ensure_ascii=False, indent=1)
    ishlat(fayl, d)


def info(title, width=None):
    p = {'action': 'query', 'titles': title, 'prop': 'imageinfo', 'iiprop': 'url|size|mime|extmetadata'}
    if width: p['iiurlwidth'] = width
    pg = list(q(p)['query']['pages'].values())[0]; ii = pg['imageinfo'][0]; m = ii.get('extmetadata', {})
    return ii, {'manba': ii['descriptionurl'], 'litsenziya': toza(m.get('LicenseShortName', {}).get('value')), 'muallif': toza(m.get('Artist', {}).get('value')), 'sana': toza(m.get('DateTimeOriginal', {}).get('value'))}


cmd = sys.argv[1]
if cmd == 'commons':
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 10
    r = q({'action': 'query', 'generator': 'search', 'gsrsearch': sys.argv[2], 'gsrnamespace': 6, 'gsrlimit': n, 'prop': 'imageinfo', 'iiprop': 'size|mime|extmetadata'})
    for pg in sorted(r.get('query', {}).get('pages', {}).values(), key=lambda x: x.get('index', 0)):
        ii = pg['imageinfo'][0]; m = ii.get('extmetadata', {})
        print(f"{pg['title']} | {ii['width']}x{ii['height']} {ii['mime']} | {toza(m.get('LicenseShortName', {}).get('value'))} | {toza(m.get('Artist', {}).get('value'))[:40]}")
elif cmd == 'cget':
    t, out = sys.argv[2], sys.argv[3]; w = int(sys.argv[4]) if len(sys.argv) > 4 else 1600
    ii, d = info(t, w); url = ii.get('thumburl') or ii['url']
    open(out, 'wb').write(get(url, True)); manba(out, {'nom': t, **d}); print('ok', out, d['litsenziya'], d['muallif'])
elif cmd == 'cvideo':
    t, out = sys.argv[2], sys.argv[3]; sifat = sys.argv[4] if len(sys.argv) > 4 else '480p'
    ii, d = info(t)
    r = q({'action': 'query', 'titles': t, 'prop': 'videoinfo', 'viprop': 'derivatives'})
    der = list(r['query']['pages'].values())[0]['videoinfo'][0].get('derivatives', [])
    url = next((x['src'] for x in der if sifat in x['src'] and x['src'].endswith('.webm')), None) or ii['url']
    open(out, 'wb').write(get(url, True)); manba(out, {'nom': t, **d}); print('ok', out, url[-60:], d['litsenziya'])
elif cmd == 'mixkit':
    h = get('https://mixkit.co/free-stock-video/discover/' + urllib.parse.quote(sys.argv[2].replace(' ', '-')) + '/')
    for s in sorted(set(re.findall(r'/free-stock-video/([a-z0-9-]+)-(\d+)/', h)))[:40]: print(s[1], s[0])
elif cmd == 'mget':
    i, out = sys.argv[2], sys.argv[3]; k = sys.argv[4] if len(sys.argv) > 4 else '720'
    open(out, 'wb').write(get(f'https://assets.mixkit.co/videos/{i}/{i}-{k}.mp4', True)); manba(out, {'nom': f'Mixkit #{i}', 'manba': f'https://mixkit.co/free-stock-video/{i}/', 'litsenziya': 'Mixkit Free License', 'muallif': 'Mixkit'}); print('ok', out)
elif cmd == 'stok':
    kalit = os.environ.get('STUDIYA_AGENT_KEY')
    if not kalit: sys.exit('STUDIYA_AGENT_KEY muhitda yo\'q')
    mb, so = sys.argv[2], sys.argv[3]; tur = sys.argv[4] if len(sys.argv) > 4 else 'foto'
    yo = sys.argv[5] if len(sys.argv) > 5 else ''; n = sys.argv[6] if len(sys.argv) > 6 else '20'
    url = STUDIYA + '/api/stok?' + urllib.parse.urlencode({'manba': mb, 'q': so, 'tur': tur, 'yo': yo, 'n': n, 'loyiha': LOYIHA})
    d = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={'Authorization': 'Bearer agent:' + kalit}), timeout=60).read())
    json.dump(d['natija'], open('stok_oxirgi.json', 'w'), ensure_ascii=False, indent=1)
    for i, x in enumerate(d['natija']): print(i, x['manba'], x['id'], f"{x.get('w')}x{x.get('h')}", (str(x.get('davomiylik') or '') + 's') if x.get('davomiylik') else '', '|', (x.get('muallif') or '')[:24], '|', (x.get('izoh') or '')[:60])
elif cmd == 'sget':
    L = json.load(open('stok_oxirgi.json')); x = L[int(sys.argv[2])]; out = sys.argv[3]; u = x['yuklash']
    if x.get('unsplash_dl'):
        kalit = os.environ['STUDIYA_AGENT_KEY']; url = STUDIYA + '/api/stok?' + urllib.parse.urlencode({'dl': x['unsplash_dl'], 'loyiha': LOYIHA})
        u = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={'Authorization': 'Bearer agent:' + kalit}), timeout=60).read())['url']
    open(out, 'wb').write(get(u, True)); manba(out, {'nom': f"{x['manba']} #{x['id']}", 'manba': x['sahifa'], 'litsenziya': x['litsenziya'], 'muallif': x.get('muallif'), 'muallif_url': x.get('muallif_url'), 'stok_manba': x['manba'], 'id': x['id'], 'korinish': x.get('korinish')}); print('ok', out, x['litsenziya'], x.get('muallif'))
elif cmd == 'coverr':
    h = get('https://coverr.co/s?q=' + urllib.parse.quote(sys.argv[2]))
    for s_ in sorted(set(re.findall(r'cdn\.coverr\.co/videos/([\w-]+)/', h))):
        if 'ai-generation' not in s_ and not s_.startswith('user-ai'): print(s_)
elif cmd == 'cvget':
    sl, out = sys.argv[2], sys.argv[3]; k = sys.argv[4] if len(sys.argv) > 4 else '1080p'
    open(out, 'wb').write(get(f'https://cdn.coverr.co/videos/{sl}/{k}.mp4', True)); manba(out, {'nom': f'Coverr {sl}', 'manba': f'https://coverr.co/videos/{sl}', 'litsenziya': 'Coverr License (bepul)', 'muallif': 'Coverr'}); print('ok', out)
elif cmd == 'nasa':
    t = sys.argv[3] if len(sys.argv) > 3 else 'image'
    d = json.loads(get('https://images-api.nasa.gov/search?' + urllib.parse.urlencode({'q': sys.argv[2], 'media_type': t})))
    for it in d['collection']['items'][:30]: x = it['data'][0]; print(x['nasa_id'], '|', x.get('date_created', '')[:10], '|', x.get('title', '')[:70])
elif cmd == 'nget':
    i, out = sys.argv[2], sys.argv[3]; k = sys.argv[4] if len(sys.argv) > 4 else 'orig'
    L = [x['href'] for x in json.loads(get('https://images-api.nasa.gov/asset/' + urllib.parse.quote(i)))['collection']['items']]
    u = next((x for x in L if f'~{k}.' in x), L[0]).replace('http://', 'https://')
    open(out, 'wb').write(get(u, True)); manba(out, {'nom': f'NASA {i}', 'manba': f'https://images.nasa.gov/details/{i}', 'litsenziya': 'NASA media (odatda mualliflik huquqisiz)', 'muallif': 'NASA'}); print('ok', out, u[-40:])
elif cmd == 'prelinger':
    d = json.loads(get('https://archive.org/advancedsearch.php?' + urllib.parse.urlencode({'q': f'collection:prelinger AND ({sys.argv[2]})', 'fl[]': ['identifier', 'title', 'year'], 'rows': 30, 'output': 'json'}, doseq=True)))
    for x in d['response']['docs']: print(x['identifier'], '|', x.get('year', ''), '|', str(x.get('title', ''))[:70])
elif cmd == 'aget':
    i, out = sys.argv[2], sys.argv[3]; m = json.loads(get('https://archive.org/metadata/' + i))
    f = sorted([x for x in m.get('files', []) if x['name'].lower().endswith(('.mp4', '.ogv'))], key=lambda x: (not x['name'].lower().endswith('.mp4'), -int(x.get('size', 0) or 0)))
    if not f: sys.exit('video fayl topilmadi')
    open(out, 'wb').write(get(f"https://archive.org/download/{i}/{urllib.parse.quote(f[0]['name'])}", True))
    manba(out, {'nom': m.get('metadata', {}).get('title', i), 'manba': f'https://archive.org/details/{i}', 'litsenziya': str(m.get('metadata', {}).get('licenseurl', 'archive.org — litsenziyani tekshiring')), 'muallif': str(m.get('metadata', {}).get('creator', ''))}); print('ok', out, f[0]['name'])
