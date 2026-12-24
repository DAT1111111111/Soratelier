"""Standalone Android build. Python >=3.10, JDK 17+, SDK 36. No Gradle download."""
from pathlib import Path
import os, sys, zipfile, subprocess, tempfile, hashlib, re, argparse, shutil

root=Path(__file__).resolve().parent
def run(*args, cwd=None):
    subprocess.run([str(v) for v in args],check=True,cwd=cwd or root)

def config(var,default):
    p=Path(os.environ.get(var,default)).resolve()
    if not p.exists():raise SystemExit('Set '+var+' to a valid path')
    return p
parser=argparse.ArgumentParser()
parser.add_argument('--html',action='store_true',help='Only build the embedded page')
parser.add_argument('--qa',action='store_true',help='Enable WebView inspection for isolated testing')
parser.add_argument('--output',type=Path,default=root/'build')
options=parser.parse_args()
out=options.output.resolve()
out.mkdir(exist_ok=True,parents=True)
page=out/'index.html'
run(sys.executable,root/'studio'/'build.py',page)
if options.html:sys.exit(0)

sdk=Path(os.environ.get('ANDROID_HOME',os.environ.get('ANDROID_SDK_ROOT','/missing')))
jar=config('ANDROID_JAR',sdk/'platforms/android-36/android.jar')
bt=config('ANDROID_BUILD_TOOLS',sdk/'build-tools/36.0.0')
java=config('JAVA_HOME','/missing')/'bin'
keystore=config('SORA_KEYSTORE','/missing')
alias=os.environ.get('SORA_ALIAS','soratelier')
if not os.environ.get('SORA_STORE_PASSWORD'):raise SystemExit('Set SORA_STORE_PASSWORD for signing.')
exe='.exe' if os.name=='nt' else ''
name='Soratelier-test.apk' if options.qa else 'Soratelier.apk'
with tempfile.TemporaryDirectory(prefix='package-',dir=out) as t:
    folder=Path(t);assets=folder/'assets';assets.mkdir()
    shutil.copyfile(page,assets/'index.html')
    manifest=(root/'AndroidManifest.xml').read_text(encoding='utf-8')
    if options.qa:
        manifest=manifest.replace('<application ','<application android:debuggable="true" ')
    xml=folder/'AndroidManifest.xml';xml.write_text(manifest,encoding='utf8')
    flat=folder/'res.zip';apk=folder/'base.apk';classes=folder/'classes';classes.mkdir()
    aapt=bt/('aapt2'+exe)
    run(aapt,'compile','--dir',root/'res','-o',flat)
    run(aapt,'link','-I',jar,'--manifest',xml,'--min-sdk-version','28','--target-sdk-version','36',
        '--auto-add-overlay','-A',assets,'-o',apk,flat)
    sources=sorted((root/'java').glob('*.java'))
    run(java/('javac'+exe),'-J-Xmx320m','-encoding','UTF-8','--release','8','-classpath',jar,
        '-d',classes,*sources)
    cls=sorted(classes.rglob('*.class'))
    with zipfile.ZipFile(folder/'classes.jar','w') as j:
        for path in cls:j.write(path,path.relative_to(classes).as_posix())
    run(java/('java'+exe),'-Xmx384m','-cp',bt/'lib/d8.jar','com.android.tools.r8.D8',
        '--release','--min-api','28','--lib',jar,'--output',folder,folder/'classes.jar')
    # Keep local build times out of the APK and signature metadata.
    with zipfile.ZipFile(apk,'a') as a:
        a.writestr(zipfile.ZipInfo('classes.dex'),(folder/'classes.dex').read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    aligned=folder/'aligned.apk';signed=folder/name
    run(bt/('zipalign'+exe),'-f','-P','16','4',apk,aligned)
    signer=[java/('java'+exe),'-Xmx256m','-jar',bt/'lib/apksigner.jar']
    run(*signer,'sign','--ks',keystore,'--ks-key-alias',alias,'--ks-pass','env:SORA_STORE_PASSWORD',
        '--key-pass','env:'+('SORA_KEY_PASSWORD' if os.environ.get('SORA_KEY_PASSWORD') else 'SORA_STORE_PASSWORD'),
        '--v2-signing-enabled','true','--v3-signing-enabled','true','--v4-signing-enabled','false',
        '--out',signed,aligned)
    run(*signer,'verify','--verbose','--print-certs',signed)
    run(bt/('zipalign'+exe),'-c','-P','16','4',signed)
    with zipfile.ZipFile(signed) as z:
        assert z.testzip()==None and z.read('assets/index.html')==page.read_bytes()
        assert 'classes.dex' in z.namelist() and 'resources.arsc' in z.namelist()
    details=subprocess.check_output([str(aapt),'dump','badging',str(signed)],text=True,encoding='utf8')
    for line in details.splitlines():
        if line.startswith(('package:', 'sdkVersion:', 'targetSdkVersion:', 'launchable-activity:', 'application-label:', 'uses-permission')): print(line[:160])
    assert ('application-debuggable' in details)==options.qa
    assert 'uses-permission:' not in details and 'com.soratelier.mobile.StudioActivity' in details
    checksum=hashlib.sha256(signed.read_bytes()).hexdigest()
    signed.replace(out/name)
    print(name,(out/name).stat().st_size,'bytes, SHA-256',checksum,flush=True)
