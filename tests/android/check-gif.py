"""Run from the archive root after codec.cjs, pond.cjs and gif.cjs."""
from pathlib import Path
import json
from PIL import Image,ImageSequence
import zlib
for s in ['interlaced','opaque','palette-check','lily-pond']:
 f=Path('test-output/'+s+'.gif')
 gif=Image.open(f)
 expected=[]
 for frame in ImageSequence.Iterator(gif):
  b=bytearray(frame.convert('RGBA').tobytes())
  if s not in ('opaque','lily-pond'):
   for i in range(3,len(b),4):
    if b[i]==0:b[i-3:i]=bytes(3)
  expected.append(zlib.crc32(b))
 actual=json.loads(Path(str(f)+'.json').read_text())['hashes']
 print(s,len(expected),'exact frames',sum(i==j for i,j in zip(actual,expected)))
 assert expected==actual,(actual[:3],expected[:3])
 delays=[f.info['duration'] for f in ImageSequence.Iterator(gif)]
 times=json.loads(Path(str(f)+'.json').read_text())['times']
 assert delays == [b-a for a,b in zip(times,times[1:])]
from PIL import Image
im=Image.open("test-output/palette-check.gif")
assert im.n_frames==5 and im.info['loop']==0
for i in range(5):
 im.seek(i)
 a=im.convert('RGBA').tobytes()
 b=Path(f"test-output/pal{i}.rgba").read_bytes()
 neq=sum((a[k+3]!=b[k+3]) or (bool(b[k+3]) and a[k:k+3]!=b[k:k+3]) for k in range(0,len(a),4))
 print(i,'differences',neq,im.info.get('duration'))
 assert neq==0
im=Image.open('test-output/opaque.gif')
assert im.n_frames==5 and 'loop' not in im.info
for i,ms in enumerate([150,170,240,150,320]):
 im.seek(i)
 assert im.info['duration']==ms
 assert im.convert('RGBA').tobytes()==Path(f'test-output/opaque{i}.rgba').read_bytes(), i
print('opaque frames, edges, repeated frames and timing match')
from PIL import Image,ImageSequence
import zlib
def inspect(file):
 p=Path('test-output',file)
 im=Image.open(p)
 z=[];areas=set();t=0
 for f in ImageSequence.Iterator(im):
  t+=f.info['duration']; r=f.convert('RGBA')
  z.append(zlib.crc32(r.tobytes()))
  areas.add(zlib.crc32(r.crop((80,58,145,110)).tobytes()))
 print(file,im.size,p.stat().st_size,len(set(z)),t,'fixed zone variants',len(areas))
 assert len(set(z))==30 and t==2500
 return len(areas),p.stat().st_size

check=inspect('lily-pond.gif')
assert check[0]==1
print('PASS independent GIF checks')
