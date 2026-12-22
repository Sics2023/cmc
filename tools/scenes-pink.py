# Pink re-render of every scene: same models, a bright pink / lilac / white palette, pink-chrome marbles.
import bpy, sys, os, math, colorsys, time
src = open(os.path.join(os.getcwd(), 'art.py'), encoding='utf8').read().split("if __name__")[0]
exec(src)

BACK = {'#2438E0': '#F8C9DE', '#0B5D45': '#E6D6FF', '#FF8FB8': '#F9CCE0', '#FF4B1F': '#FAD0E2', '#B9A4FF': '#E4D3FF', '#0E3B2E': '#F6C8DD',
        '#FFB400': '#FBD5E6', '#4A22D4': '#E2D2FF', '#FF5C93': '#F9CBDF', '#15131F': '#F4CFE2', '#FFFFFF': '#FFFFFF'}
def pinkify(h):
    h = h.upper()
    if h in BACK: return ('#D6ECFD' if SKY and h != '#FFFFFF' else BACK[h])
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    hh, l, s = colorsys.rgb_to_hls(r, g, b)
    if l > .86 or s < .12: return '#FFFFFF' if l > .9 else '#FBE7F1'
    deg = hh * 360
    hue = 328 if (deg < 60 or deg > 300) else 286 if 200 <= deg <= 300 else 340 if 60 <= deg < 150 else 300
    if SKY: hue = 204 if hue in (286, 300) else 330
    nl = min(max(l, .42), .78); ns = .78
    rr, gg, bb = colorsys.hls_to_rgb(hue / 360, nl, ns)
    return '#%02X%02X%02X' % (int(rr * 255), int(gg * 255), int(bb * 255))

SKY = os.environ.get('SKY') == '1'
_mat = mat
def mat(col, *a, **k): return _mat(pinkify(col), *a, **k)
def gold(): return _mat('#F472B6', .14, .85, 0)       # pink chrome marble
_stage = stage
def stage(bg, *a, **k):
    k['rim'] = '#FFD6EA'; k['world'] = .62; k['kp'] = k.get('kp', 900) * 1.05
    return _stage(pinkify(bg), *a, **k)
# rebind so scene functions pick up the overrides
for n in list(S): S[n].__globals__.update(mat=mat, gold=gold, stage=stage)

def still(name, w, h, out, spp):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; S[name]()
    sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    e = sc.eevee; e.taa_render_samples = spp
    for kk, v in (('use_raytracing', True), ('use_shadows', True), ('use_gtao', True)):
        if hasattr(e, kk): setattr(e, kk, v)
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.view_settings.view_transform = 'Khronos PBR Neutral'
    sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = out; t = time.time(); bpy.ops.render.render(write_still=True)
    print('DONE', name, round(time.time() - t, 1), flush=True)

def sprite(out):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    stage('#ffffff', cam=(0, -13, 1), tgt=(0, 0, 1), lens=212, world=.9)
    bpy.data.objects['cy'].visible_camera = False
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(0, 0, 1), segments=64, ring_count=32); o = bpy.context.object; fin(o, gold())
    sc.camera.data.dof.use_dof = False
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = 420; sc.view_settings.view_transform = 'Khronos PBR Neutral'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = out; bpy.ops.render.render(write_still=True); print('DONE ball', flush=True)

a = sys.argv[1:]
os.makedirs('pink', exist_ok=True)
if a and a[0] == "ball": sprite(os.path.join(os.getcwd(), 'pink', 'ball.png'))
else:
    for n in (a or list(S)):
        try: still(n, 1600, 900, os.path.join(os.getcwd(), 'pink', n + ('-sky' if SKY else '') + '.png'), 64)
        except Exception as ex: print('FAIL', n, repr(ex)[:240], flush=True)
