# AVTOMOBIL «Chorraha 3D»: Blender (Cycles) sahnasi — teng yo'llar chorrahasi, 3 mashina, o'ng qo'l qoidasi.
# Ishlatish: bvenv/bin/python sahna.py <A|B|C> <chiqish.png> [kenglik] [namuna]
import bpy, bmesh, math, sys, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

V = sys.argv[1]; OUT = sys.argv[2]
RW = int(sys.argv[3]) if len(sys.argv) > 3 else 1080
SMP = int(sys.argv[4]) if len(sys.argv) > 4 else 64
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
RD = 4.0  # yo'l yarim kengligi (8 m)

def mat(name, col, rough=0.5, metal=0.0, coat=0.0, emit=None, es=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    return m

def asfalt():
    m = bpy.data.materials.new('asfalt'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.0; nz.inputs['Detail'].default_value = 8
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (0.030, 0.031, 0.034, 1); cr.color_ramp.elements[1].color = (0.075, 0.075, 0.08, 1)
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], cr.inputs['Fac']); nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.82
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.15; nt.links.new(nz.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m

M_ASF = asfalt(); M_OQ = mat('chiziq', (0.85, 0.85, 0.83), 0.6); M_TROT = mat('trotuar', (0.30, 0.295, 0.28), 0.85)
M_BORDYUR = mat('bordyur', (0.52, 0.51, 0.48), 0.8); M_OT = mat('ot', (0.085, 0.14, 0.055), 0.95)
M_SHINA = mat('shina', (0.015, 0.015, 0.017), 0.7); M_DISK = mat('disk', (0.55, 0.56, 0.58), 0.3, 0.9)
M_OYNA = mat('oyna', (0.01, 0.015, 0.025), 0.05, 0.0, coat=1.0)
M_FARA = mat('fara', (1, 1, 1), 0.2, emit=(1, 0.95, 0.85), es=6); M_STOP = mat('stop', (0.6, 0.02, 0.02), 0.3, emit=(1, 0.05, 0.03), es=3)
M_TANA = mat('daraxt_tana', (0.09, 0.06, 0.04), 0.9); M_BARG = mat('barg', (0.07, 0.16, 0.05), 0.85)

def box(name, size, loc, m, bevel=0.0, seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = seg; bv.limit_method = 'ANGLE'
    o.data.materials.append(m); bpy.ops.object.shade_smooth() if bevel else None
    return o

def prizma(name, pts, z0, z1, m):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    vb = [bm.verts.new((x, y, z0)) for x, y in pts]; f = bm.faces.new(vb)
    ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, z1 - z0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.data.materials.append(m); return o

# --- yer va yo'llar ---
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.01)); bpy.context.object.data.materials.append(M_ASF)
L = 190; R = 4.0  # bordyur radiusi
def burchak(sx, sy, ins=0.0, z1=0.15, m=M_TROT):
    a0 = RD + ins
    cx, cy = sx * (a0 + R), sy * (a0 + R)
    poly = [(sx * a0, sy * L)] + [(cx - sx * R * math.cos(t * math.pi / 2), cy - sy * R * math.sin(t * math.pi / 2)) for t in [i / 12 for i in range(13)]] + [(sx * L, sy * a0), (sx * L, sy * L)]
    if sx * sy < 0: poly = poly[::-1]
    return prizma(f'b{sx}{sy}{ins}', poly, 0, z1, m)
for sx in (-1, 1):
    for sy in (-1, 1):
        burchak(sx, sy, 0.0, 0.16, M_BORDYUR); burchak(sx, sy, 0.3, 0.165, M_TROT); burchak(sx, sy, 3.2, 0.2, M_OT)

# chiziqlar: o'rta uzuq chiziq, piyodalar o'tish joyi (zebra)
def chiziq(x, y, w, h): box('ch', (w, h, 0.012), (x, y, 0.006), M_OQ)
for s in (-1, 1):
    for k in range(10):
        d = 9.0 + k * 4.0
        chiziq(0, s * d, 0.15, 2.0); chiziq(s * d, 0, 2.0, 0.15)
    for j in range(7):
        o = -3.3 + j * 1.1
        chiziq(o, s * 6.0, 0.55, 3.0); chiziq(s * 6.0, o, 3.0, 0.55)


