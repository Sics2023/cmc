# Glossy 3D icon objects on transparent backgrounds, for hero compositions.
# usage: python icons.py [name ...]   -> icons/<name>-<color>-<angle>.png
import bpy, bmesh, math, sys, os, time
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icons')
os.makedirs(OUT, exist_ok=True)
COLORS = {'pink': '#ec4899', 'violet': '#8b5cf6', 'sky': '#38bdf8', 'rose': '#fb7185', 'fuchsia': '#d946ef', 'blue': '#3b82f6'}
SECOND = {'pink': '#a855f7', 'violet': '#38bdf8', 'sky': '#ec4899', 'rose': '#8b5cf6', 'fuchsia': '#38bdf8', 'blue': '#ec4899'}
ANGLES = {'a': (8, 0, -22), 'b': (14, 0, 24), 'c': (-4, 0, 42), 'd': (22, 0, -44)}

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)

def mat(col, rough=.22, metal=0, coat=.6, trans=0, emit=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .05; b.inputs['Transmission Weight'].default_value = trans
    if emit: b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = emit
    return m

def fin(o, m, bev=0, seg=6, sub=0):
    o.data.materials.clear(); o.data.materials.append(m)
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6
    if sub:
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    for p in o.data.polygons: p.use_smooth = True
    if bev: o.modifiers.new('w', 'WEIGHTED_NORMAL')
    return o

def box(loc, size, m, rot=(0, 0, 0), bev=.08):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=[math.radians(a) for a in rot]); o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fin(o, m, bev)

def cyl(loc, r, h, m, rot=(0, 0, 0), bev=.05, v=96, r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=[math.radians(a) for a in rot], vertices=v)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, location=loc, rotation=[math.radians(a) for a in rot], vertices=v)
    return fin(bpy.context.object, m, bev, 5)

def ball(loc, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=64, ring_count=32); return fin(bpy.context.object, m)

def torus(loc, R, r, m, rot=(90, 0, 0), half=False):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=[math.radians(a) for a in rot], major_segments=96, minor_segments=32)
    o = bpy.context.object
    if half:
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, -1), clear_outer=True)
        bm.to_mesh(o.data); bm.free()
    return fin(o, m)

def extruded(pts, depth, m, loc=(0, 0, 0), rot=(0, 0, 0), bev=None, scale=1):
    """a flat outline in the XZ plane, pushed out along Y and puffed with a bevel"""
    me = bpy.data.meshes.new('e'); bm = bmesh.new()
    vs = [bm.verts.new((x * scale, -depth / 2, z * scale)) for x, z in pts]
    f = bm.faces.new(vs); r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co.y += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('e', me); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]
    return fin(o, m, bev if bev is not None else depth * .42, 8)

def heart_pts(n=120):
    out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        out.append((16 * math.sin(t) ** 3 / 16, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16))
    return out[::-1]

def star_pts(n=5, R=1, r=.46):
    return [((R if i % 2 == 0 else r) * math.sin(math.pi * i / n), (R if i % 2 == 0 else r) * math.cos(math.pi * i / n)) for i in range(2 * n)][::-1]

def gear_pts(teeth=10, R=1, r=.8):
    out = []
    for i in range(teeth * 4):
        a = 2 * math.pi * i / (teeth * 4); rr = R if (i % 4) in (1, 2) else r
        out.append((rr * math.sin(a), rr * math.cos(a)))
    return out[::-1]

# ---------- the objects (built around the origin, facing -Y, roughly 2 units tall) ----------
def phone(c, s, w):
    box((0, 0, 0), (1.05, .14, 2.05), mat(c), bev=.2)
    box((0, -.07, 0), (.9, .02, 1.8), mat('#fdf2f8', .3, coat=.2, emit=.25), bev=.12)
    box((0, -.085, .62), (.68, .02, .34), mat(s, emit=.15), bev=.06)
    for k, x in enumerate((-.24, 0, .24)):
        box((x, -.085, .12), (.18, .02, .18), mat(c if k != 1 else s), bev=.05)
        box((x, -.085, -.16), (.18, .02, .18), mat('#f5d0fe'), bev=.05)
    cyl((0, -.085, .82), .03, .02, mat('#2b1338'), rot=(90, 0, 0), bev=0)

def pin(c, s, w):
    m = mat(c); ball((0, 0, .45), .78, m); cyl((0, 0, -.38), .66, 1.15, m, rot=(180, 0, 0), r2=0, bev=0)
    cyl((0, -.66, .48), .3, .2, mat(w), rot=(90, 0, 0), bev=.06)
    cyl((0, .1, -1.05), .5, .04, mat(s, emit=.3), bev=0); torus((0, .1, -1.05), .7, .03, mat(s), rot=(0, 0, 0))

def chat(c, s, w):
    box((0, 0, .1), (2.1, .55, 1.4), mat(c), bev=.42)
    extruded([(0, 0), (.55, 0), (-.1, -.55)], .5, mat(c), loc=(-.55, 0, -.55), bev=.12)
    for x in (-.5, 0, .5): ball((x, -.3, .1), .15, mat(w))

