# Punch 和奥兰：在 Blender 里用脚本做出来。
# 跑法：/Applications/Blender.app/Contents/MacOS/Blender --background --python blender/friends.py -- <项目目录> [preview]
# 做法：
#   1. 身体：一串带半径的点连成骨架形状，用 Skin 修改器长出肉来，再细分、再用噪声把表面顶得毛蓬蓬的。
#   2. 颜色：直接写进顶点颜色（照参考照片的毛色、脸色），和花园别的东西一样不用贴图。
#   3. 脸、眼睛、耳朵、鼻口：单独的小球，绑在头骨上，最后合进身体。
#   4. 骨骼：自己命名的一套骨头，自动算权重。动作一个个写成关键帧，放进各自的 NLA 轨道，导出时每条轨道是一个动作。
# 这个文件是自己新写的。
import bpy, bmesh, math, sys, os, random
from mathutils import Vector, Matrix, Euler, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ROOT = argv[0] if argv else os.getcwd()
PREVIEW = 'preview' in argv
OUT = os.path.join(ROOT, 'assets', 'models', 'glb')
PRE = os.path.join(ROOT, 'blender', 'preview')
os.makedirs(OUT, exist_ok=True)
os.makedirs(PRE, exist_ok=True)


def lin(hexstr):
    h = hexstr.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def mixc(a, b, t):
    t = max(0.0, min(1.0, t))
    return [a[i] + (b[i] - a[i]) * t for i in range(3)]


def hash3(v):
    s = math.sin(v.x * 127.1 + v.y * 311.7 + v.z * 74.7) * 43758.5453
    return s - math.floor(s)


def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def activate(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


# ---------------------------------------------------------------------------
# 身体
# ---------------------------------------------------------------------------

def skin_body(name, points, edges, root, fur_scale, fur_strength):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([p[0] for p in points], edges, [])
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    activate(obj)
    skin = obj.modifiers.new('skin', 'SKIN')
    skin.use_smooth_shade = True
    for i, p in enumerate(points):
        mesh.skin_vertices[0].data[i].radius = (p[1], p[2] if len(p) > 2 else p[1])
    mesh.skin_vertices[0].data[root].use_root = True
    sub = obj.modifiers.new('sub', 'SUBSURF')
    sub.levels = 2
    sub.render_levels = 2
    tex = bpy.data.textures.new(name + '-fur', 'CLOUDS')
    tex.noise_scale = fur_scale
    tex.noise_depth = 2
    disp = obj.modifiers.new('fur', 'DISPLACE')
    disp.texture = tex
    disp.texture_coords = 'LOCAL'
    disp.strength = fur_strength
    disp.mid_level = 0.5
    for m in ['skin', 'sub', 'fur']:
        bpy.ops.object.modifier_apply(modifier=m)
    bpy.ops.object.shade_smooth()
    return obj


def paint(obj, colorize):
    mesh = obj.data
    attr = mesh.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v in mesh.vertices:
        c = colorize(v.co, v.normal)
        attr.data[v.index].color = (c[0], c[1], c[2], 1.0)
    mesh.color_attributes.active_color = attr
    mesh.attributes.default_color_name = 'Col'


def blob(name, at, scale, color, rot=(0, 0, 0), detail=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1, location=at, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.shade_smooth()
    paint(obj, lambda co, n: color)
    return obj


def spike(name, base, tip_offset, radius, color):
    """一撮往外翘的毛：底下粗、尖上细的小圆锥。"""
    tip = Vector(base) + Vector(tip_offset)
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=radius, radius2=0.002, depth=Vector(tip_offset).length, location=(Vector(base) + tip) / 2)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = Vector(tip_offset).to_track_quat('Z', 'Y').to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.shade_smooth()
    paint(obj, lambda co, n: color)
    return obj


def tube(name, pts, radius, color):
    """沿几个点的一根细管（嘴角的笑线）。"""
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 2
    spline = curve.splines.new('POLY')
    spline.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        spline.points[i].co = (p[0], p[1], p[2], 1)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    activate(obj)
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.active_object
    paint(obj, lambda co, n: color)
    return obj


# ---------------------------------------------------------------------------
# 骨骼和姿势
# ---------------------------------------------------------------------------

def make_armature(name, bones):
    arm = bpy.data.armatures.new(name + '-rig')
    rig = bpy.data.objects.new(name + '-rig', arm)
    bpy.context.collection.objects.link(rig)
    activate(rig)
    bpy.ops.object.mode_set(mode='EDIT')
    for b in bones:
        eb = arm.edit_bones.new(b[0])
        eb.head = b[1]
        eb.tail = b[2]
        eb.roll = 0
        if b[3]:
            eb.parent = arm.edit_bones[b[3]]
            eb.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    return rig


def bind(body, rig, extras, head_bone='head'):
    activate(body)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    for e in extras:
        vg = e.vertex_groups.new(name=e.get('bone', head_bone))
        vg.add(list(range(len(e.data.vertices))), 1.0, 'REPLACE')
    activate(body)
    for e in extras:
        e.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    return bpy.context.active_object


POSE_S = 1.0   # 大猴子的上下左右平移按身子大小放大


def pose(rig, spec):
    """spec: {骨头名: (x, y, z) 度}，绕骨架空间的轴、在父骨的静止朝向里转。
    x 正：上→前→下（点头、往前弯）；y 正：上→左外（-x）；z 正：+x 转向 +y。
    特殊的 'lift'：整个身体上下移动（米）；'side'：左右平移。"""
    for pb in rig.pose.bones:
        pb.rotation_quaternion = Quaternion()
        pb.location = Vector()
    for name, val in spec.items():
        if name in ('lift', 'side', 'fwd'):
            continue
        pb = rig.pose.bones[name]
        rest = pb.bone.matrix_local.to_3x3()
        e = Euler([math.radians(a) for a in val], 'XYZ').to_matrix()
        basis = rest.inverted() @ e @ rest
        pb.rotation_quaternion = basis.to_quaternion()
    root = rig.pose.bones['root']
    rest = root.bone.matrix_local.to_3x3()
    move = Vector((spec.get('side', 0), -spec.get('fwd', 0), spec.get('lift', 0))) * POSE_S
    root.location = rest.inverted() @ move


def sym(spec, name, x, y, z):
    spec[name + '.L'] = (x, y, z)
    spec[name + '.R'] = (x, -y, -z)
    return spec


def record(rig, name, frames, length):
    """frames: [(帧, spec)]。存成一个动作，放进 NLA 轨道。"""
    action = bpy.data.actions.new(name)
    rig.animation_data_create()
    rig.animation_data.action = action
    for f, spec in frames:
        pose(rig, spec)
        for pb in rig.pose.bones:
            pb.keyframe_insert('rotation_quaternion', frame=f)
            pb.keyframe_insert('location', frame=f)
    track = rig.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, 1, action)
    strip.action_frame_end = length + 1
    rig.animation_data.action = None
    return action


