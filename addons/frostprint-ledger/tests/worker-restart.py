"""Ephemeral D1 candidate only. Never run against deployed rooms."""
import json,os,signal,socket,subprocess,sys,tempfile,time,urllib.request
from pathlib import Path
root=Path(sys.argv[1]).resolve()
env={**os.environ,'WRANGLER_SEND_METRICS':'false','CLOUDFLARE_CF_FETCH_ENABLED':'false','CI':'true'}
with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
base=f'http://127.0.0.1:{port}'
prefix=['node',os.environ['WRANGLER_BIN']]
with tempfile.TemporaryDirectory(prefix='frostprint-ledger-worker-reboot-') as d:
 args=['--local','--config','wrangler.toml','--persist-to',d]
 setup=subprocess.run(prefix+['d1','execute','DB',*args,'--file','qa-local.sql'],cwd=root,env=env,capture_output=True,text=True)
 assert setup.returncode==0,setup.stderr
 def launch():
  out=open(Path(d)/'worker.log','wb')
  p=subprocess.Popen(prefix+['dev',*args,'--ip','127.0.0.1','--port',str(port),'--inspector-port','0'],cwd=root,env=env,stdout=out,stderr=subprocess.STDOUT,start_new_session=True)
  out.close()
  for _ in range(120):
   if p.poll() is not None:break
   try:
    r=urllib.request.urlopen(base+'/frostprint-ledger/index.html',timeout=1)
    if r.status==200:return p
   except OSError:time.sleep(.5)
  raise AssertionError('Worker could not start: '+(Path(d)/'worker.log').read_text()[-1400:])
 def stop(p):
  if p and p.poll() is None:os.killpg(p.pid,signal.SIGTERM);p.wait(timeout=8)
 def do(path,body=None,token=None):
  req=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers={
      **({'Content-Type':'application/json','Origin':base} if body is not None else {}),**({'Authorization':'Bearer '+token} if token else {})})
  with urllib.request.urlopen(req,timeout=10) as result:return json.load(result)
 p=launch()
 try:
  for asset in ('app.mjs','cover.svg','emblem.svg','felt.svg'):
   with urllib.request.urlopen(base+'/frostprint-ledger/'+asset,timeout=10) as r:
    assert r.read()==(root/'public'/'frostprint-ledger'/asset).read_bytes()
  api='/api/frostprint-ledger/rooms'
  a=do(api,{'name':'寒窗拓师'}); code=api+'/'+a['code']; b=do(code+'/join',{'name':'蓝烛拓师'});tokens=[a['token'],b['token']]
  ready=do(code+'/ready',{'rev':b['rev'],'match':0,'ready':True},tokens[1])
  s=do(code+'/start',{'rev':ready['rev'],'match':0},tokens[0])
  reboot=False;saved_rev=None;mem={};swapped=False;actions=0
  while s['game']['phase']=='playing':
   assert actions<180
   i=s['game']['active'];v=do(code,token=tokens[i]);g=v['game']
   assert all(x['mode']!='down' or 'stamp' not in x for x in g['cells'])
   for j in g['open']:mem[j]=g['cells'][j]['stamp']
   if g['step']=='study':
    if not reboot:
     before=[do(code,token=t) for t in tokens]
     assert len(before[0]['game']['open'])==2 and all(len([o for o in x['game']['cells'] if o['mode']=='up'])==2 for x in before)
     stop(p);p=launch()
     assert [do(code,token=t) for t in tokens]==before
     saved_rev=before[0]['rev'];reboot=True
    choice={'kind':'fold'}
   elif not swapped:
    choice=next(x for x in g['legal'] if x['kind']=='shift');swapped=True
   else:
    js=[x['at'] for x in g['legal'] if x['kind']=='lift']
    chosen=None
    if g['open']:
     chosen=next((n for n in js if n in mem and mem[n]==mem[g['open'][0]]),None)
    else:
     chosen=next((n for n in js if n in mem and any(m!=n and mem.get(m)==mem[n] for m in js)),None)
    if chosen is None:chosen=next((n for n in js if n not in mem),js[0])
    choice={'kind':'lift','at':chosen}
   s=do(code+'/act',{'rev':v['rev'],'match':v['match'],'action':choice},tokens[i]);actions+=1
  g=s['game'];assert s['game']['phase']=='finished' and sum(g['finish']['counts'])==10 and reboot
  d={'rev':s['rev'],'match':1,'ready':True}
  do(code+'/again',d,tokens[0]);z=do(code+'/again',d,tokens[1]);assert z['match']==2 and z['game']['cells'].count({'mode':'down'})==20
  print(json.dumps({'workerD1Restart':True,'twoOpenMismatchedFacesAcrossRestart':True,'concealedOtherFacesNotProjected':True,
     'servedThreeThemesAndJSMatched':True,'confirmedActions':actions,'coldRebootRevision':saved_rev,'result':g['finish'],'repeatMatch':z['match']}))
 finally:stop(p)
