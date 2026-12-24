from pathlib import Path
import json, shutil, subprocess, sys

root = Path(__file__).resolve().parent
out = root / 'out'
out.mkdir(exist_ok=True)
for src, dest in json.loads((root/'targets.json').read_text()).items():
    target = (out/dest).resolve()
    if not target.is_relative_to(out):
        raise ValueError(dest)
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root/src, target)

studio = out/'android/studio'
studio.mkdir(exist_ok=True)
for path in root.iterdir():
    if path.suffix in ('.js', '.css', '.webp') or path.name == 'index.html':
        if path.name.startswith('mobile-') or path.name in ('track.js','windows.js'):
            continue
        override = root/('mobile-' + path.name)
        shutil.copyfile(override if override.exists() else path, studio/path.name)
shutil.copyfile(root/'mobile.py', studio/'build.py')
subprocess.run([sys.executable, root/'build.py', out/'Soratelier.html'], check=True)
shutil.copyfile(out/'Soratelier.html', out/'windows/Soratelier.html')
subprocess.run([sys.executable, out/'android/build.py', '--html'], check=True)
subprocess.run(['node', out/'windows/build-app.cjs'], check=True)