def cycle(fn, length=48, step=4):
    """把一个随时间变的姿势函数 fn(t, 0..1) 采样成关键帧，首尾相同可以循环。"""
    return [(1 + f, fn(f / length)) for f in range(0, length + 1, step)]


# ---------------------------------------------------------------------------
# Punch：一只小日本猕猴。站高约 1.0（花园里再缩放）。面朝 -Y。
# ---------------------------------------------------------------------------

P_FUR = lin('8b7e71'); P_DARK = lin('6a5f55'); P_LIGHT = lin('a8998a'); P_SKIN = lin('c7aaa0')
P_FACE = lin('f0b4aa'); P_FACE_RIM = lin('cf9c94'); P_EAR = lin('dca094'); P_EYE = lin('22150f'); P_SHINE = lin('ffffff')
P_NOSE = lin('c07c76')


# 第十六轮：Punch 要可爱。大猴子一家照旧写实，只有 Punch 用宝宝的样子：头大一点，眼睛大而亮、往下放，
#   粉色的脸大一圈，口鼻更短，肚子圆，毛色浅一点暖一点（在花园的光里以前看着像灰橡皮泥）
CUTE = 0.0
P_CUTE = ('a8937f', '806f60', 'c4b29e', 'f0a092', 'd68a80')


def build_punch(S=1.0, hf=1.0, tint=None, name='Punch'):
    """S：整体大小；hf：头相对身子的大小（大猴子头小一些）；tint：换一套毛色和脸色。"""
    global P_FUR, P_DARK, P_LIGHT, P_FACE, P_FACE_RIM, CUTE
    keep = (P_FUR, P_DARK, P_LIGHT, P_FACE, P_FACE_RIM)
    CUTE = 1.0 if name == 'Punch' else 0.0
    if CUTE:
        hf = 1.13
        tint = P_CUTE
    if tint:
        P_FUR, P_DARK, P_LIGHT, P_FACE, P_FACE_RIM = [lin(c) for c in tint]
    try:
        return _build_punch(S, hf, name)
    finally:
        P_FUR, P_DARK, P_LIGHT, P_FACE, P_FACE_RIM = keep


HEAD_C = Vector((0, -0.01, 0.84))


