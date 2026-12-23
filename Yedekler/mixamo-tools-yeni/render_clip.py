"""Mixamo FBX -> şeffaf PNG kareleri (Cycles, başsız).

Kullanım:
  python3 -I render_clip.py <skin.fbx> <anim.fbx[+anim2.fbx...]> <out_dir> <view> <width> <fps>
Birden fazla animasyon '+' ile verilirse arka arkaya oynatılır; her parça bir öncekinin bittiği
yerden devam eder (ör. ileri adım + geri adım = yerinde dönen döngü).
view: side | front | three_quarter | <derece>
"""
import math
import os
import sys

import bpy
from mathutils import Vector

skin, anims, out, view, width, fps = sys.argv[1:7]
width, fps = int(width), int(fps)
anims = anims.split('+')
os.makedirs(out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def import_fbx(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path, automatic_bone_orientation=False)
    return [o for o in bpy.data.objects if o not in before]


char = import_fbx(skin)
arm = next(o for o in char if o.type == 'ARMATURE')
meshes = [o for o in char if o.type == 'MESH']
arm.animation_data_create()

segments = []  # (action, slot, start, end)
for path in anims:
    if path == skin:
        act = arm.animation_data.action
        slot = getattr(arm.animation_data, 'action_slot', None)
    else:
        extra = import_fbx(path)
        src = next(o for o in extra if o.type == 'ARMATURE')
        act = src.animation_data.action
        slot = getattr(src.animation_data, 'action_slot', None)
        # Farklı Mixamo indirmelerinde kemik öneki değişebilir (mixamorig: / mixamorig1:)
        sp = src.pose.bones[0].name.split(':')[0] + ':'
        tp = arm.pose.bones[0].name.split(':')[0] + ':'
        if sp != tp:
            fcs = [fc for l in act.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves] if getattr(act, 'layers', None) else list(act.fcurves)
            for fc in fcs:
                fc.data_path = fc.data_path.replace('"' + sp, '"' + tp)
        for o in extra:
            bpy.data.objects.remove(o, do_unlink=True)
    a, b = int(act.frame_range[0]), int(act.frame_range[1])
    # Mixamo döngülerinde son kare ilk karenin tekrarıdır; dikişsiz döngü için atlanır.
    segments.append((act, slot, a, b - 1 if len(anims) == 1 else b))

step = max(1, round(30 / fps))
hips = arm.pose.bones.get('mixamorig:Hips') or arm.pose.bones[0]


def use(seg):
    act, slot, *_ = seg
    arm.animation_data.action = act
    if slot is not None:
        try:
            arm.animation_data.action_slot = slot
        except Exception:
            pass


def hip_world():
    bpy.context.view_layer.update()
    return arm.matrix_world @ hips.head


# Parçaları birbirine bağlayan yatay kaydırmalar
offsets = [Vector((0, 0, 0))]
for i in range(1, len(segments)):
    use(segments[i - 1]); arm.location = offsets[-1]; scene.frame_set(segments[i - 1][3]); end = hip_world()
    use(segments[i]); arm.location = Vector((0, 0, 0)); scene.frame_set(segments[i][2]); start = hip_world()
    d = end - start
    offsets.append(Vector((d.x, d.y, 0)))

# Kadraj: tüm karelerdeki sınır kutusu
lo = Vector((1e9, 1e9, 1e9))
hi = Vector((-1e9, -1e9, -1e9))
for seg, off in zip(segments, offsets):
    use(seg); arm.location = off
    for f in range(seg[2], seg[3] + 1, step):
        scene.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        for m in meshes:
            ev = m.evaluated_get(dg)
            me = ev.to_mesh()
            mw = ev.matrix_world
            for i, v in enumerate(me.vertices):
                if i % 5:
                    continue
                w = mw @ v.co
                lo = Vector(map(min, lo, w))
                hi = Vector(map(max, hi, w))
            ev.to_mesh_clear()

center = (lo + hi) / 2
floor = lo.z

# Kamera (ortografik, hafif yukarıdan)
yaw = {'side': 90, 'front': 0, 'three_quarter': 35}.get(view)
yaw = float(view) if yaw is None else yaw
pitch = 8
cam_data = bpy.data.cameras.new('cam')
cam_data.type = 'ORTHO'
cam = bpy.data.objects.new('cam', cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
yr, pr = math.radians(yaw), math.radians(pitch)
dirv = Vector((math.sin(yr) * math.cos(pr), -math.cos(yr) * math.cos(pr), math.sin(pr)))
cam_data.clip_end = 100

# Uygulamadaki çizim alanıyla aynı oran: 120x100 (genişlik:yükseklik = 1.2). Zemin, çizgi figürdeki
# zemin çizgisiyle aynı yükseklikte (alttan %6) durur; karakter üstte biraz boşlukla sığar.
aspect = 1.2
GROUND = 0.06
ext = hi - lo
horiz = abs(ext.x * math.cos(yr)) + abs(ext.y * math.sin(yr))
cam_data.ortho_scale = max(horiz * 1.06, ext.z * aspect / (1 - GROUND - 0.035))
view_h = cam_data.ortho_scale / aspect
target = Vector((center.x, center.y, floor + (0.5 - GROUND) * view_h / math.cos(pr)))
cam.location = target + dirv * 20
cam.rotation_euler = (-dirv).to_track_quat('-Z', 'Y').to_euler()

# Zemin: yalnızca gölge yakalayıcı (arka plan şeffaf kalır)
bpy.ops.mesh.primitive_plane_add(size=60, location=(center.x, center.y, floor))
bpy.context.active_object.is_shadow_catcher = True


def light(name, energy, color, rot, angle):
    d = bpy.data.lights.new(name, 'SUN')
    d.energy = energy
    d.color = color
    d.angle = math.radians(angle)
    o = bpy.data.objects.new(name, d)
    o.rotation_euler = [math.radians(a) for a in rot]
    scene.collection.objects.link(o)


# Anahtar + dolgu + kontur ışıkları: koyu karakter açık ve koyu temada okunur kalır
light('key', 3.2, (1.0, 0.97, 0.92), (32, 0, yaw + 35), 8)
light('fill', 1.1, (0.85, 0.9, 1.0), (65, 0, yaw - 70), 20)
light('rim', 4.5, (1.0, 0.39, 0.42), (70, 0, yaw + 205), 4)
light('rim2', 2.0, (0.6, 0.8, 1.0), (75, 0, yaw + 140), 4)

world = bpy.data.worlds.new('w')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs[0].default_value = (0.32, 0.33, 0.36, 1)
bg.inputs[1].default_value = 0.6

r = scene.render
r.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = int(os.environ.get('SAMPLES', 24))
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 3
r.film_transparent = True
r.resolution_x = width
r.resolution_y = round(width / aspect)
r.image_settings.file_format = 'PNG'
r.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'

n = 0
for seg, off in zip(segments, offsets):
    use(seg); arm.location = off
    for f in range(seg[2], seg[3] + 1, step):
        scene.frame_set(f)
        r.filepath = os.path.join(out, f'f_{n:04d}.png')
        bpy.ops.render.render(write_still=True)
        n += 1
print('RENDERED', n)
