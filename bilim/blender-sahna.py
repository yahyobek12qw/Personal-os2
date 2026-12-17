# blender-sahna.py — Studiya OS "Blender 3D" va "Blender diorama" uslublari uchun bpy kutubxonasi (bulutda, GPU'siz).
# O'rnatish (bir marta, ~2 daqiqa):  uv venv -p 3.11 .venv && uv pip install -p .venv bpy==5.0.1
# Ishlatish: shu faylni loyihaga sahna3d.py qilib saqlang, yoniga kadrlar.py yozing:
#     import sys; sys.argv += ["--format", "shorts"]   # yoki "uzun"; diorama uchun "--lowpoly"; tez sinov uchun "--tez"
#     from sahna3d import *
#     xona(); eshik(-1.15); deraza(1.0, tun=True); soat(-0.05, 2.45, 23, 40); gilam(); korpacha(0.95, 1.25); xontaxta(0.15, -0.05)
#     a = qahramon("Mehmon", (-1.05, 1.75), kiyim="palto", bosh_kiyim="kepka", moylov=True, ifoda="xursand", qol_o="silkitish")
#     b = qahramon("Mezbon", (0.95, 1.3), poza="otirish", kiyim="nimcha", bosh_kiyim="doppi", ifoda="charchagan", qol_ch="piyola", yaw=-30)
#     yoruglik("tun_xona"); k = kamera((-0.12, -2.55, 1.35), (-0.1, 1.2, 1.0))
#     kadr("01", lambda: (poza(a, bosh=20), kamera_joy(k, (-0.12, -2.55, 1.35), (-0.1, 1.2, 1.0))))
#     kadr("02", lambda: (poza(b, bosh=-10, egilish=8), kamera_joy(k, (0.6, -0.6, 1.2), b["bosh_markaz"], lens=40)))
#     animatik([("01", 3.0, "zoom_in"), ("02", 2.5, "chapga")], "ish/animatik.mp4", ovoz="ovoz.wav")
#   .venv/bin/python kadrlar.py   → ish/kadr_01.png … va ish/animatik.mp4
# Loy (claymation) uchun: sys.argv += ["--loy"] — barcha materiallar plastilin, animatik 12 fps (stop-motion).
# Vaqt (2 CPU): --tez ~20 s/kadr (sinov), oddiy (50% + denoise) ~1–1,5 daqiqa/kadr, lowpoly ~2 baravar tez.
# Bulutda to'liq animatsiya qilinmaydi: har kadr — poza + kamera; harakat animatik() dagi kamera siljishi va o'tishlardan.
# Qoidalar: qahramon kameraga qaragan tomoni −Y; o'lchov — metr; pol z=0; orqa devor y=2.3. Ranglar hex ("#e7a97f").
import bpy, math, sys, os, subprocess
from mathutils import Vector, Euler

def _arg(n, d=None):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv and sys.argv.index(n) + 1 < len(sys.argv) else d
FORMAT = _arg("--format", "shorts")
LOW = "--lowpoly" in sys.argv
LOY = "--loy" in sys.argv and not LOW   # claymation: plastilin, barmoq izlari, qattiq stol yorug'i, 12 fps animatik
TEZ = "--tez" in sys.argv or bool(os.environ.get("PREVIEW"))
ISH = _arg("--ish", "ish")
SEG = 10 if LOW else 40
os.makedirs(ISH, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------------- materiallar ----------------
_mats = {}
def hexc(h):
    if not isinstance(h, str): return h
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

def mat(rang, rough=0.6, sss=0.0, sheen=0.0, emit=0.0, metal=0.0, nom=None):
    """rang: hex. Bir xil parametrli material qayta ishlatiladi."""
    key = nom or f"{rang}|{rough}|{sss}|{sheen}|{emit}|{metal}"
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(key[:60]); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]; rgb = hexc(rang)
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if sss and not LOW:
        b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (0.9, 0.35, 0.2); b.inputs["Subsurface Scale"].default_value = 0.03
    if sheen: b.inputs["Sheen Weight"].default_value = sheen
    if emit: b.inputs["Emission Color"].default_value = (*rgb, 1); b.inputs["Emission Strength"].default_value = emit
    if LOY and not emit: _plastilin(m, b)
    _mats[key] = m; return m

def _plastilin(m, b):
    """Loy: mat yuza, ozgina SSS, barmoq izi (Voronoi) va notekislik (Noise) bump."""
    nt = m.node_tree; N = nt.nodes.new
    b.inputs["Roughness"].default_value = max(0.55, b.inputs["Roughness"].default_value); b.inputs["Metallic"].default_value = 0
    b.inputs["Sheen Weight"].default_value = 0.0
    b.inputs["Subsurface Weight"].default_value = 0.08; b.inputs["Subsurface Radius"].default_value = (0.8, 0.4, 0.25); b.inputs["Subsurface Scale"].default_value = 0.02
    tc = N("ShaderNodeTexCoord"); no = N("ShaderNodeTexNoise"); vo = N("ShaderNodeTexVoronoi"); b1 = N("ShaderNodeBump"); b2 = N("ShaderNodeBump")
    no.inputs["Scale"].default_value = 5.0; no.inputs["Detail"].default_value = 8.0; no.inputs["Roughness"].default_value = 0.6
    vo.inputs["Scale"].default_value = 22.0
    b1.inputs["Strength"].default_value = 0.7; b1.inputs["Distance"].default_value = 0.012
    b2.inputs["Strength"].default_value = 0.35; b2.inputs["Distance"].default_value = 0.006
    # rangning ozgina notekisligi (qo'lda aralashtirilgan plastilin)
    hs = N("ShaderNodeHueSaturation"); hs.inputs["Value"].default_value = 1.0
    base = tuple(b.inputs["Base Color"].default_value); hs.inputs["Color"].default_value = base
    mr = N("ShaderNodeMapRange"); mr.inputs["To Min"].default_value = 0.9; mr.inputs["To Max"].default_value = 1.08
    L = nt.links.new
    L(tc.outputs["Object"], no.inputs["Vector"]); L(tc.outputs["Object"], vo.inputs["Vector"])
    L(no.outputs["Fac"], b1.inputs["Height"]); L(vo.outputs["Distance"], b2.inputs["Height"]); L(b1.outputs["Normal"], b2.inputs["Normal"])
    L(b2.outputs["Normal"], b.inputs["Normal"])
    L(no.outputs["Fac"], mr.inputs["Value"]); L(mr.outputs["Result"], hs.inputs["Value"]); L(hs.outputs["Color"], b.inputs["Base Color"])