def _build_punch(S, hf, name):
    def hs(p, r=None):
        # 头上的点绕头心缩放
        v = Vector(p)
        v = HEAD_C + (v - HEAD_C) * hf
        return tuple(v * S)
    pts0 = [
        ((0, -0.012 * CUTE, 0.36), 0.15 + 0.018 * CUTE, 0.13 + 0.022 * CUTE),     # 0 腰（可爱的 Punch 肚子圆一点）
        ((0, -0.01, 0.52), 0.165, 0.14),  # 1 胸
        ((0, 0, 0.67), 0.085),           # 2 脖子
        ((0, -0.01, 0.84), 0.16),        # 3 头（第十五轮：缩小藏在单独做的头球里）
        ((0, 0, 0.93), 0.07),            # 4 头顶
        ((0.12, 0, 0.62), 0.06),         # 5 左肩
        ((0.19, -0.03, 0.47), 0.05),     # 6 左肘
        ((0.2, -0.07, 0.33), 0.043 + 0.006 * CUTE),     # 7 左手
        ((-0.12, 0, 0.62), 0.06),
        ((-0.19, -0.03, 0.47), 0.05),
        ((-0.2, -0.07, 0.33), 0.043 + 0.006 * CUTE),
        ((0.085, 0, 0.32), 0.08),        # 11 左胯
        ((0.11, -0.05, 0.19), 0.066),    # 12 左膝
        ((0.11, 0, 0.06), 0.045),        # 13 左踝
        ((0.11, -0.08, 0.025), 0.04),    # 14 左脚尖
        ((-0.085, 0, 0.32), 0.08),
        ((-0.11, -0.05, 0.19), 0.066),
        ((-0.11, 0, 0.06), 0.045),
        ((-0.11, -0.08, 0.025), 0.04),
        ((0, 0.13, 0.33), 0.035),        # 19 小尾巴
    ]
    pts = []
    for i, p in enumerate(pts0):
        co = hs(p[0]) if i in (3, 4) else tuple(Vector(p[0]) * S)
        rr = [r * S * (hf if i in (3, 4) else 1) for r in p[1:]]
        pts.append((co, *rr))
    edges = [(0, 1), (1, 2), (2, 3), (3, 4), (1, 5), (5, 6), (6, 7), (1, 8), (8, 9), (9, 10),
             (0, 11), (11, 12), (12, 13), (13, 14), (0, 15), (15, 16), (16, 17), (17, 18), (0, 19)]
    body = skin_body(name, pts, edges, 0, 0.014 * S, 0.026 * S)
    hands = [Vector(pts[i][0]) for i in (7, 10, 14, 18)]
    B = lambda n, at, sc, c, **kw: blob(n, hs(at), tuple(x * S * hf for x in sc), c, **kw)

    # 第十五轮：脸重做。以前是在灰色的头上另外贴一块往外凸的粉色大圆盘，像戴了面具，加上口鼻凸出来，看着像小猪。
    #   照片里 Punch 的脸是平平地陷在一圈毛里的，比头小很多：所以直接把头前面的毛压平成一张脸，脸的颜色画进头上，
    #   眼睛陷在两个浅窝里，上面有一点眼皮；口鼻只往前一点点；耳朵小一点、低一点，长在眼睛两侧。
    #   下面 q 是「头的坐标」：以头心为原点、按头的大小缩放过的位置
    def headq(co):
        return (Vector(co) / S - HEAD_C) / hf
    def faceplane(q):
        return -0.168 + 1.3 * q.x * q.x + 0.9 * (q.z + 0.01) ** 2
    def facemask(q):
        rx = 0.118 + 0.012 * CUTE + 0.1 * max(0.0, q.z)                 # 上宽下窄，有一点心形
        d = (q.x / rx) ** 2 + ((q.z + 0.012) / (0.118 + 0.01 * CUTE)) ** 2
        return smooth(1.05, 0.75, d) * smooth(-0.04, -0.1, q.y)
    EX, EZ = 0.044 + 0.006 * CUTE, 0.018 - 0.01 * CUTE        # 可爱的 Punch：两眼稍分开、放低（眼睛在脸的中线以下，看着更小更乖）
    EYES = [(EX, EZ), (-EX, EZ)]
    ER = 1 + 0.32 * CUTE
    # 头单独用一个细一些的球（身体的网格在头上太粗，整张脸只有二十几个顶点，压不平也画不细）。
    #   身体那一串点里的头缩小藏在里面
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1, location=(0, 0, 0))
    head = bpy.context.active_object
    head.name = 'head'
    from mathutils import noise
    for v in head.data.vertices:
        n0 = v.co.normalized()
        q = Vector((n0.x * (0.2 + 0.008 * CUTE), n0.y * 0.19, n0.z * (0.19 - 0.006 * CUTE)))   # 可爱的 Punch 头稍扁宽，像个小饭团
        w = facemask(q)
        q += n0 * 0.007 * (noise.noise(n0 * 9.0) * 0.8 + noise.noise(n0 * 23.0) * 0.4) * (1 - w)   # 毛蓬蓬的起伏，脸上没有
        yf = faceplane(q)
        for ex, ez in EYES:
            yf += 0.011 * math.exp(-((q.x - ex) ** 2 + (q.z - ez) ** 2) / (0.028 * ER) ** 2)   # 眼窝
        if q.y < yf:
            q.y += (yf - q.y) * w
        v.co = (HEAD_C + q * hf) * S
    head.data.update()
    bpy.ops.object.shade_smooth()
    def col(co, n):
        z = co.z / S
        c = mixc(P_FUR, P_LIGHT, smooth(0.1, -0.6, n.y) * smooth(0.65, 0.4, z) * smooth(0.35, 0.5, z))  # 胸口浅
        c = mixc(c, P_DARK, smooth(0.93, 1.0, z) * 0.35 + smooth(0.2, 0.8, n.y) * 0.25)                    # 头顶和背略深
        q = headq(co)
        rim = facemask(q * 0.82) * (1 - facemask(q))
        c = mixc(c, P_LIGHT, rim * (0.8 - 0.3 * CUTE))                                                                        # 脸外一圈浅色的毛
        f = facemask(q)
        if f > 0:
            skin = mixc(P_FACE, P_FACE_RIM, smooth(-0.03, 0.03, q.z) * 0.7)                                    # 眼睛那一带深一点
            for ex, ez in EYES:
                skin = mixc(skin, P_FACE_RIM, 0.6 * math.exp(-((q.x - ex) ** 2 + (q.z - ez) ** 2) / 0.034 ** 2))
            c = mixc(c, skin, smooth(0.25 - 0.1 * CUTE, 0.6 - 0.2 * CUTE, f))
        d = min((co - h).length for h in hands) / S
        c = mixc(c, P_SKIN, smooth(0.07, 0.03, d))                                                             # 手脚
        k = 0.92 + 0.16 * hash3(co * 40 / S) * (1 - f)
        return [x * k for x in c]
    paint(body, col)
    paint(head, col)

    def at(qx, qy, qz):
        return (HEAD_C.x + qx, HEAD_C.y + qy, HEAD_C.z + qz)
    extras = [
        head,
        B('eye.L', at(EX, -0.150 + 0.002 * CUTE, EZ), (0.028 * ER, 0.02 * ER, 0.027 * ER), P_EYE, detail=3),
        B('eye.R', at(-EX, -0.150 + 0.002 * CUTE, EZ), (0.028 * ER, 0.02 * ER, 0.027 * ER), P_EYE, detail=3),
        # 眼睛里的光：一大一小两点，可爱的 Punch 大一些
        B('shine.L', at(EX + 0.008 * ER, -0.168 - 0.004 * CUTE, EZ + 0.01 * ER), tuple(v * (1 + 0.5 * CUTE) for v in (0.007, 0.004, 0.007)), P_SHINE, detail=1),
        B('shine.R', at(-EX + 0.008 * ER, -0.168 - 0.004 * CUTE, EZ + 0.01 * ER), tuple(v * (1 + 0.5 * CUTE) for v in (0.007, 0.004, 0.007)), P_SHINE, detail=1),
        B('bridge', at(0, -0.163, -0.014 - 0.006 * CUTE), (0.011, 0.006, 0.024 - 0.008 * CUTE), P_FACE),
        # 口鼻：宽一点、扁一点，只往前一点点，和脸连成一片；鼻孔是两道斜斜的小缝，挨得很近。可爱的 Punch 口鼻更小更短
        B('muzzle', at(0, -0.163 + 0.004 * CUTE, -0.05 - 0.004 * CUTE), (0.056 - 0.012 * CUTE, 0.022 - 0.01 * CUTE, 0.04 - 0.008 * CUTE), P_FACE),
        B('nose.L', at(0.0055 - 0.001 * CUTE, -0.183 + 0.009 * CUTE, -0.03 - 0.006 * CUTE), (0.0045 - 0.001 * CUTE, 0.0025, 0.0028 - 0.0008 * CUTE), P_NOSE, rot=(0, 0.5, 0), detail=1),
        B('nose.R', at(-0.0055 + 0.001 * CUTE, -0.183 + 0.009 * CUTE, -0.03 - 0.006 * CUTE), (0.0045 - 0.001 * CUTE, 0.0025, 0.0028 - 0.0008 * CUTE), P_NOSE, rot=(0, -0.5, 0), detail=1),
        B('ear.L', (0.196, 0.0, 0.85), (0.014, 0.04, 0.048), P_EAR, rot=(0, 0, 0.5)),
        B('ear.R', (-0.196, 0.0, 0.85), (0.014, 0.04, 0.048), P_EAR, rot=(0, 0, -0.5)),
        B('earin.L', (0.2, -0.012, 0.848), (0.008, 0.026, 0.032), P_FACE_RIM, rot=(0, 0, 0.5)),
        B('earin.R', (-0.2, -0.012, 0.848), (0.008, 0.026, 0.032), P_FACE_RIM, rot=(0, 0, -0.5)),
    ]
    # 头顶一小撮软毛，往后梳，和身上同色（以前是一排黑色的尖刺）
    for i in range(0 if CUTE else 7):          # 可爱的 Punch 不要这撮（花园里给他长了一层真的毛，见 src/characters/fur.js）
        a = (i / 6 - 0.5) * 1.3
        x = math.sin(a) * 0.05
        extras.append(spike('tuft%d' % i, hs((x, 0.0, 1.015)), tuple(v * S * hf for v in (math.sin(a) * 0.02, 0.035, 0.03 - abs(a) * 0.008)), 0.022 * S * hf, P_FUR))
    # 嘴：口鼻下沿一道浅浅的、两头微微往上的弧线
    mw, my, mz = 1 - 0.25 * CUTE, 0.011 * CUTE, -0.004 * CUTE
    extras.append(tube('mouth', [hs(p) for p in [at(-0.026 * mw, -0.181 + my, -0.066 + mz), at(-0.01 * mw, -0.186 + my, -0.071 + mz), at(0.01 * mw, -0.186 + my, -0.071 + mz), at(0.026 * mw, -0.181 + my, -0.066 + mz)]], 0.0024 * S * hf, P_NOSE))

    bones = [
        ('root', (0, 0, 0), (0, 0, 0.1), None),
        ('hips', (0, 0, 0.3), (0, 0, 0.46), 'root'),
        ('spine', (0, 0, 0.46), (0, 0, 0.66), 'hips'),
        ('neck', (0, 0, 0.66), (0, 0, 0.74), 'spine'),
        ('head', (0, 0, 0.74), (0, 0, 1.0), 'neck'),
        ('tail', (0, 0.08, 0.34), (0, 0.17, 0.32), 'hips'),
    ]
    for s, sx in (('L', 1), ('R', -1)):
        bones += [
            ('upperarm.' + s, (0.12 * sx, 0, 0.62), (0.19 * sx, -0.03, 0.47), 'spine'),
            ('forearm.' + s, (0.19 * sx, -0.03, 0.47), (0.2 * sx, -0.07, 0.33), 'upperarm.' + s),
            ('hand.' + s, (0.2 * sx, -0.07, 0.33), (0.2 * sx, -0.09, 0.27), 'forearm.' + s),
            ('thigh.' + s, (0.085 * sx, 0, 0.32), (0.11 * sx, -0.05, 0.19), 'hips'),
            ('shin.' + s, (0.11 * sx, -0.05, 0.19), (0.11 * sx, 0, 0.06), 'thigh.' + s),
            ('foot.' + s, (0.11 * sx, 0, 0.06), (0.11 * sx, -0.08, 0.025), 'shin.' + s),
        ]
    bones = [(n, tuple(Vector(h) * S), tuple(Vector(t) * S), par) for n, h, t, par in bones]
    rig = make_armature(name, bones)
    body = bind(body, rig, extras)
    return body, rig


