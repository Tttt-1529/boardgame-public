"""Build only approved assets from a fixed Git snapshot; never read a running room or copy dependency directories."""
import argparse, hashlib, json, os, re, shutil, subprocess, tempfile, zipfile
from pathlib import Path, PurePosixPath
from urllib.parse import urlparse

def require(ok, reason):
 if not ok: raise RuntimeError(reason)
def digest(data): return hashlib.sha256(data).hexdigest()
def run(args, cwd, **kw): return subprocess.run(args,cwd=cwd,check=True,**kw)
def git(*args): return subprocess.check_output(['git',*args],cwd=repo).strip()
def check_path(item):
 p=PurePosixPath(item)
 require(not p.is_absolute() and '..' not in p.parts and '\\' not in item and not re.search(r'(?:^|/)(?:\.env|\.git|\.ssh|\.npmrc|node_modules|runtime|dist|backups?|storage|saves?|accounts|sessions|logs|state)(?:/|$)|\.(?:pem|p12|key|db|sqlite3?|log|tgz|zip|tar|map|lock|tmp)$',item,re.I),item)

ap=argparse.ArgumentParser()
ap.add_argument('output',type=Path)
ap.add_argument('--ref',default='HEAD')
ap.add_argument('--offline',action='store_true')
ap.add_argument('--tests',action='store_true')
args=ap.parse_args()
repo=Path(__file__).resolve().parents[2]
tree=git('rev-parse','--verify','--end-of-options',args.ref+'^{tree}').decode()
require(re.fullmatch('[0-9a-f]{40}',tree),'expected Git tree SHA')
out=args.output.resolve();require(not out.exists(),'refusing to overwrite output')
out.mkdir(parents=True)
with tempfile.TemporaryDirectory(prefix='board-local-build-') as temp:
 src=Path(temp)/'source';src.mkdir()
 # Extract only normal files, never a link or a nested working copy.
 wanted=[]
 for line in git('ls-tree','-r','-z',tree).split(b'\x00'):
  if not line: continue
  meta,name=line.split(b'\t',1);item=name.decode();p=PurePosixPath(item)
  if p.parts[0] not in ['app','artwork','components','docs','engine','hooks','lib','private-client','public','qa','scripts','server','shared','social','tests','vendor','package.json','tsconfig.json','index.html','private-server','next-env.d.ts']: continue
  mode,kind,oid=meta.decode().split();require(kind=='blob' and mode in ('100644','100755'),item)
  check_path(item)
  dest=src/p;dest.parent.mkdir(parents=True,exist_ok=True)
  # git cat-file must preserve trailing newlines; avoid one process per file below.
  wanted.append((item,oid,dest))
 with subprocess.Popen(['git','cat-file','--batch'],cwd=repo,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as cat:
  for item,oid,dest in wanted:
   cat.stdin.write((oid+'\n').encode());cat.stdin.flush()
   actual,kind,size=cat.stdout.readline().decode().split()
   require(actual==oid and kind=='blob',item)
   data=cat.stdout.read(int(size));require(len(data)==int(size) and cat.stdout.read(1)==b'\n',item)
   dest.write_bytes(data)
  cat.stdin.close();require(cat.wait()==0,'git read')
 q=src/'qa'/'preview';tools=q/'toolchain';deps=tools/'node_modules'
 lock=json.loads((tools/'package-lock.json').read_text())['packages']
 for path,info in lock.items():
  if path:
   u=urlparse(info['resolved'])
   require(u.scheme=='https' and u.netloc=='registry.npmjs.org' and info.get('integrity','').startswith('sha512-'),path)
 run(['npm.cmd' if os.name=='nt' else 'npm','ci','--ignore-scripts','--no-audit','--no-fund']+(['--offline'] if args.offline else []),tools)
 output=out/'local';output.mkdir()
 for item in (q/'runtime-files.txt').read_text().splitlines():
  check_path(item);require((src/item).is_file(),item)
  target=output/item;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src/item,target)
 for cmd in ['start-windows.cmd','start-windows-blind-watch.cmd']:
  (output/cmd).write_bytes((q/cmd).read_text().replace('\n','\r\n').encode('ascii'))
 shutil.copyfile(q/'start.mjs',output/'start.mjs')
 shutil.copyfile(q/'使用说明.md',output/'开始试玩.md')
 (output/'package.json').write_text('{"private":true,"type":"module","engines":{"node":">=22.13.0"},"scripts":{"start":"node start.mjs","test":"node --test --test-concurrency=2 tests/*.test.mjs"}}\n')
 run(['node','scripts/build-social-preview.mjs',output/'social-preview',deps],src)
 for target,game in [('food','food-chain'),('grid','power-grid'),('island','island-trade'),('euro','guild-workshop'),('euro','valley-rail'),('mahjong','sichuan-mahjong'),('holdem','holdem')]:
  run(['node','scripts/build-food-chain-preview.mjs',output/(target+'-preview'),deps,game],src)
  body=(output/(target+'-preview')/(game+'.js')).read_bytes()
  require(b'readyForMatch' in body,game+' missing ready guard')
  require(b'.lobby-room-recovery' in (output/(target+'-preview')/(game+'.css')).read_bytes(),game+' missing lobby recovery')
 require(b'readyForMatch' in (output/'social-preview/social.js').read_bytes(),'social missing ready guard')
 require(len(list(output.glob('*-preview/*')))==16,'expected all eight JS + CSS pairs')
 notices=[]
 for k,v in sorted(lock.items()):
  if not k or k.startswith('node_modules/@esbuild/') or not (tools/k).is_dir():continue
  for f in sorted((tools/k).iterdir()):
   if f.is_file() and f.name.lower().startswith(('license','licence','notice')):
    notices.append(k[13:]+' '+v['version']+'\n'+f.read_text(errors='replace').replace('\r\n','\n').strip())
 (output/'THIRD-PARTY-NOTICES.txt').write_text('\n\n'.join(notices)+'\n')
 if args.tests:
  # Node ESM locates esbuild in the clean test tree, without root-level install.
  shutil.copytree(deps,src/'node_modules')
  for name,folder in [('source',src),('package',output)]:
   files=sorted(str(p.relative_to(folder)) for p in (folder/'tests').glob('*.test.mjs'))
   with (out/(name+'-tests.log')).open('wb') as log:
    run(['node','--test','--test-concurrency=2',*files],folder,stdout=log,stderr=subprocess.STDOUT)
 files=sorted(p.relative_to(output).as_posix() for p in output.rglob('*') if p.is_file())
 sums=''.join(digest((output/f).read_bytes())+'  '+f+'\n' for f in files)
 (output/'SHA256SUMS.txt').write_bytes(sums.encode())
 archive=out/'board-local.zip'
 with zipfile.ZipFile(archive,'x',compression=zipfile.ZIP_DEFLATED) as z:
  for f in sorted(files+['SHA256SUMS.txt']):
   zi=zipfile.ZipInfo(f,date_time=(2026,1,1,0,0,0));zi.external_attr=0o100644<<16
   z.writestr(zi,(output/f).read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
 manifest={'source_tree':tree,'lock_sha256':digest((tools/'package-lock.json').read_bytes()),'files_excluding_sums':len(files),'sums_sha256':digest(sums.encode()),'archive_sha256':digest(archive.read_bytes()),'node':subprocess.check_output(['node','-v']).decode().strip()}
 (out/'build.json').write_text(json.dumps(manifest,indent=2)+'\n')
 print(json.dumps(manifest))
