"""bpy ortam testi — tek kare: katmanlı kesit (beyaz et + sarı çekirdek).

Video render YOK (kullanıcı isteği): tek PNG. Çalıştırma:
  LD_LIBRARY_PATH=.tc/stubs .tc/venv/bin/python blender/envtest.py
"""
import bpy
import math
import os
from mathutils import Vector

OUT = "blender/out/envtest.png"
W, H = 576, 1024          # 9:16 dikey, test çözünürlüğü
SAMPLES = 16

# --- temiz sahne -----------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def mat(name, color, rough=0.5, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    return m

def shade_smooth_angle(obj, angle_deg=35):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    try:
        bpy.ops.object.shade_auto_smooth(angle=math.radians(angle_deg))
    except Exception:
        for p in obj.data.polygons:
            p.use_smooth = True

# --- katmanlı nesne: dış kabuk (beyaz) + çekirdek (sarı) -------------------
bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1.0, location=(0, 0, 1.0))
egg = bpy.context.active_object
egg.name = "food_outer"
egg.data.materials.append(mat("flesh", (0.97, 0.94, 0.87), 0.45))   # beyaz et

bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.45, location=(0, 0, 1.0))
yolk = bpy.context.active_object
yolk.name = "food_core"
yolk.data.materials.append(mat("core", (1.0, 0.55, 0.05), 0.35))    # sarı çekirdek

# KESİT: x>0 silinir. Yüzeyler: et @ x=0, çekirdek @ x=+0.004 (kameraya/öne)
bpy.ops.mesh.primitive_cube_add(size=4, location=(2.0, 0, 1.0))
cutter = bpy.context.active_object
cutter.name = "cutter"
cutter.hide_render = True
cutter.hide_viewport = True

bpy.ops.mesh.primitive_cube_add(size=4, location=(2.004, 0, 1.0))
cutter2 = bpy.context.active_object
cutter2.name = "cutter2"
cutter2.hide_render = True
cutter2.hide_viewport = True

for obj, cut in ((egg, cutter), (yolk, cutter2)):
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new("cut", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cut
    bpy.ops.object.modifier_apply(modifier=mod.name)
    shade_smooth_angle(obj, 35)

# --- zemin -----------------------------------------------------------------
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
floor = bpy.context.active_object
floor.data.materials.append(mat("floor", (0.30, 0.275, 0.25), 0.9))

# --- bıçak -----------------------------------------------------------------
bpy.ops.mesh.primitive_cube_add(size=1, location=(0.85, -0.25, 2.75))
knife = bpy.context.active_object
knife.name = "knife"
knife.scale = (1.9, 0.035, 0.30)
knife.rotation_euler = (0, math.radians(-38), math.radians(10))
knife.data.materials.append(mat("steel", (0.45, 0.46, 0.50), 0.25, metallic=0.9))

# --- kamera: yüksek 3/4, nesne ~%45 kadraj ---------------------------------
cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
cam.location = (4.8, -5.4, 4.5)
direction = Vector((0, 0, 1.0)) - cam.location
cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
cam_data.lens = 50
scene.camera = cam

# --- ışık: anahtar önden-sol + dolgu kamera tarafından ----------------------
sun_data = bpy.data.lights.new("sun", "SUN")
sun_data.energy = 5.5
sun_data.angle = math.radians(10)
sun = bpy.data.objects.new("sun", sun_data)
scene.collection.objects.link(sun)
sun.rotation_euler = (math.radians(55), math.radians(10), math.radians(35))

fill_data = bpy.data.lights.new("fill", "AREA")
fill_data.energy = 140.0
fill_data.size = 5.0
fill = bpy.data.objects.new("fill", fill_data)
scene.collection.objects.link(fill)
fill.location = (5.0, -4.5, 3.8)
fd = Vector((0, 0, 1.0)) - fill.location
fill.rotation_euler = fd.to_track_quat("-Z", "Y").to_euler()

# arka plan: sıcak koyu gri
scene.world = bpy.data.worlds.new("world")
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.035, 0.032, 0.03, 1.0)
bg.inputs[1].default_value = 1.0

# --- render: Cycles CPU, tek kare ------------------------------------------
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.filepath = OUT
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "Standard"

# Render yalnızca doğrudan çalıştırılınca — export_scene.py import edince sahne
# kurulur ama render ATLANIR (GLB dışa aktarma render gerektirmez).
if __name__ == "__main__":
    os.makedirs("blender/out", exist_ok=True)
    print(f"RENDER başlıyor: {W}x{H}, {SAMPLES} sample, Cycles CPU …")
    bpy.ops.render.render(write_still=True)
    print(f"BİTTİ -> {OUT}")
