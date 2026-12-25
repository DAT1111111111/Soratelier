"""Stage the three interfaces and their test projects in out/."""

from pathlib import Path
import shutil
import subprocess
import sys

from build import build

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'out'


def copy(source, target):
    if not target.resolve().is_relative_to(OUT.resolve()) or target.is_symlink():
        raise ValueError(f'Unsafe output {target}')
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, target)


def stage(src, dest, *patterns, exclude=()):
    for pattern in patterns:
        for file in sorted((ROOT / src).glob(pattern)):
            if file.is_file() and not file.is_symlink() and file.name not in exclude:
                copy(file, OUT / dest / file.relative_to(ROOT / src))


def main():
    if OUT.is_symlink():
        raise ValueError('Use a local out directory')
    OUT.mkdir(exist_ok=True)
    build(OUT / 'Soratelier.html')

    # Keep native build scripts and test output out of the editable source tree.
    stage('windows', 'windows', '*.cjs', '*.js', 'package*.json', '*.nsi',
          'app/*.cjs', 'share/*.cs', 'build/*.png', 'build/*.ico', 'build/*.svg', 'build/*.bmp')
    copy(OUT / 'Soratelier.html', OUT / 'windows/Soratelier.html')
    subprocess.run(['node', OUT / 'windows/build-app.cjs'], cwd=OUT, check=True)

    stage('android', 'android', '*.py', '*.ps1', '*.xml', 'java/*.java', 'res/*/*.xml')
    formats = ('*.js', '*.css', '*.py', '*.webp', 'index.html')
    stage('studio', 'studio', *formats)
    # The Android shell replaces only the modules that differ on touch devices.
    overrides = {p.name for p in (ROOT / 'android/studio').iterdir() if p.is_file()}
    stage('studio', 'android/studio', *formats, exclude=overrides | {'desk.js', 'desktop25.css'})
    stage('android/studio', 'android/studio', *formats)
    subprocess.run([sys.executable, OUT / 'android/build.py', '--html'], cwd=OUT, check=True)

    stage('tests/web', 'tests', '*.cjs', 'fixtures/*.psd')
    stage('tests/android', 'android/qa', '*.cjs', '*.py')
    stage('tests/windows', 'win-qa', '*.cjs')
    (OUT / 'test-output').mkdir(exist_ok=True)
    print('Built web, Windows and Android in out/')


if __name__ == '__main__':
    main()
