"""Build one offline HTML file, keeping the original command-line interface."""

from pathlib import Path
import subprocess
import sys


def build(target):
    root = Path(__file__).resolve().parent
    target = Path(target).resolve()
    target.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([sys.executable, root / 'studio' / 'build.py', target], check=True)


if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).with_name('Soratelier.html'))