def punch_poses():
    def base_sit(t=0):
        b = math.sin(t * 2 * math.pi)
        s = {'lift': -0.2, 'hips': (-8, 0, 0), 'spine': (12 + 2 * b, 0, 0), 'neck': (-4, 0, 0), 'head': (-6, 0, 0)}
        sym(s, 'thigh', -80, -14, 0); sym(s, 'shin', 72, 0, 0); sym(s, 'foot', -6, 0, 0)
        sym(s, 'upperarm', -30, 0, 0); sym(s, 'forearm', -50, 0, -10)
        s['tail'] = (40, 0, 0)
        return s

    def stand(t):
        b = math.sin(t * 2 * math.pi)
        s = {'hips': (6, 0, 0), 'spine': (10 + 1.5 * b, 0, 0), 'neck': (-4, 0, 0), 'head': (-6, 0, 2 * b)}
        sym(s, 'upperarm', -14, 0, 0); sym(s, 'forearm', -22, 0, 0)
        sym(s, 'thigh', -18, -4, 0); sym(s, 'shin', 28, 0, 0); sym(s, 'foot', -10, 0, 0)
        return s

    def walk(t):
        # 小猴子的走路（第五轮重写）：一步一顿、身子跟着左右晃。
        # 落脚时膝盖微弯接住身子（最低），蹬地时最高，一个周期上下两次；腰左右扭、重心往撑地的那只脚挪；
        # 手和脚反着甩，头尽量稳住；尾巴跟着晃。
        w = t * 2 * math.pi
        a, c2 = math.sin(w), math.cos(2 * w)
        s = {'lift': -0.03 - 0.018 * c2, 'side': 0.012 * a, 'hips': (12, 3 * a, 7 * a), 'spine': (16 + 2 * c2, -2 * a, -8 * a),
             'neck': (-8, 0, 3 * a), 'head': (-8 - 2 * c2, -1.5 * a, 2 * a)}
        for side, ph in (('L', 0.0), ('R', math.pi)):
            u = math.sin(w + ph)                 # +1 腿在最前
            swing = max(0.0, math.cos(w + ph))   # 抬腿往前摆的那半步
            s['thigh.' + side] = (-20 + 32 * u - 6 * swing, -5 if side == 'L' else 5, 0)
            s['shin.' + side] = (22 + 42 * swing ** 1.5 + 6 * max(0, -u), 0, 0)
            s['foot.' + side] = (-14 + 18 * max(0, -u) - 10 * swing, 0, 0)
            s['upperarm.' + side] = (-16 - 26 * u, 6 if side == 'L' else -6, 0)
            s['forearm.' + side] = (-34 - 10 * max(0, u), 0, 0)
        s['tail'] = (34, 0, 14 * math.sin(w + 0.6))
        return s

    def drag(t):
        # 拖着奥兰走：左手往后垂着拉住奥兰的手，身子往前倾一点使劲，右手照常甩，时不时回头看一眼
        s = walk(t)
        w = t * 2 * math.pi
        a = math.sin(w)
        s['spine'] = (24, -2 * a, -6 * a)
        s['upperarm.L'] = (38, 14, 0); s['forearm.L'] = (-8, 0, 0); s['hand.L'] = (10, 0, 0)
        look = smooth(0.3, 0.45, t) * smooth(0.8, 0.65, t)
        s['neck'] = (-8, 0, 18 * look)
        s['head'] = (-6, 0, 30 * look)
        return s

    def walk4(t):
        # 大猕猴四脚着地慢慢走：身子往前趴，手掌撑地，前后脚交替
        w = t * 2 * math.pi
        a = math.sin(w)
        s = {'lift': -0.09 - 0.01 * math.cos(2 * w), 'fwd': 0.05, 'hips': (60, 0, 4 * a), 'spine': (20, 0, -4 * a), 'neck': (-40, 0, 0), 'head': (-30, 0, 3 * a)}
        for side, ph in (('L', 0.0), ('R', math.pi)):
            u = math.sin(w + ph)
            s['thigh.' + side] = (-58 + 26 * u, -6 if side == 'L' else 6, 0)
            s['shin.' + side] = (56 + 20 * max(0, math.cos(w + ph)), 0, 0)
            s['foot.' + side] = (-30, 0, 0)
            s['upperarm.' + side] = (-18 - 24 * math.sin(w + ph + math.pi / 2), 4 if side == 'L' else -4, 0)
            s['forearm.' + side] = (-4, 0, 0)
            s['hand.' + side] = (-50, 0, 0)
        s['tail'] = (10, 0, 10 * a)
        return s

    def groom(t):
        # 坐着给同伴理毛：两只手在前面一下一下地拨
        s = base_sit(t)
        w = t * 2 * math.pi * 3
        s['spine'] = (30, 0, 0); s['neck'] = (14, 0, 0); s['head'] = (10, 0, 4 * math.sin(t * 2 * math.pi))
        s['upperarm.L'] = (-60 - 10 * math.sin(w), 0, -10); s['forearm.L'] = (-40, 0, -20)
        s['upperarm.R'] = (-60 - 10 * math.sin(w + 1.6), 0, 10); s['forearm.R'] = (-40, 0, 20)
        return s

    def sit(t):
        s = base_sit(t)
        s['head'] = (-6, 0, 6 * math.sin(t * 2 * math.pi))
        return s

    def hug(t):
        b = math.sin(t * 2 * math.pi)
        s = base_sit(t)
        s['spine'] = (24 + 2 * b, 0, 0)
        s['neck'] = (6, 0, 0)
        s['head'] = (4, 8, -8)
        sym(s, 'upperarm', -78, -8, -18); sym(s, 'forearm', -5, 0, -70); sym(s, 'hand', 0, 0, -25)
        sym(s, 'thigh', -78, -22, 0)
        return s

    def look_up(t):
        s = base_sit(t)
        s['spine'] = (0, 0, 0)
        s['neck'] = (-18, 0, 0)
        s['head'] = (-34, 0, 4 * math.sin(t * 2 * math.pi))
        sym(s, 'upperarm', -22, 0, 0); sym(s, 'forearm', -60, 0, -15)
        return s

    def sleep(t):
        b = math.sin(t * 2 * math.pi)
        s = base_sit(t)
        s['spine'] = (30 + 3 * b, 0, 0); s['neck'] = (8, 0, 0); s['head'] = (6, 0, 14)
        sym(s, 'thigh', -100, -10, 0); sym(s, 'shin', 100, 0, 0)
        sym(s, 'upperarm', -55, -10, -10); sym(s, 'forearm', -20, 0, -60)
        return s

    def carry(t):
        # 白天抱着奥兰走：腿照常走，手臂一直环抱在胸前，身子稍往后仰一点，抱得稳
        s = walk(t)
        a = math.sin(t * 2 * math.pi)
        s['spine'] = (4, 0, -3 * a)
        s['neck'] = (-4, 0, 0)
        s['head'] = (-2, 10, 2 * a)
        sym(s, 'upperarm', -70, -8, -18); sym(s, 'forearm', -5, 0, -70); sym(s, 'hand', 0, 0, -25)
        return s


    # ---------------- 第七轮：自己玩的时候用的动作 ----------------
    def run(t):
        # 跑：身子前倾，腿甩得更开，两只胳膊往后飘一点
        s = walk(t)
        w = t * 2 * math.pi
        s['lift'] = -0.02 + 0.05 * abs(math.sin(w))
        s['hips'] = (22, 0, 6 * math.sin(w)); s['spine'] = (20, 0, -6 * math.sin(w)); s['neck'] = (-16, 0, 0); s['head'] = (-18, 0, 0)
        for side, ph in (('L', 0.0), ('R', math.pi)):
            u = math.sin(w + ph); swing = max(0.0, math.cos(w + ph))
            s['thigh.' + side] = (-26 + 48 * u, -5 if side == 'L' else 5, 0)
            s['shin.' + side] = (24 + 62 * swing, 0, 0)
            s['upperarm.' + side] = (-20 - 48 * u, 8 if side == 'L' else -8, 0)
            s['forearm.' + side] = (-62, 0, 0)
        return s

    def climb(t):
        # 贴着山坡往上爬：两只手轮流往上够，腿一蹬一蹬
        w = t * 2 * math.pi
        s = {'lift': -0.06, 'hips': (24, 0, 5 * math.sin(w)), 'spine': (10, 0, -5 * math.sin(w)), 'neck': (-20, 0, 0), 'head': (-22, 0, 0), 'tail': (30, 0, 10 * math.sin(w))}
        for side, ph in (('L', 0.0), ('R', math.pi)):
            u = math.sin(w + ph); k = 1 if side == 'L' else -1
            s['upperarm.' + side] = (-120 - 34 * u, -14 * k, 0); s['forearm.' + side] = (-30 + 20 * u, 0, 0); s['hand.' + side] = (-20, 0, 0)
            s['thigh.' + side] = (-62 + 34 * u, -16 * k, 0); s['shin.' + side] = (70 - 30 * u, 0, 0); s['foot.' + side] = (-20, 0, 0)
        return s

    def throw(t):
        # 扔雪球：右手往后抡，再甩出去
        s = stand(t)
        back = smooth(0.0, 0.35, t) * smooth(0.55, 0.42, t)
        out = smooth(0.42, 0.55, t) * smooth(0.95, 0.7, t)
        s['spine'] = (6 - 14 * back + 22 * out, 0, -22 * back + 20 * out)
        s['upperarm.R'] = (-14 - 190 * back - 80 * out, 20 * back, 0); s['forearm.R'] = (-22 - 60 * back, 0, 0)
        s['upperarm.L'] = (-40 * back - 10, -20 * back, 0)
        return s

    def cheer(t):
        # 高兴得蹦起来，两只手举过头顶挥
        w = t * 2 * math.pi * 2
        s = stand(t)
        s['lift'] = 0.09 * abs(math.sin(w)) - 0.01
        s['spine'] = (0, 0, 6 * math.sin(w)); s['head'] = (-16, 0, 0)
        sym(s, 'upperarm', 0, -140 - 14 * math.sin(w * 2), 0); sym(s, 'forearm', 0, -20, 0)
        return s

    def refuse(t):
        # 说不：两只胳膊抱在胸前，头使劲左右摇，一只脚点地
        w = t * 2 * math.pi
        s = stand(t)
        s['spine'] = (2, 0, 0); s['head'] = (-4, 0, 34 * math.sin(w * 3)); s['neck'] = (-2, 0, 10 * math.sin(w * 3))
        sym(s, 'upperarm', -58, 6, -10); sym(s, 'forearm', -20, 0, -88)
        s['foot.R'] = (-10 - 22 * max(0, math.sin(w * 4)), 0, 0)
        return s

    def stomp(t):
        # 发火：两只拳头往下甩，两脚轮流跺地
        w = t * 2 * math.pi * 2
        s = stand(t)
        s['lift'] = -0.02; s['spine'] = (22, 0, 8 * math.sin(w)); s['head'] = (2, 0, -10 * math.sin(w))
        for side, ph in (('L', 0.0), ('R', math.pi)):
            u = max(0, math.sin(w + ph)); k = 1 if side == 'L' else -1
            s['thigh.' + side] = (-18 - 62 * u, -6 * k, 0); s['shin.' + side] = (28 + 50 * u, 0, 0)
            s['upperarm.' + side] = (10 - 50 * u, -26 * k, 0); s['forearm.' + side] = (-30 - 40 * u, 0, 0)
        return s

    def flat():
        # 仰面朝天躺着
        return {'lift': -0.2, 'hips': (-88, 0, 0), 'spine': (-2, 0, 0), 'neck': (10, 0, 0), 'head': (8, 0, 0), 'tail': (70, 0, 0)}

    def tantrum(t):
        # 躺在地上打滚耍赖：手脚乱蹬
        w = t * 2 * math.pi * 3
        s = flat()
        s['hips'] = (-88, 14 * math.sin(w / 3), 0); s['head'] = (6, 0, 20 * math.sin(w / 3))
        for side, ph in (('L', 0.0), ('R', math.pi)):
            u = math.sin(w + ph); k = 1 if side == 'L' else -1
            s['thigh.' + side] = (-70 + 40 * u, -14 * k, 0); s['shin.' + side] = (60 - 40 * u, 0, 0)
            s['upperarm.' + side] = (-80 - 45 * u, -30 * k, 0); s['forearm.' + side] = (-30, 0, 0)
        return s

    def sprawl(t):
        # 喝醉了：四仰八叉地睡，肚子一起一伏，一条腿偶尔抽一下
        b = math.sin(t * 2 * math.pi)
        s = flat()
        s['spine'] = (-2 + 3 * b, 0, 0); s['head'] = (4, 0, 24)
        s['upperarm.L'] = (0, -96, 0); s['forearm.L'] = (0, -22, 0)
        s['upperarm.R'] = (0, 116, 0); s['forearm.R'] = (0, 30, 0)
        s['thigh.L'] = (-12, -44, 0); s['shin.L'] = (26, 0, 0)
        s['thigh.R'] = (-34 - 6 * max(0, math.sin(t * 2 * math.pi * 3)), 40, 0); s['shin.R'] = (64, 0, 0)
        return s

    def eat(t):
        # 坐着，两只手捧到嘴边，一口一口地啃
        w = t * 2 * math.pi * 4
        s = base_sit(t)
        s['spine'] = (12, 0, 0); s['head'] = (2 + 5 * math.sin(w), 0, 0)
        sym(s, 'upperarm', -74, 4, -8); sym(s, 'forearm', -62, 0, -34); sym(s, 'hand', -10, 0, 0)
        return s

    def drink(t):
        # 仰头喝一大口：右手举杯，喝完抹抹嘴
        up = smooth(0.1, 0.35, t) * smooth(0.8, 0.6, t)
        s = base_sit(t)
        s['spine'] = (12 - 16 * up, 0, 0); s['neck'] = (-4 - 12 * up, 0, 0); s['head'] = (-2 - 26 * up, 0, 0)
        s['upperarm.R'] = (-60 - 34 * up, 4, 10); s['forearm.R'] = (-60 - 20 * up, 0, 34)
        s['upperarm.L'] = (-34, 0, 0); s['forearm.L'] = (-50, 0, -10)
        return s

    def sour(t):
        # 酸得缩成一团：肩膀耸起来，两只手捂着腮帮子，浑身哆嗦
        w = t * 2 * math.pi * 10
        s = stand(t)
        s['lift'] = -0.05; s['spine'] = (20, 0, 4 * math.sin(w)); s['neck'] = (6, 0, 0); s['head'] = (10, 0, 9 * math.sin(w))
        sym(s, 'upperarm', -96, 6, -10); sym(s, 'forearm', -70, 0, -16)
        sym(s, 'thigh', -36, 4, 0); sym(s, 'shin', 56, 0, 0); sym(s, 'foot', -20, 0, 0)
        return s

    def count(t):
        # 捉迷藏数数：两只手捂住眼睛
        s = stand(t)
        s['spine'] = (20, 0, 0); s['neck'] = (6, 0, 0); s['head'] = (14, 0, 5 * math.sin(t * 2 * math.pi * 2))
        sym(s, 'upperarm', -108, 4, -14); sym(s, 'forearm', -66, 0, -30)
        return s

    def wrestle(t):
        # 打闹：半蹲着，两只手往前推推搡搡
        w = t * 2 * math.pi * 3
        s = stand(t)
        s['lift'] = -0.05 + 0.02 * math.sin(w * 2); s['hips'] = (16, 0, 10 * math.sin(w)); s['spine'] = (24, 0, -14 * math.sin(w)); s['head'] = (-18, 0, 8 * math.sin(w))
        s['upperarm.L'] = (-84 - 24 * math.sin(w), -14, 0); s['forearm.L'] = (-30 + 22 * math.sin(w), 0, 0)
        s['upperarm.R'] = (-84 + 24 * math.sin(w), 14, 0); s['forearm.R'] = (-30 - 22 * math.sin(w), 0, 0)
        sym(s, 'thigh', -44, -14, 0); sym(s, 'shin', 56, 0, 0); sym(s, 'foot', -14, 0, 0)
        return s

    def feed(t):
        # 把果子举到别人嘴边：踮起脚，右手往上往前送
        b = math.sin(t * 2 * math.pi * 2)
        s = stand(t)
        s['lift'] = 0.01 + 0.015 * b; s['spine'] = (4, 0, 8); s['head'] = (-20, 0, 0)
        s['upperarm.R'] = (-128 - 6 * b, 0, 8); s['forearm.R'] = (-14, 0, 0)
        s['upperarm.L'] = (-30, -20, 0)
        return s

    def stir(t):
        # 掌勺：右手握着勺子在锅里画圈，左手扶着锅沿
        w = t * 2 * math.pi * 2
        s = stand(t)
        s['spine'] = (16 + 3 * math.sin(w), 0, 5 * math.cos(w)); s['head'] = (6, 0, 4 * math.sin(w))
        s['upperarm.R'] = (-58 + 9 * math.sin(w), 0, 4 + 14 * math.cos(w)); s['forearm.R'] = (-34 - 9 * math.sin(w), 0, 10)
        s['upperarm.L'] = (-52, -6, 0); s['forearm.L'] = (-34, 0, -10)
        return s

    def wave(t):
        # 招手：一只手举高左右挥
        w = t * 2 * math.pi * 3
        s = stand(t)
        s['head'] = (-12, 8, 0)
        s['upperarm.R'] = (0, 138, 0); s['forearm.R'] = (0, 10 + 28 * math.sin(w), 0)
        return s

    def hold(t):
        # 坐着把小猴子搂在怀里，轻轻左右摇，低头看它
        b = math.sin(t * 2 * math.pi)
        s = base_sit(t)
        s['hips'] = (-8, 3 * b, 0); s['spine'] = (12, 2 * b, 0); s['neck'] = (10, 0, 0); s['head'] = (14, 4 * b, 0)
        sym(s, 'upperarm', -56, -10, -10); sym(s, 'forearm', -30, 0, -58); sym(s, 'hand', 0, 0, -20)
        return s

    def stand_hug(t):
        # 站着把奥兰搂在怀里，轻轻晃
        b = math.sin(t * 2 * math.pi)
        s = stand(t)
        s['side'] = 0.01 * b; s['spine'] = (4 + b, 0, -3 * b); s['head'] = (2, 8, -6)
        sym(s, 'upperarm', -70, -8, -18); sym(s, 'forearm', -5, 0, -70); sym(s, 'hand', 0, 0, -25)
        return s

    EXTRA = {'stand_hug': stand_hug, 'run': run, 'climb': climb, 'throw': throw, 'cheer': cheer, 'refuse': refuse, 'stomp': stomp, 'tantrum': tantrum, 'sprawl': sprawl,
             'eat': eat, 'drink': drink, 'sour': sour, 'count': count, 'wrestle': wrestle, 'feed': feed, 'stir': stir, 'wave': wave, 'hold': hold}

    return {'stand': stand, 'walk': walk, 'carry': carry, 'drag': drag, 'sit': sit, 'hug': hug, 'look_up': look_up, 'sleep': sleep, 'walk4': walk4, 'groom': groom, **EXTRA}