# ---------------- guruhlar (qahramon qismlari bitta "ildiz"ga bog'lanadi) ----------------
_GR = []
def guruh(nom, p, ota_obj=None):
    e = bpy.data.objects.new(nom, None); e.location = p; sc.collection.objects.link(e)
    if ota_obj is None and _GR: ota_obj = _GR[-1]
    if ota_obj is not None: _ota(e, ota_obj)
    bpy.context.view_layer.update(); return e
def _ota(o, e):
    o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
class ichida:
    def __init__(s, e): s.e = e
    def __enter__(s): _GR.append(s.e); return s.e
    def __exit__(s, *a): _GR.pop()

# ---------------- primitivlar ----------------
def _smooth(o, sub=1):
    for pl in o.data.polygons: pl.use_smooth = not LOW
    if sub and not LOW:
        m = o.modifiers.new("s", 'SUBSURF'); m.levels = sub; m.render_levels = sub
    return o
def put(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    if _GR: _ota(o, _GR[-1])
    return o
def sphere(p, r, m, sc_=(1, 1, 1), rot=(0, 0, 0), sub=1):
    if LOW: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=p)
    else: bpy.ops.mesh.primitive_uv_sphere_add(segments=SEG, ring_count=SEG // 2, radius=r, location=p)
    o = bpy.context.object; o.scale = sc_; o.rotation_euler = rot
    if LOY and r > 0.03:   # qo'lda yasalgan notekislik
        t = bpy.data.textures.get("loy_tx") or bpy.data.textures.new("loy_tx", 'CLOUDS'); t.noise_scale = 0.35
        d = o.modifiers.new("d", 'DISPLACE'); d.texture = t; d.strength = r * 0.05; d.mid_level = 0.5
    return put(_smooth(o, 0 if LOW else sub), m)
def box(p, s, m, bev=0.02, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=p); o = bpy.context.object; o.scale = (s[0] / 2, s[1] / 2, s[2] / 2); o.rotation_euler = rot
    bpy.ops.object.transform_apply(scale=True)
    if LOY and bev is not None: bev = max(bev, min(s) * 0.18, 0.012)
    if bev and not LOW: b = o.modifiers.new("b", 'BEVEL'); b.width = bev; b.segments = 4 if LOY else 3
    return put(o, m)
def cyl(p, r, h, m, verts=None, rot=(0, 0, 0), r2=None):
    v = verts or (8 if LOW else 40)
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=h, location=p, rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r2, depth=h, location=p, rotation=rot)
    o = bpy.context.object
    if not LOW: b = o.modifiers.new("b", 'BEVEL'); b.width = min(r, h) * 0.15; b.segments = 3
    for pl in o.data.polygons: pl.use_smooth = not LOW
    return put(o, m)
def capsule(a, b, r, m, r2=None):
    a, b = Vector(a), Vector(b); d = b - a; mid = (a + b) / 2
    o = cyl(mid, r, d.length, m, rot=d.to_track_quat('Z', 'Y').to_euler(), r2=r2)
    sphere(a, r, m, sub=0); sphere(b, r2 if r2 else r, m, sub=0); return o
