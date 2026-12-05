"""bpy headless importu için 7 eksik X/GL kütüphanesini stub olarak üretir (v7).

Algoritma:
  1. bpy/__init__.so + ldd kapanışı + bpy/ altındaki tüm .so'lar taranır (objdump -T).
  2. Tanımlı semboller birleşimi = "sağlananlar".
  3. Tanımsız (UND) − sağlananlar − WEAK − Py*/_Py*/PyInit_ = havuz.
  4. Havuz − xkb_*  → 6 stub'a (versiyonsuz, ortak gövde);
     xkb_*         → libxkbcommon.so.0'a `V_0.5.0 { global: *; };` version script'iyle.

Çıktı: .tc/stubs/*.so  —  kullanım: LD_LIBRARY_PATH=$(pwd)/.tc/stubs ...
"""

import glob
import os
import re
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
STUBS = os.path.join(ROOT, ".tc", "stubs")
BPKG = os.path.join(ROOT, ".tc", "venv", "lib", "python3.13", "site-packages", "bpy")
MAIN = os.path.join(BPKG, "__init__.so")
os.makedirs(STUBS, exist_ok=True)

NAME_RE = re.compile(r"^([A-Za-z_][A-Za-z0-9_]*)(?:@@?([^@ ]+))?$")


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True).stdout


def main():
    # 1) ldd kapanışı
    missing, found = [], []
    for line in run(["ldd", MAIN]).splitlines():
        if "not found" in line:
            missing.append(line.strip().split()[0])
        elif "=>" in line:
            p = line.split("=>")[1].strip().split()[0]
            if p.startswith("/"):
                found.append(p)
    print("eksik kütüphaneler:", missing)

    bpy_sos = glob.glob(os.path.join(BPKG, "**", "*.so"), recursive=True)
    files = list(dict.fromkeys([MAIN] + found + bpy_sos))
    print(f"taranan ELF: {len(files)}")

    # 2) + 3) tanımlılar / tanımsızlar
    defined = set()
    und = []  # (name, bind)
    for f in files:
        if not os.path.isfile(f):
            continue
        for line in run(["objdump", "-T", f]).splitlines():
            if "*UND*" in line:
                parts = line.split()
                i = parts.index("*UND*")
                bind = parts[i - 1] if i >= 1 else ""
                m = NAME_RE.match(parts[-1])
                if m:
                    und.append((m.group(1), bind))
            else:
                parts = line.split()
                if len(parts) < 5 or not re.match(r"^[0-9a-fA-F]+$", parts[0]):
                    continue
                m = NAME_RE.match(parts[-1])
                if m:
                    defined.add(m.group(1))
    print(f"tanımlı: {len(defined)}  und: {len(und)}")

    # elle eklenebilecek eksikler (hata çıktısından)
    EXTRA = set()

    pool = set()
    for name, bind in und:
        if bind == "w":
            continue
        if name in defined or name in EXTRA:
            if name in EXTRA:
                pool.add(name)
            continue
        if name.startswith(("Py", "_Py", "PyInit_")):
            continue
        pool.add(name)
    pool |= EXTRA
    print(f"havuz: {len(pool)}")

    xkb = sorted(n for n in pool if n.startswith("xkb_"))
    rest = sorted(n for n in pool if not n.startswith("xkb_"))
    print(f"xkb_*: {len(xkb)}  diğer: {len(rest)}")
    if not rest and not xkb:
        print("HAVUZ BOŞ — tarama yanlış")
        return 1

    def cbody(names):
        if not names:
            return "int __stub_empty;\n"
        return "\n".join(f"void {n}(void) {{}}" for n in names) + "\n"

    src_rest = os.path.join(STUBS, "rest.c")
    src_xkb = os.path.join(STUBS, "xkb.c")
    xkbmap = os.path.join(STUBS, "xkb.map")
    with open(src_rest, "w") as fh:
        fh.write(cbody(rest))
    with open(src_xkb, "w") as fh:
        fh.write(cbody(xkb))
    with open(xkbmap, "w") as fh:
        fh.write("V_0.5.0 { global: *; };\n")

    def build(lib, src, extra=()):
        out = os.path.join(STUBS, lib)
        cmd = ["gcc", "-shared", "-fPIC", "-O0", "-o", out, src, f"-Wl,-soname,{lib}", *extra]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode == 0:
            print(f"  {lib} OK ({os.path.getsize(out) // 1024} KB)")
        else:
            print(f"  {lib} HATA: {r.stderr[:500]}")
        return r.returncode == 0

    ok = True
    for lib in ["libXrender.so.1", "libXfixes.so.3", "libXi.so.6",
                "libSM.so.6", "libICE.so.6", "libGL.so.1"]:
        ok &= build(lib, src_rest)
    ok &= build("libxkbcommon.so.0", src_xkb, [f"-Wl,--version-script={xkbmap}"])
    print("TÜMÜ OK" if ok else "HATA VAR")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