# binolar (shimoliy burchaklar) — deraza to'ri
def fasad(col):
    m = bpy.data.materials.new('fasad'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); cb = nt.nodes.new('ShaderNodeCombineXYZ'); ad = nt.nodes.new('ShaderNodeMath')
    nt.links.new(tc.outputs['Object'], sp.inputs[0]); nt.links.new(sp.outputs['X'], ad.inputs[0]); nt.links.new(sp.outputs['Y'], ad.inputs[1])
    nt.links.new(ad.outputs[0], cb.inputs['X']); nt.links.new(sp.outputs['Z'], cb.inputs['Y'])
    br = nt.nodes.new('ShaderNodeTexBrick'); br.offset = 0.0; br.inputs['Scale'].default_value = 1.0; br.inputs['Mortar Size'].default_value = 0.55
    br.inputs['Brick Width'].default_value = 3.2; br.inputs['Row Height'].default_value = 3.0
    br.inputs['Color1'].default_value = (0.035, 0.05, 0.065, 1); br.inputs['Color2'].default_value = (0.05, 0.065, 0.08, 1); br.inputs['Mortar'].default_value = (*col, 1)
    nt.links.new(cb.outputs[0], br.inputs['Vector']); nt.links.new(br.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.6
    return m
for (x0, x1, y0, y1, h, col) in [(13, 34, 15, 30, 15, (0.62, 0.55, 0.46)), (-36, -14, 16, 34, 18, (0.70, 0.66, 0.60)), (38, 58, -6, 12, 12, (0.55, 0.50, 0.44)), (-60, -40, -4, 14, 15, (0.66, 0.60, 0.52)), (12, 30, 40, 60, 21, (0.60, 0.58, 0.55))]:
    box('bino', (x1 - x0, y1 - y0, h), ((x0 + x1) / 2, (y0 + y1) / 2, h / 2 + 0.2), fasad(col))

# daraxtlar
import random; random.seed(7)
for sx in (-1, 1):
    for sy in (-1, 1):
        for k in range(5):
            x = sx * random.uniform(9.5, 30); y = sy * random.uniform(9.5, 30)
            if min(abs(x), abs(y)) < 9.5: continue
            h = random.uniform(2.2, 3.2)
            bpy.ops.mesh.primitive_cylinder_add(radius=0.16, depth=h, location=(x, y, h / 2)); bpy.context.object.data.materials.append(M_TANA)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=random.uniform(1.6, 2.3), location=(x, y, h + 1.0)); t = bpy.context.object; t.data.materials.append(M_BARG); t.scale = (1, 1, 0.85)

# --- mashinalar ---
def mashina(name, x, y, rot, col):
    import mathutils
    par = bpy.data.objects.new(name, None); sc.collection.objects.link(par)
    kuz = mat('k_' + name, col, 0.22, 0.35, coat=1.0)
    parts = [box(name + '_tana', (1.86, 4.45, 0.62), (0, 0, 0.62), kuz, bevel=0.22, seg=4),
             box(name + '_salon', (1.66, 2.35, 0.58), (0, -0.25, 1.15), M_OYNA, bevel=0.24, seg=4),
             box(name + '_tom', (1.56, 1.85, 0.06), (0, -0.3, 1.45), kuz, bevel=0.03, seg=2)]
    for fx in (-0.62, 0.62):
        parts.append(box(name + '_fara', (0.36, 0.06, 0.12), (fx, 2.23, 0.72), M_FARA, bevel=0.03, seg=2))
        parts.append(box(name + '_stop', (0.36, 0.06, 0.12), (fx, -2.23, 0.76), M_STOP, bevel=0.03, seg=2))
    for wx in (-0.86, 0.86):
        for wy in (-1.42, 1.42):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.36, depth=0.26, location=(wx, wy, 0.36), rotation=(0, math.pi / 2, 0)); w = bpy.context.object
            w.data.materials.append(M_SHINA); bpy.ops.object.shade_smooth(); parts.append(w)
            bpy.ops.mesh.primitive_cylinder_add(radius=0.22, depth=0.27, location=(wx, wy, 0.36), rotation=(0, math.pi / 2, 0)); d = bpy.context.object
            d.data.materials.append(M_DISK); parts.append(d)
    for p in parts: p.parent = par
    par.location = (x, y, 0.0); par.rotation_euler = (0, 0, math.radians(rot))
    return par

