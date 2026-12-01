#!/usr/bin/env python3
"""Builds the whole live preview, ready to publish: the web editor (web/), the App view (appview.html
plus app/, from build_app_view.py) and a small version tag in the top right corner of both pages, so
Max can see which preview he has open (Max, Dec 1).

Usage: build_preview.py <out_dir> <label>      e.g. build_preview.py /tmp/pv v192
The tag reads "<label> · <short commit>". Publish out_dir/index.html as the page and every other file
in out_dir next to it at the same path. The tag exists only in this build: the repo's pages, the
in-app editor and the release bundles never show it.
"""
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
WEB = HERE.parent / "web"
sys.path.insert(0, str(HERE))

if len(sys.argv) != 3:
    sys.exit(__doc__)
out = Path(sys.argv[1]).resolve()
label = sys.argv[2]

# App view first: build_app_view.py starts from an empty (or self-made) folder
subprocess.run([sys.executable, str(HERE / "build_app_view.py"), str(out)], check=True)
for name in ("index.html", "catalogue.json"):
    shutil.copy2(WEB / name, out / name)
for name in ("css", "js"):
    shutil.copytree(WEB / name, out / name, dirs_exist_ok=True)

try:
    sha = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=HERE, capture_output=True,
                         text=True, check=True).stdout.strip()
    dirty = subprocess.run(["git", "status", "--porcelain", "--", str(HERE.parent)], cwd=HERE,
                           capture_output=True, text=True, check=True).stdout.strip()
    if dirty:
        sha += "+"
except (OSError, subprocess.CalledProcessError):
    sha = ""
text = label + (" &middot; " + sha if sha else "")  # (an entity: the page may be read without a charset)
TAG = ('<div id="previewVersion" aria-label="Preview version" style="position:fixed;top:calc(6px + '
       'env(safe-area-inset-top,0px));right:8px;z-index:2147483647;pointer-events:none;padding:2px 8px;'
       'border-radius:999px;background:rgba(40,40,40,.72);color:#e8e8e8;font:500 11px/16px Roboto,'
       'system-ui,sans-serif;letter-spacing:.02em">' + text + '</div>')
for page in ("index.html", "appview.html"):
    p = out / page
    html = p.read_text(encoding="utf-8")
    # the web page has no </body> (the publisher wraps it): the tag then goes at its end
    html = html.replace("</body>", TAG + "\n</body>", 1) if "</body>" in html else html.rstrip() + "\n" + TAG + "\n"
    p.write_text(html, encoding="utf-8")
print("preview", text, "built in", out)