def mail(c, s, w):
    box((0, 0, 0), (2.0, .3, 1.35), mat(w, .25), bev=.12)
    for sgn in (-1, 1): box((sgn * .48, -.17, .3), (1.2, .06, .16), mat(c), rot=(0, -sgn * 30, 0), bev=.05)
    box((0, -.16, -.5), (1.7, .04, .1), mat(s), bev=.03)
    ball((.82, -.12, .55), .28, mat(s))

def headset(c, s, w):
    torus((0, 0, .1), .9, .11, mat(c), rot=(90, 0, 0), half=True)
    for x in (-.92, .92):
        cyl((x, 0, -.05), .4, .38, mat(c), rot=(0, 90, 0), bev=.12); cyl((x * 1.0 - (.2 if x > 0 else -.2), 0, -.05), .3, .1, mat(w), rot=(0, 90, 0), bev=.04)
    box((-.62, -.35, -.55), (.07, .07, .7), mat(s), rot=(0, -40, 0), bev=.03); ball((-.35, -.45, -.82), .14, mat(s))

def chart(c, s, w):
    box((0, 0, -.95), (2.3, .9, .16), mat(w), bev=.07)
    for k, (h, cc) in enumerate(((.7, w), (1.1, s), (1.55, w), (2.05, c))):
        x = -.78 + k * .52; box((x, 0, -.87 + h / 2), (.38, .38, h), mat(cc), bev=.08)
    ball((.78, 0, 1.4), .2, mat(s))

def search(c, s, w):
    torus((-.2, 0, .25), .72, .15, mat(c), rot=(90, 0, 0))
    cyl((-.2, 0, .25), .7, .06, mat('#e0f2fe', .02, trans=1, coat=0), rot=(90, 0, 0), bev=0)
    cyl((.5, 0, -.45), .14, 1.0, mat(s), rot=(0, 45, 0), bev=.06)

def megaphone(c, s, w):
    cyl((0, 0, .15), .28, 1.6, mat(c), rot=(0, 90, 0), r2=.85, bev=.06)
    torus((.8, 0, .15), .85, .07, mat(w), rot=(0, 90, 0))
    box((-.35, 0, -.45), (.22, .22, .7), mat(s), rot=(0, -12, 0), bev=.08)
    cyl((-.95, 0, .15), .32, .3, mat(s), rot=(0, 90, 0), bev=.08)

def heart(c, s, w):
    extruded(heart_pts(), .85, mat(c), loc=(0, 0, .1), scale=1.05, bev=.38)
    ball((.85, -.2, .95), .16, mat(w))

def rocket(c, s, w):
    g = []
    cyl((0, 0, 0), .45, 1.5, mat(w, .25), bev=.08); cyl((0, 0, 1.12), .45, .75, mat(c), r2=0, bev=0)
    for a in (0, 120, 240):
        o = extruded([(0, 0), (.6, -.4), (.6, -.75), (0, -.45)], .1, mat(c), bev=.04)
        o.location = (.38 * math.sin(math.radians(a)), .38 * math.cos(math.radians(a)) * -1, -.2); o.rotation_euler = (0, 0, math.radians(a + 90))
    torus((0, -.44, .25), .2, .05, mat(s), rot=(90, 0, 0)); cyl((0, -.45, .25), .19, .02, mat('#e0f2fe', .05, emit=.4), rot=(90, 0, 0), bev=0)
    cyl((0, 0, -.95), .3, .45, mat('#fb923c', emit=2.5), rot=(180, 0, 0), r2=0, bev=0)

def coin(c, s, w):
    cyl((0, 0, 0), .95, .24, mat('#f472b6' if c != '#f472b6' else c, .18, metal=.6), rot=(90, 0, 0), bev=.06)
    torus((0, -.12, 0), .75, .05, mat(w), rot=(90, 0, 0))
    extruded(star_pts(5, .45, .2), .08, mat(w), loc=(0, -.14, 0), bev=.03)
    cyl((.6, .35, -.55), .7, .2, mat(c, .18, metal=.5), rot=(90, 0, 0), bev=.05)

def target(c, s, w):
    for k, (r, cc) in enumerate(((1.0, w), (.76, c), (.52, w), (.28, c))):
        cyl((0, -k * .06, 0), r, .2, mat(cc), rot=(90, 0, 0), bev=.04)
    cyl((.55, -.55, .55), .05, 1.4, mat(s), rot=(55, 0, 45), bev=0)
    cyl((.06, -.3, .06), .12, .3, mat(s), rot=(-35, 0, 45), r2=0, bev=0)

def gear(c, s, w):
    extruded(gear_pts(10, 1, .8), .35, mat(c), bev=.08)
    cyl((0, -.2, 0), .4, .12, mat(w), rot=(90, 0, 0), bev=.04)
    o = extruded(gear_pts(8, .55, .43), .25, mat(s), bev=.06); o.location = (.95, .3, .75)

