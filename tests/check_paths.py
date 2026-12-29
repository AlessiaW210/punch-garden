"""Validate module paths and model data without third-party dependencies."""
import base64
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
errors = []
checks = 0


def verify(path, context):
    global checks
    checks += 1
    if not path.is_file():
        errors.append(f"{context}: missing {path.relative_to(ROOT)}")


def resolve(specifier, importer):
    if specifier.startswith("."):
        return (importer.parent / urlsplit(specifier).path).resolve()
    if specifier.startswith("/"):
        return ROOT / urlsplit(specifier).path.lstrip("/")
    if specifier == "three":
        return ROOT / "vendor/three/build/three.module.js"
    if specifier.startswith("three/addons/"):
        return ROOT / "vendor/three/examples/jsm" / specifier[len("three/addons/"):]
    return None


static = re.compile(r"\bfrom\s*['\"]([^'\"\n]+)['\"]|^[ \t]*import\s*['\"]([^'\"\n]+)['\"]", re.MULTILINE)
dynamic = re.compile(r"\bimport\(\s*['\"]([^'\"\n]+)['\"]")
for js in sorted((ROOT / "src").rglob("*.js")) + sorted((ROOT / "tools/dev").rglob("*.js")) + sorted((ROOT / "vendor/three").rglob("*.js")):
    source = js.read_text(encoding="utf-8")
    for specifier in [a or b for a, b in static.findall(source)] + dynamic.findall(source):
        dest = resolve(specifier, js)
        if dest is not None:
            verify(dest, str(js.relative_to(ROOT)))


html = (ROOT / "index.html").read_text(encoding="utf-8")
for path in re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', html):
    verify((ROOT / path).resolve(), "index.html")
map_match = re.search(r'<script[^>]+type=["\']importmap["\'][^>]*>(.*?)</script>', html, re.DOTALL)
if not map_match:
    errors.append("index.html: missing import map")
else:
    imports = json.loads(map_match.group(1))["imports"]
    for target in imports.values():
        dest = (ROOT / target).resolve()
        if target.endswith("/"):
            checks += 1
            if not dest.is_dir():
                errors.append(f"index.html: missing import-map directory {target}")
        else:
            verify(dest, "index.html import map")


glb = ROOT / "assets/models/glb"
embedded = ROOT / "assets/models/embedded"
glb_names = {p.stem for p in glb.glob("*.glb")}
embedded_names = {p.stem for p in embedded.glob("*.js")}
if not glb_names or glb_names != embedded_names:
    errors.append("GLB and embedded model names differ")
for name in sorted(glb_names & embedded_names):
    checks += 1
    source = (embedded / f"{name}.js").read_text(encoding="utf-8")
    match = re.search(r'export default "([A-Za-z0-9+/=]+)"', source)
    try:
        if not match or base64.b64decode(match.group(1), validate=True) != (glb / f"{name}.glb").read_bytes():
            errors.append(f"{name}: embedded model is out of date; run tools/pack_models.py")
    except ValueError:
        errors.append(f"{name}: invalid embedded model")
loader = ROOT / "src/core/models.js"
if "${name}.js" not in loader.read_text(encoding="utf-8") or "../../assets/models/embedded/" not in loader.read_text(encoding="utf-8"):
    errors.append("Model loader does not point to assets/models/embedded/")
for script in ("friends.py", "lounger.py"):
    if "os.path.join(ROOT, 'assets', 'models', 'glb')" not in (ROOT / "blender" / script).read_text(encoding="utf-8"):
        errors.append(f"blender/{script}: wrong GLB export directory")


if errors:
    print("\n".join(errors))
    raise SystemExit(1)
print(f"OK: {checks} path and asset checks passed.")