def tube(points, r, m):
    cu = bpy.data.curves.new("t", 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2 if LOW else 5
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for bp, p in zip(sp.bezier_points, points): bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new("t", cu); sc.collection.objects.link(o); o.data.materials.append(m)
    if _GR: _ota(o, _GR[-1])
    return o

# ---------------- xona va buyumlar (o'zbek uyi) ----------------
DEVOR_Y = 2.3
def xona(devor="#d9bf98", panel="#b9805a", pol="#8a5a3a", eni=7.0):
    """Orqa devor (y=2.3), chap devor, pol, pastki panel. lowpoly: kesilgan maket (diorama)."""
    W = mat(devor, 0.95); X = 0.1 if LOW else 0; RW = 4.6 if LOW else eni
    box((X, DEVOR_Y + 0.05, 1.5 if LOW else 2.4), (RW, 0.1, 3.0 if LOW else 4.8), W, 0)
    box((X, DEVOR_Y - 0.01, 0.45), (RW, 0.04, 0.9), mat(panel, 0.8), 0)
    box((X, DEVOR_Y - 0.03, 0.92), (RW, 0.05, 0.05), mat("#5e3a22", 0.5), 0.01)
    if LOW:
        box((0.1, 0.55, -0.15), (4.6, 3.6, 0.3), mat(pol, 0.6), 0); box((0.1, 0.55, -0.42), (4.7, 3.7, 0.24), mat("#3a2418", 0.6), 0)
        box((-2.2, 0.55, 1.5), (0.1, 3.6, 3.0), W, 0)
    else:
        box((0, 0, -0.05), (eni, 7, 0.1), mat(pol, 0.6), 0); box((-eni / 2 + 0.9, 0, 2.4), (0.1, 7, 4.8), W, 0)
def eshik(x, ochiq=True, dahliz="#140f0d", rom="#5e3a22"):
    box((x, DEVOR_Y + 0.02, 1.05), (0.95, 0.06, 2.1), mat(dahliz, 0.9), 0)
    for dx in (-0.52, 0.52): box((x + dx, DEVOR_Y - 0.03, 1.08), (0.09, 0.12, 2.18), mat(rom, 0.5), 0.01)
    box((x, DEVOR_Y - 0.03, 2.2), (1.13, 0.12, 0.1), mat(rom, 0.5), 0.01)
    if ochiq: box((x - 0.5, DEVOR_Y - 0.42, 1.05), (0.06, 0.82, 2.06), mat("#7a4a2a", 0.5), 0.01)
    else: box((x, DEVOR_Y - 0.02, 1.05), (0.92, 0.05, 2.06), mat("#7a4a2a", 0.5), 0.01)
def deraza(x, tun=True, rom="#5e3a22"):
    osmon = mat("#1a2a5e" if tun else "#8cc4ff", 1.0, emit=0.6 if tun else 1.2)
    box((x, DEVOR_Y - 0.012, 1.95), (1.0, 0.02, 1.1), osmon, 0)
    if tun: sphere((x + 0.25, DEVOR_Y - 0.02, 2.2), 0.09, mat("#fff3d0", 1.0, emit=6.0), sub=0, sc_=(1, 0.2, 1))
    R = mat(rom, 0.5)
    for dx in (-0.53, 0, 0.53): box((x + dx, DEVOR_Y - 0.03, 1.95), (0.06, 0.1, 1.16), R, 0.01)
    for z in (1.38, 2.52): box((x, DEVOR_Y - 0.03, z), (1.12, 0.1, 0.06), R, 0.01)
    box((x, DEVOR_Y - 0.12, 1.34), (1.2, 0.24, 0.05), R, 0.01)
def soat(x, z, s=10, d=10):
    Q = mat("#1c1512", 0.45)
    cyl((x, DEVOR_Y - 0.03, z), 0.24, 0.05, mat("#5e3a22", 0.5), rot=(math.pi / 2, 0, 0))
    cyl((x, DEVOR_Y - 0.06, z), 0.21, 0.02, mat("#f4efe2", 0.4), rot=(math.pi / 2, 0, 0))
    for i in range(12):
        a = i * math.pi / 6; box((x + math.sin(a) * 0.17, DEVOR_Y - 0.08, z + math.cos(a) * 0.17), (0.015, 0.01, 0.04 if i % 3 else 0.06), Q, 0, rot=(0, -a, 0))
    for ang, L, w in ((2 * math.pi * (s % 12 + d / 60) / 12, 0.11, 0.022), (2 * math.pi * d / 60, 0.16, 0.014)):
        box((x + math.sin(ang) * L / 2, DEVOR_Y - 0.09, z + math.cos(ang) * L / 2), (w, 0.01, L), Q, 0, rot=(0, -ang, 0))
def lagan(x, z, rang="#a3121e"):
    cyl((x, DEVOR_Y - 0.03, z), 0.19, 0.03, mat("#f6f8fb", 0.15), rot=(math.pi / 2, 0, 0))
    cyl((x, DEVOR_Y - 0.05, z), 0.13, 0.012, mat("#1f4f9e", 0.2), rot=(math.pi / 2, 0, 0))
    cyl((x, DEVOR_Y - 0.06, z), 0.07, 0.012, mat(rang, 0.3), rot=(math.pi / 2, 0, 0))
def qandil(x, y, z=2.95):
    if not LOW: cyl((x, y, z + 0.65), 0.006, 1.2, mat("#1c1512"))
    cyl((x, y, z), 0.32, 0.22, mat("#f2c27a", 0.6, emit=0.6), r2=0.12)
def gilam(x=0.05, y=0.6, w=3.2, d=2.6, r1="#7a1420", r2="#c8902a"):
    box((x, y, 0.006), (w, d, 0.012), mat(r1, 0.95, sheen=0.5), 0); box((x, y, 0.014), (w - 0.4, d - 0.4, 0.01), mat(r2, 0.95, sheen=0.5), 0)
    box((x, y, 0.02), (w - 0.7, d - 0.7, 0.01), mat(r1, 0.95, sheen=0.5), 0)
def korpacha(x, y, ranglar=("#8e2240", "#d26a2a", "#2a6a5a"), yostiq=True):
    for i, r in enumerate(ranglar): box((x, y, 0.06 + i * 0.1), (1.25, 0.75, 0.1), mat(r, 0.9, sheen=0.5), 0.04)
    if yostiq: box((x + 0.05, y + 0.6, 0.42), (1.0, 0.25, 0.45), mat(ranglar[1], 0.9, sheen=0.5), 0.08)
def xontaxta(x, y, choynak=True, non=True, meva=True, piyolalar=3):
    """Xontaxta + dastarxon. Qaytaradi: stol usti balandligi (z)."""
    TH = 0.32; Y = mat("#5e3a22", 0.5); P = mat("#f6f8fb", 0.15); K = mat("#1f4f9e", 0.2)
    for dx in (-0.6, 0.6):
        for dy in (-0.32, 0.32): box((x + dx, y + dy, TH / 2), (0.08, 0.08, TH), Y, 0.01)
    box((x, y, TH), (1.5, 0.85, 0.06), Y, 0.015)
    box((x, y, TH + 0.035), (1.42, 0.78, 0.012), mat("#b8323a", 0.9, sheen=0.4), 0.004); box((x, y, TH + 0.043), (1.2, 0.6, 0.006), mat("#f0c24e", 0.9), 0.002)
    T0 = TH + 0.05
    if choynak:
        cx, cy = x - 0.35, y + 0.05
        sphere((cx, cy, T0 + 0.12), 0.13, P, sc_=(1, 1, 0.85)); cyl((cx, cy, T0 + 0.11), 0.132, 0.03, K)
        cyl((cx, cy, T0 + 0.23), 0.05, 0.03, P); sphere((cx, cy, T0 + 0.26), 0.025, K, sub=0)
        capsule((cx + 0.1, cy, T0 + 0.1), (cx + 0.23, cy - 0.02, T0 + 0.2), 0.022, P, r2=0.012)
        tube([(cx - 0.1, cy, T0 + 0.18), (cx - 0.2, cy, T0 + 0.13), (cx - 0.11, cy, T0 + 0.05)], 0.012, P)
    for px, py in [(x - 0.05, y - 0.15), (x + 0.12, y + 0.18), (x - 0.08, y + 0.2)][:piyolalar]:
        cyl((px, py, T0 + 0.035), 0.06, 0.07, P, r2=0.04); cyl((px, py, T0 + 0.06), 0.062, 0.012, K)
    if non:
        nx, ny = x + 0.42, y - 0.05
        cyl((nx, ny, T0 + 0.025), 0.2, 0.05, mat("#c9873a", 0.7)); cyl((nx, ny, T0 + 0.045), 0.12, 0.02, mat("#e7b56c", 0.75))
        for i in range(8): a = i * math.pi / 4; sphere((nx + math.cos(a) * 0.06, ny + math.sin(a) * 0.06, T0 + 0.058), 0.008, Y, sub=0)
    if meva:
        lx, ly = x + 0.1, y + 0.02; A = mat("#a3121e", 0.35); U = mat("#6a8a2a", 0.25)
        cyl((lx, ly, T0 + 0.02), 0.17, 0.03, P, r2=0.13)
        sphere((lx - 0.05, ly, T0 + 0.1), 0.075, A); sphere((lx + 0.07, ly + 0.04, T0 + 0.09), 0.065, A)
        for i in range(9): sphere((lx + 0.02 + (i % 3) * 0.035, ly - 0.07 + (i // 3) * 0.02, T0 + 0.07 + (i // 3) * 0.02), 0.022, U, sub=0)
    return T0

# ---------------- qahramon ----------------
IFODALAR = ("xursand", "charchagan", "hayron", "jahldor", "xotirjam", "qayguli")
def _koz(c, r, lid, look, teri):
    sphere(c, r, mat("#fbfbf7", 0.25), sub=0)
    ir = c + Vector((look[0] * r * 0.3, -r * 0.62, look[1] * r * 0.3)); sphere(ir, r * 0.55, mat("#3a2416", 0.2), sub=0)
    sphere(ir + Vector((r * 0.15, -r * 0.42, r * 0.18)), r * 0.14, mat("#ffffff", 0.1, emit=2.0), sub=0)
    if lid > 0: sphere(c + Vector((0, r * 0.02, r * (0.9 - lid * 0.6))), r * 1.03, teri, sc_=(1, 1, 0.7), sub=0)
def _bosh(c, ifoda, teri, soch, moylov, bosh_kiyim, bk_rang):
    """Bosh lokal o'qlarda: oldi −Y. c — bosh markazi."""
    R = 0.3; f = Vector((0, -1, 0)); s = Vector((1, 0, 0)); up = Vector((0, 0, 1)); S = mat(soch, 0.55); L = mat("#7a2a24", 0.5)
    sphere(c, R, teri, sc_=(1, 0.95, 1.02))
    for sd in (-1, 1): sphere(c + s * sd * R * 0.98, 0.07, teri, sc_=(0.6, 1, 1))
    sphere(c + f * R * 0.98 - up * 0.02, 0.065, teri, sc_=(1, 1, 0.9))
    lid = {"charchagan": 0.55, "jahldor": 0.35, "qayguli": 0.3}.get(ifoda, 0.0)
    kz = {"hayron": 0.085, "jahldor": 0.07}.get(ifoda, 0.075)
    for sd in (-1, 1):
        _koz(c + f * R * 0.82 + s * sd * 0.11 + up * 0.06, kz, lid, (0, 0.05), teri)
        ich, tash = {"xursand": (0.17, 0.2), "hayron": (0.22, 0.25), "jahldor": (0.12, 0.19), "qayguli": (0.18, 0.12), "charchagan": (0.13, 0.11)}.get(ifoda, (0.16, 0.17))
        b0 = c + f * R * 0.93 + s * sd * 0.05 + up * ich; b1 = c + f * R * 0.88 + s * sd * 0.17 + up * tash
        tube([b0, (b0 + b1) / 2 + up * 0.02, b1], 0.018, S)
    m0 = c + f * R * 0.97 - up * 0.14
    if ifoda == "xursand": tube([m0 - s * 0.1, m0 - up * 0.06 + f * 0.03, m0 + s * 0.1], 0.02, L)
    elif ifoda == "hayron": sphere(m0 - up * 0.02 + f * 0.02, 0.045, L, sc_=(0.8, 0.5, 1.1), sub=0)
    elif ifoda in ("jahldor", "qayguli"): tube([m0 - s * 0.08 - up * 0.03, m0 + up * 0.0 + f * 0.04, m0 + s * 0.08 - up * 0.03], 0.018, L)
    elif ifoda == "charchagan": tube([m0 - s * 0.08 + f * 0.01, m0 - up * 0.025 + f * 0.04, m0 + s * 0.07 + up * 0.02 + f * 0.01], 0.02, L)
    else: tube([m0 - s * 0.07, m0 + f * 0.04, m0 + s * 0.07], 0.016, L)
    if moylov: tube([m0 - s * 0.1 + up * 0.085, m0 + up * 0.065 + f * 0.04, m0 + s * 0.1 + up * 0.085], 0.026, S)
    B = mat(bk_rang, 0.8, sheen=0.3)
    if bosh_kiyim == "kepka":
        sphere(c + Vector((0, 0.02, 0.17)), 0.29, B, sc_=(1.05, 1.05, 0.45)); sphere(c + f * 0.24 + Vector((0, 0, 0.19)), 0.18, B, sc_=(1.2, 1, 0.18))
    elif bosh_kiyim == "doppi":
        bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.27, depth=0.16, location=c + Vector((0, 0, 0.24)), rotation=(0, 0, math.pi / 4)); dp = bpy.context.object
        if not LOW: b = dp.modifiers.new("b", 'BEVEL'); b.width = 0.05; b.segments = 4
        put(dp, mat("#161616", 0.6))
        for i in range(4):
            a = i * math.pi / 2 + math.pi / 4; p = c + Vector((math.cos(a) * 0.16, math.sin(a) * 0.16, 0.26))
            tube([p + Vector((0, 0, 0.05)), p + Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, -0.01)), p + Vector((math.cos(a + 0.6) * 0.04, math.sin(a + 0.6) * 0.04, -0.05))], 0.012, mat("#f4f1e6", 0.6))
    elif bosh_kiyim == "romol":
        sphere(c + Vector((0, 0.03, 0.03)), 0.33, B, sc_=(1.02, 1.0, 1.04)); sphere(c + Vector((0, 0.12, -0.25)), 0.2, B, sc_=(1.3, 0.8, 0.9))
    if bosh_kiyim != "romol": sphere(c + Vector((0, 0.05, 0.03)), 0.29, S, sc_=(1.0, 1.0, 0.68))

def _qol(yelka, holat, kiyim_m, teri, sd):
    """sd: -1 chap, +1 o'ng (kameradan qaralganda o'ng = +X). Qaytaradi: qo'l guruhi (yelkada aylanadi)."""
    q = guruh(f"qol{sd}", yelka)
    with ichida(q):
        y = Vector(yelka)
        if holat == "silkitish":
            e = y + Vector((sd * 0.2, -0.08, 0.2)); t = e + Vector((sd * 0.05, -0.04, 0.3))
            capsule(y, e, 0.065, kiyim_m); capsule(e, t, 0.06, kiyim_m); sphere(t + Vector((0, -0.01, 0.08)), 0.075, teri, sc_=(0.8, 0.5, 1.1))
        elif holat == "piyola":
            e = y + Vector((sd * 0.06, -0.18, -0.26)); t = e + Vector((-sd * 0.14, -0.16, -0.03))
            capsule(y, e, 0.06, kiyim_m); capsule(e, t, 0.055, kiyim_m); sphere(t + Vector((-sd * 0.04, -0.02, 0)), 0.06, teri)
            P = mat("#f6f8fb", 0.15); pc = t + Vector((-sd * 0.06, -0.06, 0.05)); cyl(pc, 0.055, 0.065, P, r2=0.038); cyl(pc + Vector((0, 0, 0.025)), 0.057, 0.012, mat("#1f4f9e", 0.2))
        elif holat == "belda":
            e = y + Vector((sd * 0.22, 0.0, -0.22)); t = y + Vector((sd * 0.08, -0.05, -0.42))
            capsule(y, e, 0.065, kiyim_m); capsule(e, t, 0.06, kiyim_m); sphere(t, 0.06, teri)
        elif holat == "korsatish":
            e = y + Vector((sd * 0.12, -0.2, 0.02)); t = e + Vector((sd * 0.08, -0.26, 0.08))
            capsule(y, e, 0.065, kiyim_m); capsule(e, t, 0.06, kiyim_m); sphere(t, 0.06, teri); capsule(t, t + Vector((sd * 0.03, -0.1, 0.02)), 0.018, teri)
        else:  # yon
            e = y + Vector((sd * 0.07, -0.02, -0.28)); t = e + Vector((sd * 0.01, -0.04, -0.22))
            capsule(y, e, 0.065, kiyim_m); capsule(e, t, 0.06, kiyim_m); sphere(t + Vector((0, 0, -0.06)), 0.065, teri)
    return q

def qahramon(nom, p, yaw=0, poza="turish", kiyim="palto", rang="#8a5a36", rang2="#6d4428", shim="#34343f", teri="#e7a97f", soch="#2b2420",
             bosh_kiyim=None, bk_rang="#4a4f5a", moylov=False, ifoda="xursand", qol_o="yon", qol_ch="yon", boy=1.0, sumka=False):
    """poza: turish | otirish (chordana). kiyim: palto | nimcha | koylak | kuylak (ayollar ko'ylagi). bosh_kiyim: kepka | doppi | romol | None.
    qol_o / qol_ch: yon | silkitish | piyola | belda | korsatish.  yaw — gradus (+ chapga buriladi). Qaytaradi: dict (ildiz, bosh, qol_o, qol_ch, bosh_markaz)."""
    T = mat(teri, 0.5, sss=0.25); K = mat(rang, 0.85, sheen=0.4); K2 = mat(rang2, 0.85); SH = mat(shim, 0.8); OQ = mat("#f2efe6", 0.7)
    x, y = p[0], p[1]; root = guruh(nom, (x, y, 0), ota_obj=None)
    with ichida(root):
        if poza == "otirish":
            z0 = 0.33
            for sd in (-1, 1):
                capsule((x + sd * 0.12, y - 0.05, z0 + 0.06), (x + sd * 0.32, y - 0.28, z0 + 0.08), 0.085, SH)
                capsule((x + sd * 0.32, y - 0.28, z0 + 0.08), (x - sd * 0.05, y - 0.35, z0 + 0.06), 0.075, SH)
            zt = z0 + 0.38; tana_h = 0.6
        else:
            for sd in (-1, 1):
                capsule((x + sd * 0.09, y, 0.08), (x + sd * 0.08, y, 0.5 * boy), 0.075, SH)
                sphere((x + sd * 0.09, y - 0.06, 0.05), 0.08, mat("#2a1c16", 0.35), sc_=(1, 1.5, 0.6))
            zt = 0.78 * boy; tana_h = 0.75 * boy
        if kiyim in ("palto", "kuylak"):
            cyl((x, y, zt), 0.3 if kiyim == "palto" else 0.34, tana_h, K, r2=0.24 if kiyim == "palto" else 0.2)
            if kiyim == "palto":
                box((x, y - 0.27, zt + 0.02), (0.03, 0.02, tana_h * 0.93), K2, 0.005)
                for dz in (-0.16, 0.02, 0.2): sphere((x + 0.02, y - 0.285, zt + dz), 0.022, mat("#d8a83a", 0.3, metal=0.8), sub=0)
        else:
            cyl((x, y, zt), 0.26, tana_h, OQ if kiyim == "nimcha" else K, r2=0.22)
            if kiyim == "nimcha":
                cyl((x, y + 0.005, zt), 0.268, tana_h * 0.93, K, r2=0.228); box((x, y - 0.24, zt + 0.04), (0.11, 0.04, tana_h * 0.83), OQ, 0.01)
        zy = zt + tana_h / 2 - 0.04
        sphere((x, y, zy), 0.25, OQ if kiyim == "nimcha" else K, sc_=(1.05, 0.85, 0.55))
        kq = OQ if kiyim == "nimcha" else K
        qo = _qol((x + 0.25, y, zy), qol_o, kq, T, 1); qc = _qol((x - 0.25, y, zy), qol_ch, kq, T, -1)
        if sumka: box((x - 0.34, y - 0.08, zy - 0.72), (0.24, 0.1, 0.22), mat("#5a2f1a", 0.4), 0.03)
        hz = zy + 0.36; bosh = guruh(nom + "_bosh", (x, y, zy + 0.1))
        with ichida(bosh): _bosh(Vector((x, y - 0.02, hz)), ifoda, T, soch, moylov, bosh_kiyim, bk_rang)
    root.rotation_euler = (0, 0, math.radians(yaw))
    return {"ildiz": root, "bosh": bosh, "qol_o": qo, "qol_ch": qc, "bosh_markaz": Vector((x, y, hz))}

def poza(q, bosh=None, egilish=None, qiyalik=None, qol_o=None, qol_ch=None, joy=None, burilish=None, sakrash=None):
    """Kadr pozasi (gradus): bosh — boshni chap/o'ngga burish, egilish — oldinga/orqaga, qiyalik — yonga.
    qol_o/qol_ch — qo'lni yelkada ko'tarish (+ yuqoriga). joy — (x, y) yangi joy, burilish — tana yaw, sakrash — metr."""
    r = math.radians
    if bosh is not None or egilish is not None or qiyalik is not None:
        q["bosh"].rotation_euler = (r(egilish or 0), r(qiyalik or 0), r(bosh or 0))
    if qol_o is not None: q["qol_o"].rotation_euler = (0, r(-qol_o), 0)
    if qol_ch is not None: q["qol_ch"].rotation_euler = (0, r(qol_ch), 0)
    if joy is not None: q["ildiz"].location = (joy[0], joy[1], q["ildiz"].location.z)
    if burilish is not None: q["ildiz"].rotation_euler = (0, 0, r(burilish))
    if sakrash is not None: q["ildiz"].location.z = sakrash

def yashir(q, ha=True):
    """Qahramonni (barcha qismlari bilan) renderdan yashirish/ko'rsatish — masalan ifoda almashtirish uchun ikki nusxa."""
    for o in [q["ildiz"], *q["ildiz"].children_recursive]: o.hide_render = ha

# ---------------- yorug'lik, kamera, render ----------------
def _chiroq(kind, p, rot, energy, color, size=1.0):
    d = bpy.data.lights.new(kind, kind); d.energy = energy; d.color = color
    if kind == 'AREA': d.size = size
    else: d.shadow_soft_size = size
    o = bpy.data.objects.new(kind, d); o.location = p; o.rotation_euler = rot; sc.collection.objects.link(o); return o
def yoruglik(tur="tun_xona", deraza_x=1.0, eshik_x=-1.15, qandil_xy=(0.25, 0.4)):
    """tun_xona — iliq ichki + sovuq oy; kun_xona — derazadan kun nuri; studiya — neytral 3 nuqtali."""
    r = math.radians
    if tur == "studiya":
        _chiroq('AREA', (2, -3, 3), (r(55), 0, r(35)), 250, (1, 0.95, 0.9), 3); _chiroq('AREA', (-2.5, -2, 2), (r(70), 0, r(-55)), 80, (0.9, 0.92, 1), 3)
        _chiroq('AREA', (0, 2, 3), (r(-120), 0, 0), 120, (1, 1, 1), 2); bg = ((0.5, 0.5, 0.55, 1), 0.6)
    elif tur == "kun_xona":
        _chiroq('SUN', (0, 0, 5), (r(60), 0, r(160)), 3.0, (1, 0.93, 0.8), 0.02); _chiroq('AREA', (deraza_x, DEVOR_Y - 0.3, 1.95), (r(-90), 0, 0), 120, (0.85, 0.92, 1), 1.2)
        _chiroq('AREA', (-2, -2, 2.5), (r(65), 0, r(-50)), 90, (1, 0.96, 0.9), 3); bg = ((0.55, 0.62, 0.7, 1), 0.8)
    elif LOY:
        _chiroq('AREA', (1.8, -2.0, 3.2), (r(50), 0, r(40)), 260, (1.0, 0.86, 0.7), 0.5); _chiroq('AREA', (-2.4, -1.6, 1.8), (r(72), 0, r(-55)), 40, (0.75, 0.82, 1.0), 3.0)
        if qandil_xy: _chiroq('POINT', (qandil_xy[0], qandil_xy[1], 2.78), (0, 0, 0), 90, (1.0, 0.72, 0.45), 0.15)
        _chiroq('AREA', (deraza_x, DEVOR_Y - 0.2, 1.95), (r(-90), 0, 0), 30, (0.55, 0.68, 1.0), 1.0); bg = ((0.08, 0.07, 0.07, 1), 0.3)
    else:
        _chiroq('AREA', (1.6, -2.2, 3.0), (r(55), 0, r(35)), 180, (1.0, 0.8, 0.58), 2.0); _chiroq('AREA', (-2.2, -1.5, 2.0), (r(70), 0, r(-55)), 45, (0.8, 0.82, 0.95), 2.5)
        _chiroq('AREA', (deraza_x, DEVOR_Y - 0.2, 1.95), (r(-90), 0, 0), 40, (0.55, 0.68, 1.0), 1.0)
        if eshik_x is not None: _chiroq('POINT', (eshik_x + 0.1, DEVOR_Y + 0.4, 1.9), (0, 0, 0), 35, (0.6, 0.7, 1.0), 0.3)
        if qandil_xy: _chiroq('POINT', (qandil_xy[0], qandil_xy[1], 2.78), (0, 0, 0), 160, (1.0, 0.7, 0.42), 0.25)
        bg = ((0.05, 0.045, 0.06, 1), 0.25)
    if LOW: bg = ((0.62, 0.42, 0.32, 1), 1.0)
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = bg[0]; w.node_tree.nodes["Background"].inputs[1].default_value = bg[1]

def kamera(joy=(-0.12, -2.55, 1.35), nishon=(-0.1, 1.2, 1.0), lens=26):
    """lowpoly: ortografik izometrik kamera (joy e'tiborsiz — nishon atrofida)."""
    cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam
    if not LOW: cd.dof.use_dof = True; cd.dof.aperture_fstop = 1.6 if LOY else 3.2   # loy: sayoz fokus — stol ustidagi maket hissi
    kamera_joy(cam, joy, nishon, lens); return cam
def kamera_joy(cam, joy, nishon, lens=26, orto=None):
    nishon = Vector(nishon); cd = cam.data
    if LOW:
        cd.type = 'ORTHO'; cd.ortho_scale = orto or (5.5 if FORMAT == "shorts" else 4.2)
        cam.location = nishon + Vector((1.0, -1.15, 1.0)).normalized() * 12
    else:
        cd.type = 'PERSP'; cd.lens = lens; cam.location = joy
        cd.dof.focus_distance = (Vector(joy) - nishon).length
    cam.rotation_euler = (nishon - cam.location).to_track_quat('-Z', 'Y').to_euler()

def _render_sozla():
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = 8 if TEZ else (24 if LOW else 40); sc.cycles.use_adaptive_sampling = True; sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2; sc.cycles.transparent_max_bounces = 2
    sc.render.resolution_x, sc.render.resolution_y = (1080, 1920) if FORMAT == "shorts" else (1920, 1080)
    sc.render.resolution_percentage = 30 if TEZ else 50
    sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    sc.render.image_settings.file_format = 'PNG'

def kadr(nom, sozla=None):
    """Kadrni render qiladi: ish/kadr_<nom>.png. sozla — poza/kamera o'rnatadigan funksiya (lambda)."""
    if sozla: sozla()
    _render_sozla(); f = os.path.join(ISH, f"kadr_{nom}.png"); sc.render.filepath = f
    bpy.ops.render.render(write_still=True); print("KADR", f, flush=True); return f

_HARAKAT = {  # zoompan ifodalari (z — zoom, x/y — siljish), d — kadrlar soni
    "zoom_in": ("min(1+0.12*on/{d},1.12)", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"),
    "zoom_out": ("1.12-0.12*on/{d}", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"),
    "chapga": ("1.1", "(iw-iw/zoom)*(1-on/{d})", "ih/2-(ih/zoom/2)"),
    "ongga": ("1.1", "(iw-iw/zoom)*on/{d}", "ih/2-(ih/zoom/2)"),
    "tepaga": ("1.1", "iw/2-(iw/zoom/2)", "(ih-ih/zoom)*(1-on/{d})"),
    "pastga": ("1.1", "iw/2-(iw/zoom/2)", "(ih-ih/zoom)*on/{d}"),
    "tinch": ("1.02", "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"),
    "titrash": ("1.06", "iw/2-(iw/zoom/2)+8*sin(on*2.1)", "ih/2-(ih/zoom/2)+6*cos(on*2.7)"),
}
def animatik(kadrlar, chiqish, fps=None, otish=0.35, ovoz=None, musiqa=None, musiqa_vol=0.5):
    """kadrlar: [(nom, soniya, harakat)], harakat: zoom_in | zoom_out | chapga | ongga | tepaga | pastga | tinch | titrash.
    Har kadr Ken Burns bilan, orasida otish soniyalik xira o'tish. ovoz/musiqa ixtiyoriy (musiqa ovozdan past)."""
    W, H = (1080, 1920) if FORMAT == "shorts" else (1920, 1080)
    fps = fps or (12 if LOY else 30)   # loy: stop-motion «ikkilik» kadr tezligi
    inp, fl = [], []
    for i, (nom, sek, har) in enumerate(kadrlar):
        d = max(1, int(round((sek + otish) * fps))); z, xx, yy = (e.format(d=d) for e in _HARAKAT.get(har, _HARAKAT["tinch"]))
        inp += ["-i", os.path.join(ISH, f"kadr_{nom}.png")]   # bitta rasm → zoompan d ta kadr yasaydi
        fl.append(f"[{i}:v]scale={W * 2}:{H * 2}:flags=lanczos,zoompan=z='{z}':x='{xx}':y='{yy}':d={d}:s={W}x{H}:fps={fps},setsar=1,format=yuv420p[v{i}]")
    cur, t = "v0", kadrlar[0][1]
    for i in range(1, len(kadrlar)):
        fl.append(f"[{cur}][v{i}]xfade=transition=fade:duration={otish}:offset={t:.3f}[x{i}]"); cur = f"x{i}"; t += kadrlar[i][1]
    n = len(kadrlar); cmd = ["ffmpeg", "-y", *inp]; a = None
    if ovoz: cmd += ["-i", ovoz]; a = f"{n}:a"
    if musiqa:
        cmd += ["-stream_loop", "-1", "-i", musiqa]; mi = n + (1 if ovoz else 0)
        if ovoz: fl.append(f"[{mi}:a]volume={musiqa_vol}[m];[{n}:a][m]amix=inputs=2:duration=first:normalize=0[a]"); a = "[a]"
        else: a = f"{mi}:a"
    cmd += ["-filter_complex", ";".join(fl), "-map", f"[{cur}]"]
    if a: cmd += ["-map", a if a.startswith("[") else a, "-c:a", "aac", "-b:a", "192k"]
    cmd += ["-t", f"{t + otish:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-movflags", "+faststart", chiqish]
    subprocess.run(cmd, check=True); print("ANIMATIK", chiqish, flush=True); return chiqish

if __name__ == "__main__" and "--misol" in sys.argv:
    # Namuna: «Mehmon ketaman dedi» — 3 kadrli animatik.  .venv/bin/python blender-sahna.py --misol --tez
    xona(); eshik(-1.15); deraza(1.0, tun=True); soat(-0.05, 2.45, 23, 40)
    for i, (x, r) in enumerate(((-1.6, "#a3121e"), (-1.15, "#d8a83a"), (-0.7, "#6a8a2a"))): lagan(x, 2.95, r)
    qandil(0.25, 0.4); gilam(); korpacha(0.95, 1.25); xontaxta(0.15, -0.05)
    a = qahramon("Mehmon", (-1.05, 1.75), yaw=0, kiyim="palto", bosh_kiyim="kepka", moylov=True, ifoda="xursand", qol_o="silkitish", sumka=True)
    b = qahramon("Mezbon", (0.95, 1.3), yaw=-30, poza="otirish", kiyim="nimcha", rang="#2f5d8f", teri="#d9966c", bosh_kiyim="doppi", ifoda="charchagan", qol_ch="piyola")
    yoruglik("tun_xona"); k = kamera()
    kadr("01", lambda: (poza(a, bosh=22), poza(b, bosh=-8)))
    kadr("02", lambda: (poza(a, bosh=30, qol_o=15), kamera_joy(k, (-0.3, -0.5, 1.5), a["bosh_markaz"], lens=45)))
    kadr("03", lambda: (poza(b, bosh=-20, egilish=-8, qiyalik=6), kamera_joy(k, (0.3, -0.75, 1.15), b["bosh_markaz"], lens=32)))
    animatik([("01", 2.5, "zoom_in"), ("02", 2.0, "ongga"), ("03", 2.5, "titrash")], os.path.join(ISH, "misol.mp4"))