# ---------------------------------------------------------------------------
# 奥兰：橙色的猩猩玩偶。毛长而蓬，米色的大脸盘、大嘴套、圆眼睛，手脚是米粉色的。
# ---------------------------------------------------------------------------

O_FUR = lin('c4561b'); O_DARK = lin('a24515'); O_FACE = lin('f1d3a9'); O_MUZZLE = lin('f3dcb6'); O_RING = lin('f6ecd9')
O_EYE = lin('15100c'); O_PAD = lin('d9a07c'); O_LINE = lin('4a3326')


def build_oran():
    pts = [
        ((0, 0, 0.3), 0.17, 0.15),       # 0 腰
        ((0, 0, 0.47), 0.18, 0.15),      # 1 胸
        ((0, 0, 0.6), 0.12),             # 2 脖子
        ((0, -0.01, 0.76), 0.21),        # 3 头
        ((0, 0.01, 0.9), 0.12),          # 4 头顶
        ((0.15, 0, 0.55), 0.075),        # 5 左肩
        ((0.27, -0.02, 0.38), 0.068),    # 6 左肘
        ((0.31, -0.03, 0.2), 0.07),      # 7 左手
        ((-0.15, 0, 0.55), 0.075),
        ((-0.27, -0.02, 0.38), 0.068),
        ((-0.31, -0.03, 0.2), 0.07),
        ((0.1, 0, 0.24), 0.09),          # 11 左胯
        ((0.12, -0.02, 0.13), 0.075),    # 12 左膝
        ((0.12, 0, 0.05), 0.06),         # 13 左踝
        ((0.12, -0.1, 0.035), 0.065),    # 14 左脚
        ((-0.1, 0, 0.24), 0.09),
        ((-0.12, -0.02, 0.13), 0.075),
        ((-0.12, 0, 0.05), 0.06),
        ((-0.12, -0.1, 0.035), 0.065),
    ]
    edges = [(0, 1), (1, 2), (2, 3), (3, 4), (1, 5), (5, 6), (6, 7), (1, 8), (8, 9), (9, 10),
             (0, 11), (11, 12), (12, 13), (13, 14), (0, 15), (15, 16), (16, 17), (17, 18)]
    body = skin_body('Oran', pts, edges, 0, 0.011, 0.04)
    pads = [Vector(pts[i][0]) for i in (7, 10, 14, 18)]

    def col(co, n):
        c = mixc(O_FUR, O_DARK, 0.5 * hash3(co * 25) + 0.2 * smooth(0.2, 0.8, n.y))
        d = min((co - p).length for p in pads)
        c = mixc(c, O_PAD, smooth(0.085, 0.045, d))
        k = 0.88 + 0.24 * hash3(co * 60)
        return [x * k for x in c]
    paint(body, col)

    extras = [
        blob('face', (0, -0.15, 0.765), (0.15, 0.07, 0.16), O_FACE),
        blob('muzzle', (0, -0.215, 0.69), (0.115, 0.075, 0.08), O_MUZZLE),
        blob('nose.L', (0.022, -0.288, 0.72), (0.009, 0.006, 0.006), O_LINE, detail=1),
        blob('nose.R', (-0.022, -0.288, 0.72), (0.009, 0.006, 0.006), O_LINE, detail=1),
        blob('ring.L', (0.068, -0.2, 0.8), (0.045, 0.03, 0.045), O_RING),
        blob('ring.R', (-0.068, -0.2, 0.8), (0.045, 0.03, 0.045), O_RING),
        blob('eye.L', (0.068, -0.222, 0.8), (0.028, 0.02, 0.03), O_EYE),
        blob('eye.R', (-0.068, -0.222, 0.8), (0.028, 0.02, 0.03), O_EYE),
        blob('shine.L', (0.076, -0.24, 0.812), (0.008, 0.005, 0.008), P_SHINE, detail=1),
        blob('shine.R', (-0.06, -0.24, 0.812), (0.008, 0.005, 0.008), P_SHINE, detail=1),
        blob('ear.L', (0.205, -0.02, 0.77), (0.025, 0.055, 0.06), O_FACE, rot=(0, 0, 0.3)),
        blob('ear.R', (-0.205, -0.02, 0.77), (0.025, 0.055, 0.06), O_FACE, rot=(0, 0, -0.3)),
    ]
    # 嘴上一道笑线
    smile = [(-0.07, -0.278, 0.685), (-0.035, -0.29, 0.668), (0, -0.293, 0.663), (0.035, -0.29, 0.668), (0.07, -0.278, 0.685)]
    extras.append(tube('smile', smile, 0.0045, O_LINE))

    bones = [
        ('root', (0, 0, 0), (0, 0, 0.1), None),
        ('hips', (0, 0, 0.22), (0, 0, 0.4), 'root'),
        ('spine', (0, 0, 0.4), (0, 0, 0.58), 'hips'),
        ('neck', (0, 0, 0.58), (0, 0, 0.64), 'spine'),
        ('head', (0, 0, 0.64), (0, 0, 0.92), 'neck'),
    ]
    for s, sx in (('L', 1), ('R', -1)):
        bones += [
            ('upperarm.' + s, (0.15 * sx, 0, 0.55), (0.27 * sx, -0.02, 0.38), 'spine'),
            ('forearm.' + s, (0.27 * sx, -0.02, 0.38), (0.31 * sx, -0.03, 0.2), 'upperarm.' + s),
            ('hand.' + s, (0.31 * sx, -0.03, 0.2), (0.32 * sx, -0.04, 0.12), 'forearm.' + s),
            ('thigh.' + s, (0.1 * sx, 0, 0.24), (0.12 * sx, -0.02, 0.13), 'hips'),
            ('shin.' + s, (0.12 * sx, -0.02, 0.13), (0.12 * sx, 0, 0.05), 'thigh.' + s),
            ('foot.' + s, (0.12 * sx, 0, 0.05), (0.12 * sx, -0.1, 0.035), 'shin.' + s),
        ]
    rig = make_armature('Oran', bones)
    body = bind(body, rig, extras)
    return body, rig


