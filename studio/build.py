"""Build Soratelier. Python 3.9+, no external dependencies."""
from pathlib import Path
import sys,base64
root=Path(__file__).resolve().parent
def read(name): return (root/name).read_text(encoding="utf-8")
parts=['psd-codec.js','ipv.js','archive.js','symmetry.js','tips.js','engine.js','mix.js','paintops.js','reel.js','webm.js','files.js','demo.js','study.js','icons.js','core.js','stack.js','brush-lab.js','photoshop.js','panels.js','ruler-ui.js','replay-ui.js','layers.js','selection.js','warp.js','transform.js','filters.js','workshop.js','geometry.js','lettering.js','comics.js','art-data.js','perspective.js','art-tools.js','art-ui.js','art-svg.js','air-mail.js','commands.js','desk.js','gallery.js','touch.js','motion-gif.js','gif-reader.js','motion.js','reference.js','color-library.js','pond.js','spectrum.js','layer-fx.js','color-studio.js','smart-fill.js','reframe.js','studio-kit.js','lantern.js','input.js']
js='\n;\n'.join(read(x) for x in parts)
assert "</script" not in js.lower()
html=read('index.html').replace('/* STYLE */',read('style.css')+'\n'+read('upgrade.css')+'\n'+read('tools.css')+'\n'+read('studio23.css')+'\n'+read('studio24.css')+'\n'+read('edition25.css')+'\n'+read('desktop25.css')+ '\n'+read('studio26.css')+'\n'+read('appearance.css')).replace('/* APPEARANCE */',read('appearance.js')).replace('/* CODE */',js)
for name in ('plane','harbour','bloom','pond','lantern'):
 uri="data:image/webp;base64,"+base64.b64encode((root/(name+'.webp')).read_bytes()).decode('ascii')
 html=html.replace('@'+name+'@',uri)
out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'Soratelier.html'
out.write_bytes(html.replace('\n','\r\n').encode('utf-8'))
print(out.name,out.stat().st_size)
