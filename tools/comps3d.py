# Unique 3D compositions on transparent backgrounds: a pastel podium, two or three glossy objects for the
# subject, marbles. Every composition differs (objects, colours, layout, camera).
# usage: python comps.py <art> <count> [start]   -> comps/<art>-<n>.png
import bpy, math, os, sys, random, time
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import icons as I

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'comps')
os.makedirs(OUT, exist_ok=True)
GROUPS = {
  'web': ['code', 'cursor', 'phone', 'gear'], 'seo': ['search', 'chart', 'target', 'star'], 'search': ['search', 'cursor', 'chart', 'target'],
  'social': ['heart', 'chat', 'play', 'star'], 'paid': ['megaphone', 'coin', 'cursor', 'target'], 'google': ['search', 'megaphone', 'coin', 'chart'],
  'performance': ['chart', 'rocket', 'target', 'coin'], 'branding': ['bulb', 'star', 'heart', 'cursor'], 'funnel': ['target', 'gear', 'chart', 'rocket'],
  'contact': ['phone', 'pin', 'chat', 'mail'], 'curious': ['bulb', 'rocket', 'chat', 'star'], 'track': ['chart', 'gear', 'calendar', 'target'], 'blog': ['chat', 'bulb', 'calendar', 'mail'],
}
PALETTE = ['#ec4899', '#8b5cf6', '#38bdf8', '#fb7185', '#d946ef', '#3b82f6']
PASTEL = ['#fce7f3', '#ede9fe', '#e0f2fe', '#ffe4e6', '#fae8ff', '#dbeafe']

def group(fn, c, s, loc, scale, rot):
    before = set(bpy.context.scene.objects)
    fn(c, s, '#ffffff')
    new = [o for o in bpy.context.scene.objects if o not in before and o.type == 'MESH']
    root = bpy.data.objects.new('g', None); bpy.context.scene.collection.objects.link(root)
    for o in new: o.parent = root
    root.location = loc; root.scale = (scale, scale, scale); root.rotation_euler = [math.radians(a) for a in rot]
    return root

def compose(art, n):
    rnd = random.Random(f'{art}-{n}')
    sc = I.scene(); sc.render.resolution_x = sc.render.resolution_y = 1000; sc.eevee.taa_render_samples = 40
    shapes = rnd.sample(GROUPS[art], 3 if rnd.random() < .6 else 2)
    ci = rnd.randrange(6); c1, c2, c3 = PALETTE[ci], PALETTE[(ci + 2) % 6], PALETTE[(ci + 4) % 6]
    # podium (one or two tiers)
    I.cyl((0, 0, -1.45), 1.75, .42, I.mat(PASTEL[ci], .35, coat=.3), bev=.12)
    if rnd.random() < .5: I.cyl((0, 0, -1.1), 1.15, .3, I.mat(PASTEL[(ci + 1) % 6], .35, coat=.3), bev=.1)
    if rnd.random() < .45: I.torus((0, .6, .2), 1.9, .05, I.mat(c3, .2), rot=(90, 0, rnd.choice([0, 15, -15])))
    # main object on the podium, one or two smaller floating beside it
    top = -0.95 if len(bpy.context.scene.objects) else -1.2
    group(I.SHAPES[shapes[0]], c1, c2, (rnd.uniform(-.2, .2), 0, top + .85), 1.0, (rnd.uniform(4, 14), 0, rnd.uniform(-26, 26)))
    side = rnd.choice([-1, 1])
    group(I.SHAPES[shapes[1]], c2, c3, (side * rnd.uniform(1.45, 1.75), -.3, rnd.uniform(.5, 1.2)), rnd.uniform(.42, .55), (rnd.uniform(-10, 20), 0, -side * rnd.uniform(15, 35)))
    if len(shapes) > 2: group(I.SHAPES[shapes[2]], c3, c1, (-side * rnd.uniform(1.4, 1.7), -.2, rnd.uniform(-.6, .2)), rnd.uniform(.34, .44), (rnd.uniform(-10, 20), 0, side * rnd.uniform(15, 35)))
    for k in range(rnd.randint(3, 6)):
        a = rnd.uniform(0, 2 * math.pi); r = rnd.uniform(1.2, 1.8)
        I.ball((r * math.cos(a), -abs(r * math.sin(a)) * .6 - .4, -1.1 + rnd.uniform(0, 1.9)), rnd.uniform(.08, .2), I.mat(rnd.choice([c1, c2, c3, '#ffffff']), .15, metal=.2))
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(v) for o in sc.objects if o.type == 'MESH' for v in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    mid = (lo + hi) / 2
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = max(hi.x - lo.x, hi.z - lo.z) * 1.12
    cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    yaw = math.radians(rnd.uniform(-14, 14)); pitch = rnd.uniform(1.4, 3.2)
    cam.location = mid + Vector((10 * math.sin(yaw), -10 * math.cos(yaw), pitch)); cam.rotation_euler = (Vector(mid) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, f'{art}-{n:02d}.png')
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    arts = sys.argv[1].split(',') if len(sys.argv) > 1 else list(GROUPS)
    count = int(sys.argv[2]) if len(sys.argv) > 2 else 24
    for art in arts:
        for n in range(count):
            if os.path.exists(os.path.join(OUT, f'{art}-{n:02d}.png')): continue
            t = time.time()
            try: compose(art, n); print('DONE', art, n, round(time.time() - t, 1), flush=True)
            except Exception as ex: print('FAIL', art, n, ex, flush=True)
    print('ALLDONE', flush=True)
