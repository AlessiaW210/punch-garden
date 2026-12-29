# 观星台的豪华大躺椅（第五轮）：在 Blender 里用脚本做，导出成 assets/models/glb/lounger-*.glb。
# 跑法：/Applications/Blender.app/Contents/MacOS/Blender --background --python blender/lounger.py -- <项目目录> [preview]
# 样子：一张两个人也躺得下的贵妃榻。
#   金色雕花的木底座，六条旋木短腿，底边一圈扇贝形的裙边；
#   厚厚的丝绒床垫，一颗颗拉扣把面压出菱格的小坑；靠背斜着弯起来，也是拉扣丝绒，边上一道金线；
#   两头是圆滚滚的扶手枕，端头一枚金扣；床上两个大方枕、一个小圆枕，脚头搭一条有褶的毯子。
# 尺寸直接用花园的单位：宽 1.3，长 2.1，床面高约 0.42（Punch 坐着刚好）。面朝 -Y（导出后朝 +Z），头在 +Y。
# 颜色写进顶点色，不用贴图。这个文件是自己新写的。
import bpy, bmesh, math, sys, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ROOT = argv[0] if argv else os.getcwd()
PREVIEW = 'preview' in argv
OUT = os.path.join(ROOT, 'assets', 'models', 'glb')
PRE = os.path.join(ROOT, 'blender', 'preview')
os.makedirs(OUT, exist_ok=True)
os.makedirs(PRE, exist_ok=True)


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def hashf(v):
    s = math.sin(v.x * 127.1 + v.y * 311.7 + v.z * 74.7) * 43758.5453
    return s - math.floor(s)


def paint(obj, fn):
    me = obj.data
    if not me.color_attributes:
        me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    attr = me.color_attributes[0]
    me.color_attributes.active_color = attr
    for v in me.vertices:
        c = fn(v.co, v.normal)
        attr.data[v.index].color = (c[0], c[1], c[2], 1.0)


def flat(color, var=0.08):
    return lambda co, n: [x * (1 - var / 2 + var * hashf(co * 37)) for x in color]


