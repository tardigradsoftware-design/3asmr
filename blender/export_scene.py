"""envtest stüdyo sahnesini GLB olarak dışa aktarır — RENDER YOK (sadece sahne + export).

Kullanım:  LD_LIBRARY_PATH=$(pwd)/.tc/stubs .tc/venv/bin/python blender/export_scene.py
Çıktı:     blender/out/studio.glb  →  docs/preview/ kopyalanır (Pages 3D gezintisi)
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import envtest  # noqa: E402  — sahneyi kurar; render __name__ korumasıyla atlanır
import bpy  # noqa: E402

OUT_DIR = os.path.join(HERE, "out")
os.makedirs(OUT_DIR, exist_ok=True)
OUT = os.path.join(OUT_DIR, "studio.glb")

bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    export_cameras=True,
    export_lights=True,
    export_apply=True,
)
print(f"[glb] {OUT}  ({os.path.getsize(OUT) // 1024} KB)")