def star(c, s, w):
    extruded(star_pts(5, 1.1, .5), .45, mat(c), bev=.17)
    ball((-.85, -.2, .7), .14, mat(w)); ball((.95, -.1, -.6), .1, mat(s))

def calendar(c, s, w):
    box((0, 0, -.1), (1.75, .3, 1.6), mat(w, .25), bev=.14); box((0, 0, .58), (1.75, .32, .38), mat(c), bev=.12)
    for x in (-.45, .45): cyl((x, 0, .85), .07, .4, mat(s), bev=.03)
    for i in range(3):
        for j in range(3):
            box((-.5 + i * .5, -.17, .12 - j * .36), (.3, .05, .24), mat(c if (i, j) == (1, 1) else '#f5d0fe'), bev=.04)

def cursor(c, s, w):
    extruded([(0, 1), (0, -.45), (.32, -.18), (.56, -.72), (.76, -.62), (.52, -.08), (.92, -.04)], .28, mat(c), loc=(-.4, 0, .1), bev=.09, scale=1.25)
    torus((-.4, .2, 1.3), .32, .04, mat(s), rot=(90, 0, 0)); torus((-.4, .25, 1.3), .55, .03, mat(s), rot=(90, 0, 0))

def play(c, s, w):
    box((0, 0, 0), (2.1, .45, 1.45), mat(c), bev=.36)
    extruded([(-.3, .4), (-.3, -.4), (.42, 0)], .18, mat(w), loc=(0, -.25, 0), bev=.06)

def bulb(c, s, w):
    ball((0, 0, .35), .78, mat('#fdf2f8', .05, trans=.85, coat=.2))
    ball((0, 0, .35), .3, mat(c, emit=3))
    for k in range(3): cyl((0, 0, -.5 - k * .16), .33 - k * .03, .14, mat(w if k % 2 else s, .3, metal=.3), bev=.03)
    cyl((0, 0, -1.0), .14, .1, mat(s), bev=.02)

def code(c, s, w):
    box((0, 0, 0), (1.9, .4, 1.6), mat(c), bev=.38)
    m = mat(w)
    extruded([(0, 0), (.42, .38), (.42, .2), (.2, 0), (.42, -.2), (.42, -.38)], .12, m, loc=(-.68, -.26, 0), bev=.03)
    extruded([(0, 0), (-.42, .38), (-.42, .2), (-.2, 0), (-.42, -.2), (-.42, -.38)], .12, m, loc=(.68, -.26, 0), bev=.03)
    extruded([(.12, .45), (.24, .45), (-.12, -.45), (-.24, -.45)], .12, mat(s), loc=(0, -.26, 0), bev=.03)

SHAPES = {f.__name__: f for f in (phone, pin, chat, mail, headset, chart, search, megaphone, heart, rocket, coin, target, gear, star, calendar, cursor, play, bulb, code)}

def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
    e = sc.eevee; e.taa_render_samples = 48
    for k in ('use_raytracing', 'use_shadows'):
        if hasattr(e, k): setattr(e, k, True)
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = 640
    sc.view_settings.view_transform = 'Khronos PBR Neutral'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    wd = bpy.data.worlds.new('w'); wd.use_nodes = True; bg = wd.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = lin('#fff1f8'); bg.inputs['Strength'].default_value = .9; sc.world = wd
    def light(loc, power, size, col):
        d = bpy.data.lights.new('l', 'AREA'); d.energy = power; d.size = size; d.color = lin(col)[:3]
        o = bpy.data.objects.new('l', d); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    light((-4, -5, 5), 900, 5, '#ffffff'); light((5, 2, 3), 500, 4, '#ffd6ea'); light((0, -6, -3), 160, 6, '#e0f2fe')
    return sc

def render(name, cname, aname):
    sc = scene(); c = COLORS[cname]; s = SECOND[cname]
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    SHAPES[name](c, s, '#ffffff')
    for o in list(sc.objects):
        if o.type == 'MESH': o.parent = root
    root.rotation_euler = [math.radians(a) for a in ANGLES[aname]]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(v) for o in sc.objects if o.type == 'MESH' for v in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    mid = (lo + hi) / 2
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = max(hi.x - lo.x, hi.z - lo.z) * 1.28
    cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = mid + Vector((0, -10, 1.2)); cam.rotation_euler = (Vector(mid) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, f'{name}-{cname}-{aname}.png')
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    if os.environ.get('ONE'): COLORS = {k: COLORS[k] for k in os.environ['ONE'].split(',')}; ANGLES = {'a': ANGLES['a']}
    names = sys.argv[1:] or list(SHAPES)
    for n in names:
        for cn in COLORS:
            for an in ANGLES:
                if os.path.exists(os.path.join(OUT, f'{n}-{cn}-{an}.png')): continue
                t = time.time()
                try: render(n, cn, an); print('DONE', n, cn, an, round(time.time() - t, 1), flush=True)
                except Exception as ex: print('FAIL', n, cn, an, ex, flush=True)
    print('ALLDONE', flush=True)