def apply_mods(obj):
    bpy.context.view_layer.objects.active = obj
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def box(name, at, size, color, bevel=0.03, sub=2, shade=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3
    if sub:
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = sub
    apply_mods(o)
    bpy.ops.object.shade_smooth()
    paint(o, shade or flat(color))
    return o


def cyl(name, at, r, h, color, rot=(0, 0, 0), verts=24, bevel=0.01):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=at, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
        apply_mods(o)
    bpy.ops.object.shade_smooth()
    paint(o, flat(color))
    return o


def ball(name, at, sc, color, detail=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1, location=at)
    o = bpy.context.active_object
    o.name = name
    o.scale = sc
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    paint(o, flat(color, 0.04))
    return o


def tufted(name, at, size, color, rows, cols, depth=0.018, button=None, tilt=0.0):
    """拉扣软垫：细分的圆角块，在一格格的扣子位置往下压一个小坑，坑和坑之间鼓起来。"""
    o = box(name, (0, 0, 0), size, color, bevel=min(size) * 0.35, sub=3)
    sx, sy, sz = size
    dents = []
    for i in range(rows):
        for j in range(cols):
            off = 0.5 if i % 2 else 0.0
            u = (j + 0.5 + off) / (cols + (0.5 if i % 2 else 0)) - 0.5
            v = (i + 0.5) / rows - 0.5
            dents.append((u * sx * 0.9, v * sy * 0.9))
    me = o.data
    for vtx in me.vertices:
        if vtx.co.z < sz * 0.3:
            continue
        d = min(math.hypot(vtx.co.x - x, vtx.co.y - y) for x, y in dents)
        vtx.co.z -= depth * math.exp(-(d / 0.035) ** 2)
        vtx.co.z += depth * 0.25 * (1 - math.exp(-(d / 0.06) ** 2))
    me.update()
    deep = [x * 0.72 for x in color]

    def shade(co, n):
        d = min(math.hypot(co.x - x, co.y - y) for x, y in dents)
        k = math.exp(-(d / 0.03) ** 2)
        c = [color[i] + (deep[i] - color[i]) * k for i in range(3)]
        sheen = 0.06 * max(0.0, n.z)   # 丝绒朝上的面亮一点
        return [x * (0.96 + sheen + 0.04 * hashf(co * 53)) for x in c]
    paint(o, shade)
    o.rotation_euler = (tilt, 0, 0)
    o.location = at
    bpy.ops.object.transform_apply(location=True, rotation=True)
    parts = [o]
    if button:
        from mathutils import Matrix
        M = Matrix.Translation(Vector(at)) @ Matrix.Rotation(tilt, 4, 'X')
        for x, y in dents:
            bt = ball(name + '-btn', (x, y, sz / 2 - depth * 0.7), (0.014, 0.014, 0.01), button, 1)
            bt.data.transform(M)
            parts.append(bt)
    return parts


def build(velvet, blanket, pillow, name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    GOLD = lin('d8b058'); GOLD_D = lin('a8843a'); WOOD = lin('7a5434'); CREAM = lin('fbf1e0')
    V = lin(velvet); BL = lin(blanket); PI = lin(pillow)
    W, L = 1.3, 2.1
    parts = []
    # 底座：金色雕花木框
    parts.append(box('base', (0, 0, 0.2), (W, L, 0.16), GOLD, bevel=0.03, sub=1,
                     shade=lambda co, n: [c * (0.85 + 0.2 * max(0, n.z) + 0.05 * math.sin(co.x * 60) * math.sin(co.y * 60)) for c in GOLD]))
    # 扇贝形的裙边：一圈半个小圆柱
    for side in (-1, 1):
        for k in range(14):
            y = -L / 2 + (k + 0.5) * L / 14
            parts.append(cyl('scallop', (side * (W / 2 + 0.005), y, 0.115), 0.045, 0.025, GOLD_D, rot=(0, math.pi / 2, 0), verts=16))
    for side in (-1, 1):
        for k in range(6):
            x = -W / 2 + (k + 0.5) * W / 6
            parts.append(cyl('scallop', (x, side * (L / 2 + 0.005), 0.115), 0.045, 0.025, GOLD_D, rot=(math.pi / 2, 0, 0), verts=16))
    # 六条旋木短腿：一节节的金球和圆柱
    for x in (-W / 2 + 0.08, W / 2 - 0.08):
        for y in (-L / 2 + 0.1, 0, L / 2 - 0.1):
            parts.append(cyl('leg', (x, y, 0.07), 0.045, 0.1, GOLD_D, verts=16))
            parts.append(ball('legball', (x, y, 0.03), (0.055, 0.055, 0.04), GOLD))
            parts.append(ball('legball', (x, y, 0.115), (0.06, 0.06, 0.03), GOLD))
    # 床垫：厚厚的拉扣丝绒
    parts += tufted('mattress', (0, -0.12, 0.36), (W - 0.08, L - 0.42, 0.16), V, 7, 5, button=GOLD)
    # 靠背：斜着起来，也是拉扣丝绒；后面一块金边的木板托着
    parts += tufted('back', (0, L / 2 - 0.3, 0.6), (W - 0.12, 0.62, 0.2), V, 4, 5, button=GOLD, tilt=math.radians(62))
    parts.append(cyl('backtrim', (0, L / 2 - 0.15, 0.9), 0.035, W - 0.06, GOLD, rot=(0, math.pi / 2, 0)))
    # 两边圆滚滚的扶手枕，端头一枚金扣
    for side in (-1, 1):
        parts.append(cyl('bolster', (side * (W / 2 - 0.06), 0.1, 0.5), 0.1, 1.05, V, rot=(math.pi / 2, 0, 0), verts=28, bevel=0.03))
        for e in (-1, 1):
            parts.append(ball('cap', (side * (W / 2 - 0.06), 0.1 + e * 0.53, 0.5), (0.06, 0.012, 0.06), GOLD))
    # 枕头：两个大方枕（软软鼓起来），一个小圆枕
    for x in (-0.28, 0.28):
        # 方枕：先在原点做一个软块，四角收、中间鼓，再斜靠到靠背上
        p = box('pillow', (0, 0, 0), (0.44, 0.13, 0.36), CREAM if x < 0 else PI, bevel=0.06, sub=3)
        for vtx in p.data.vertices:
            k = max(0.0, 1 - (vtx.co.x / 0.22) ** 2) * max(0.0, 1 - (vtx.co.z / 0.18) ** 2)
            vtx.co.y *= 0.5 + 1.1 * k
        p.data.update()
        p.location = (x, L / 2 - 0.62, 0.6)
        p.rotation_euler = (math.radians(-28), 0, x * 0.3)
        bpy.ops.object.select_all(action='DESELECT'); p.select_set(True); bpy.context.view_layer.objects.active = p
        bpy.ops.object.transform_apply(location=True, rotation=True)
        parts.append(p)
    parts.append(cyl('roll', (0, L / 2 - 0.72, 0.5), 0.07, 0.42, GOLD_D if False else PI, rot=(0, math.pi / 2, 0), verts=24, bevel=0.02))
    # 毯子：搭在脚头，一道道软褶，边垂下来
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=40, y_subdivisions=24, size=1)
    bl = bpy.context.active_object
    bl.name = 'blanket'
    for vtx in bl.data.vertices:
        u, v = vtx.co.x, vtx.co.y          # -0.5..0.5
        x = u * (W + 0.1)
        y = -L / 2 + 0.25 + v * 0.75
        z = 0.455 + 0.012 * math.sin(u * 40) * (0.6 + 0.4 * math.sin(v * 7))
        over = abs(x) - (W / 2 - 0.02)
        if over > 0:                         # 两边垂下去
            z -= over * 2.2
            x = math.copysign(W / 2 + 0.02 + over * 0.2, x)
        vtx.co = (x, y, z)
    bl.data.update()
    s = bl.modifiers.new('t', 'SOLIDIFY'); s.thickness = 0.012
    apply_mods(bl)
    bpy.ops.object.shade_smooth()
    paint(bl, lambda co, n: [c * (0.9 + 0.12 * (0.5 + 0.5 * math.sin(co.x * 90)) ) for c in BL])
    parts.append(bl)

    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    return obj


def render(obj, path):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'VERTEX'
    scene.display.shading.show_cavity = True
    scene.render.resolution_x = scene.render.resolution_y = 520
    cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = 2.8
    cam = bpy.data.objects.new('c', cd); bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam.location = (2.6, -3.0, 2.4)
    cam.rotation_euler = (Vector((0, 0, 0.4)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def export(obj, path):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_yup=True)
    for extra in (dict(export_vertex_color='ACTIVE'), dict(export_colors=True), {}):
        try:
            bpy.ops.export_scene.gltf(**kw, **extra)
            print('exported', path)
            return
        except TypeError as e:
            print('retry', e)


# Punch 的那张是暮蓝紫的丝绒配奶黄毯子；奥兰的那张是珊瑚橘的丝绒配粉毯子
for name, velvet, blanket, pillow in (('lounger-punch', '5c4e94', 'f4dca6', 'e8c6e0'), ('lounger-oran', 'd0785e', 'f0c4cc', 'fbe0b8')):
    o = build(velvet, blanket, pillow, name)
    if PREVIEW:
        render(o, os.path.join(PRE, name + '.png'))
    export(o, os.path.join(OUT, name + '.glb'))
    print(name, 'verts', len(o.data.vertices))
print('DONE')