def oran_poses():
    def toy_base():
        s = {'lift': -0.17, 'hips': (-14, 0, 0), 'spine': (-4, 0, 0)}
        sym(s, 'thigh', -84, -22, 0); sym(s, 'shin', 6, 0, 0); sym(s, 'foot', -40, 0, 0)
        sym(s, 'upperarm', -4, 12, 0); sym(s, 'forearm', -10, 0, 0)
        return s

    def limp(t):
        # 白天：就是一只玩偶，软软地靠坐着，头歪向一边
        s = toy_base()
        s['head'] = (12, -16, 8)
        return s

    def alive_sit(t):
        # 夜里活过来：坐着，左右看看，偶尔抬手挥一挥
        a = math.sin(t * 2 * math.pi)
        s = toy_base()
        s['spine'] = (6, 0, 0)
        s['head'] = (-12, 0, 22 * a)
        wave = smooth(0.35, 0.5, t) * smooth(0.85, 0.7, t)
        s['upperarm.R'] = (-4 - 150 * wave, -12 + 30 * wave, 0)
        s['forearm.R'] = (-10 - 30 * wave * (0.5 + 0.5 * math.sin(t * 40)), 0, 0)
        return s

    def talk(t):
        a = math.sin(t * 2 * math.pi * 3)
        s = toy_base()
        s['spine'] = (8, 0, 0)
        s['head'] = (-6 + 7 * a, 8, 6 * math.sin(t * 2 * math.pi))
        s['upperarm.L'] = (-45 - 10 * a, 10, 0); s['forearm.L'] = (-60, 0, -20)
        s['upperarm.R'] = (-30, -10, 0); s['forearm.R'] = (-40, 0, 10)
        return s

    def walk(t):
        a = math.sin(t * 2 * math.pi)
        s = {'lift': -0.015 + 0.015 * abs(math.cos(t * 2 * math.pi)), 'hips': (6, 0, 6 * a), 'spine': (8, 0, -6 * a), 'head': (-4, 0, 4 * a)}
        s['thigh.L'] = (-10 + 28 * a, -4, 0); s['thigh.R'] = (-10 - 28 * a, 4, 0)
        s['shin.L'] = (15 + 20 * max(0, -a), 0, 0); s['shin.R'] = (15 + 20 * max(0, a), 0, 0)
        s['upperarm.L'] = (-10 - 30 * a, 8, 0); s['upperarm.R'] = (-10 + 30 * a, -8, 0)
        sym(s, 'forearm', -15, 0, 0)
        return s

    def hug(t):
        # 夜里抱着 Punch
        b = math.sin(t * 2 * math.pi)
        s = toy_base()
        s['spine'] = (16 + 2 * b, 0, 0)
        s['head'] = (10, -12, 10)
        sym(s, 'upperarm', -70, -6, -20); sym(s, 'forearm', -5, 0, -65)
        return s

    def dragged(t):
        # 被 Punch 拽着一只手往前拖：屁股着地往后仰，右手往前举着被拉住，两条腿软软地拖在后面，一颠一颠
        b = math.sin(t * 2 * math.pi * 2)
        s = toy_base()
        s['lift'] = -0.2 + 0.012 * b
        s['hips'] = (-40, 0, 3 * b); s['spine'] = (-14, 0, 0)
        s['head'] = (16, -10, 10 + 4 * b)
        s['upperarm.R'] = (-115, -10, 0); s['forearm.R'] = (-6, 0, 0)
        s['upperarm.L'] = (-10, 20, 0)
        sym(s, 'thigh', -60, -18, 0); sym(s, 'shin', 4, 0, 0)
        return s

    return {'limp': limp, 'alive_sit': alive_sit, 'talk': talk, 'walk': walk, 'hug': hug, 'dragged': dragged}


