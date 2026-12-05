"""glTF eklentisindeki modül-seviyesi ctypes importlarını lazy yapar (headless bpy).

Neden: pkg-config/ffi.h yoksa derlenen CPython'da `_ctypes` modülü OLMAZ.
io_scene_gltf2'nin6 dosyası import sırasında `import ctypes` yaptığı için
glTF export (`bpy.ops.export_scene.gltf`) çöküyordu. Bu yamalar import'u
koruma altına alır; ctypes yalnız gerçekten çağrılan sıkıştırma/okuma
yollarında (draco/ktx/meshopt) gerekir — biz o yolları kullanmayız.

Kullanım (venv kurulduktan SONRA, bir kez):
    .tc/venv/bin/python blender/patch_gltf_ctypes.py <site-packages/yolu>
Varsayılan hedef: .tc/venv içindeki io_scene_gltf2 kökü otomatik bulunur.
İdempotent: yamalanmış dosyaları atlar.
"""

import os
import sys

ANCHORS = [
    # (göreli yol, eski metin, yeni metin)
    ("blender/imp/draco_compression_extension.py",
     "from ctypes import *",
     "try:\n    from ctypes import *\n"
     "except ImportError:\n    pass  # headless: _ctypes yok — draco okuma yolu kullanılmıyor"),
    ("io/exp/ktx.py",
     "import ctypes",
     "try:\n    import ctypes\n"
     "except ImportError:\n    ctypes = None  # headless: _ctypes yok — ktx sıkıştırma kullanılmıyor"),
    ("io/exp/meshopt.py",
     "import ctypes",
     "try:\n    import ctypes\n"
     "except ImportError:\n    ctypes = None  # headless: _ctypes yok — meshopt sıkıştırma kullanılmıyor"),
    ("io/exp/draco.py",
     "from ctypes import *",
     "try:\n    from ctypes import *  # noqa\n"
     "except ImportError:\n    pass  # headless: _ctypes yok — draco sıkıştırma kullanılmıyor"),
    ("io/imp/gltf2_io_binary_meshopt.py",
     "import ctypes",
     "try:\n    import ctypes\n"
     "except ImportError:\n    ctypes = None  # headless: _ctypes yok — meshopt okuma kullanılmıyor"),
    ("io/imp/gltf2_io_ktx.py",
     "import ctypes",
     "try:\n    import ctypes\n"
     "except ImportError:\n    ctypes = None  # headless: _ctypes yok — ktx okuma kullanılmıyor"),
]


def find_gltf_root():
    hits = []
    for base, dirs, _files in os.walk(os.path.join(os.path.dirname(__file__), "..", ".tc")):
        if os.path.basename(base) == "io_scene_gltf2":
            hits.append(base)
            dirs[:] = []
    return hits[0] if hits else None


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else find_gltf_root()
    if not root or not os.path.isdir(root):
        print("io_scene_gltf2 kökü bulunamadı — yol ver: patch_gltf_ctypes.py <kök>")
        return 1
    patched = skipped = 0
    for rel, old, new in ANCHORS:
        path = os.path.join(root, rel)
        if not os.path.isfile(path):
            print(f"  YOK  {rel}")
            continue
        with open(path) as fh:
            src = fh.read()
        if "_ctypes yok" in src:
            skipped += 1
            continue
        if old not in src:
            print(f"  ?    {rel}: '{old[:30]}…' eşleşmedi")
            continue
        with open(path, "w") as fh:
            fh.write(src.replace(old, new, 1))
        patched += 1
        print(f"  YAMANDI {rel}")
    print(f"sonuç: {patched} yamalandı, {skipped} zaten yamalı")
    return 0


if __name__ == "__main__":
    sys.exit(main())