CARS = {}
if V == 'C':
    CARS[2] = mashina('m2', 1.0, 2.0, 90, (0.55, 0.04, 0.05))   # 2-mashina chorrahani kesib o'tmoqda
else:
    CARS[2] = mashina('m2', 10.6, 2.0, 90, (0.55, 0.04, 0.05))  # sharqdan, g'arbga
CARS[1] = mashina('m1', 2.0, -10.6, 0, (0.80, 0.80, 0.78))      # janubdan, shimolga
CARS[3] = mashina('m3', -10.6, -2.0, -90, (0.05, 0.16, 0.45))   # g'arbdan, sharqqa

# --- harakat yo'li lentalari (B, C) ---
def lenta(pts, col, w=1.1, es=4.0, nom='l'):
    m = mat('m_' + nom, col, 0.4, emit=col, es=es)
    me = bpy.data.meshes.new(nom); bm = bmesh.new(); prev = None
    P = [Vector((x, y, 0.03)) for x, y in pts]
    vs = []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); n = Vector((-d.y, d.x, 0)) * (w / 2)
        vs.append((bm.verts.new(p + n), bm.verts.new(p - n)))
    for i in range(len(vs) - 1): bm.faces.new((vs[i][0], vs[i][1], vs[i + 1][1], vs[i + 1][0]))
    # o'q uchi
    d = (P[-1] - P[-2]).normalized(); n = Vector((-d.y, d.x, 0))
    a, b, c = bm.verts.new(P[-1] + n * w * 1.1), bm.verts.new(P[-1] - n * w * 1.1), bm.verts.new(P[-1] + d * w * 1.8); bm.faces.new((a, b, c))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); o.data.materials.append(m); return o
if V in ('B', 'C'):
    G, A_, Q = (0.10, 0.95, 0.35), (1.0, 0.62, 0.05), (0.95, 0.12, 0.10)
    if V == 'B':
        lenta([(7.5 - i, 2.0) for i in range(0, 22)], G, w=1.0, es=1.3, nom='l2')
        lenta([(2.0, -7.5 + i) for i in range(0, 20)], A_, w=1.0, es=1.3, nom='l1')
        lenta([(-7.5 + i, -2.0) for i in range(0, 20)], Q, w=0.85, es=1.1, nom='l3')
    else:
        lenta([(-1.8 - i, 2.0) for i in range(0, 14)], G, w=1.0, es=1.3, nom='l2')

# --- kamera va yorug'lik ---
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
if V in ('A', 'B'):
    cam.location = (-17.0, -38.0, 44.0); cam.data.lens = 40; tgt = Vector((0.3, 0.6, 0))
else:
    cam.location = (-7.0, -19.0, 7.2); cam.data.lens = 24; tgt = Vector((3.0, 0.0, 0.9))
d = tgt - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
cam.data.sensor_width = 36
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 3.6; sun.data.angle = math.radians(2.5); sun.data.color = (1.0, 0.93, 0.82)
sun.rotation_euler = (math.radians(58), 0, math.radians(-40))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
sky = w.node_tree.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'NISHITA'; sky.sun_elevation = math.radians(38); sky.sun_rotation = math.radians(145); sky.sun_disc = False
w.node_tree.links.new(sky.outputs['Color'], w.node_tree.nodes['Background'].inputs['Color']); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.22

r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SMP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4; sc.cycles.use_adaptive_sampling = True
r.resolution_x = RW; r.resolution_y = int(RW * 16 / 9); r.resolution_percentage = 100; r.filepath = OUT
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
r.film_transparent = False
bpy.ops.render.render(write_still=True)

# 2D nuqtalar (keyingi grafik qatlam uchun)
def ekr(p):
    v = world_to_camera_view(sc, cam, Vector(p)); return [v.x * r.resolution_x, (1 - v.y) * r.resolution_y]
nuq = {f'm{k}': ekr((o.location.x, o.location.y, 1.9)) for k, o in CARS.items()}
nuq.update({f'm{k}_yer': ekr((o.location.x, o.location.y, 0.0)) for k, o in CARS.items()})
nuq['markaz'] = ekr((0, 0, 0))
json.dump(nuq, open(OUT.rsplit('.', 1)[0] + '.json', 'w'))
print('ok', OUT)