# ---------------------------------------------------------------------------
# 预览渲染和导出
# ---------------------------------------------------------------------------

def setup_render():
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    shading = scene.display.shading
    shading.light = 'STUDIO'
    shading.color_type = 'VERTEX'
    shading.show_cavity = True
    scene.render.resolution_x = 520
    scene.render.resolution_y = 520
    scene.render.film_transparent = False
    scene.world = bpy.data.worlds.new('w') if not scene.world else scene.world
    cam_data = bpy.data.cameras.new('cam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 1.35
    cam = bpy.data.objects.new('cam', cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    return cam


def shoot(cam, path, angle):
    d = 4
    cam.location = (math.sin(angle) * -d * -1, -math.cos(angle) * d, 0.75 + 1.2)
    target = Vector((0, 0, 0.45))
    direction = target - Vector(cam.location)
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def export(body, rig, path):
    bpy.ops.object.select_all(action='DESELECT')
    body.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    pose(rig, {})
    kw = dict(filepath=path, export_format='GLB', use_selection=True, export_animations=True,
              export_animation_mode='NLA_TRACKS', export_apply=False, export_yup=True)
    for extra in (dict(export_vertex_color='ACTIVE'), dict(export_colors=True), {}):
        try:
            bpy.ops.export_scene.gltf(**kw, **extra)
            print('exported', path, extra)
            return
        except TypeError as e:
            print('retry export:', e)


def make(name, build, poses, size=1.0):
    global POSE_S
    POSE_S = size
    reset()
    body, rig = build()
    funcs = poses()
    if PREVIEW:
        cam = setup_render()
        for pname, fn in funcs.items():
            pose(rig, fn(0.25))
            bpy.context.view_layer.update()
            shoot(cam, os.path.join(PRE, f'{name}-{pname}.png'), 0.6)
        if name == 'punch':
            # 第十六轮：脸的特写，正面和侧前方各一张
            pose(rig, funcs['stand'](0.25)); bpy.context.view_layer.update()
            cam.data.ortho_scale = 0.55
            for k, ang in (('front', 0.0), ('side', 0.7)):
                cam.location = (math.sin(ang) * 4, -math.cos(ang) * 4, 0.9 * size)
                cam.rotation_euler = (Vector((0, 0, 0.84 * size)) - Vector(cam.location)).to_track_quat('-Z', 'Y').to_euler()
                bpy.context.scene.render.filepath = os.path.join(PRE, f'punch-face-{k}.png')
                bpy.ops.render.render(write_still=True)
            cam.data.ortho_scale = 1.35
    for pname, fn in funcs.items():
        record(rig, pname, cycle(fn), 48)
    export(body, rig, os.path.join(OUT, f'{name}.glb'))
    print(name, 'verts', len(body.data.vertices))


make('punch', build_punch, punch_poses)
if 'punch-only' in argv:
    print('DONE'); raise SystemExit
make('oran', build_oran, oran_poses)
# Punch 的同类（第五轮）：日本猕猴一家。大猴子身子大、头相对小，毛色深一点，脸更红。
MACAQUES = {
    'macaque-dad': (1.7, 0.74, ('8a7a68', '5e5248', 'a69684', 'e07c78', 'c46a66')),
    'macaque-mum': (1.5, 0.8, ('9c8e7e', '6e6256', 'b8aa98', 'ec9a92', 'd0847e')),
    'macaque-kid': (1.2, 0.9, ('948676', '6a5f55', 'b0a290', 'f0aaa2', 'd49890')),
}
only = [a for a in argv if a.startswith('macaque')]
for mname, (S, hf, tint) in MACAQUES.items():
    def mpose():
        f = punch_poses()
        keep = ['stand', 'walk', 'walk4', 'sit', 'groom', 'look_up', 'sleep', 'eat', 'cheer', 'wave', 'drink', 'sprawl']
        keep += ['run', 'count', 'wrestle', 'feed', 'throw'] if mname == 'macaque-kid' else ['hold', 'stir']
        return {k: f[k] for k in keep}
    make(mname, lambda S=S, hf=hf, tint=tint, n=mname: build_punch(S, hf, tint, n), mpose, S)
print('DONE')
