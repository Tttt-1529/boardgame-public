"""Ephemeral D1 candidate only. Never run against deployed rooms."""
import json,os,signal,socket,subprocess,sys,tempfile,time,urllib.request
from pathlib import Path
root=Path(sys.argv[1]).resolve()
env={**os.environ,'WRANGLER_SEND_METRICS':'false','CLOUDFLARE_CF_FETCH_ENABLED':'false','CI':'true'}
with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
base=f'http://127.0.0.1:{port}'
prefix=['node',os.environ['WRANGLER_BIN']]
with tempfile.TemporaryDirectory(prefix='amber-caravan-auction-worker-reboot-') as d:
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
    r=urllib.request.urlopen(base+'/amber-caravan-auction/index.html',timeout=1)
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
   with urllib.request.urlopen(base+'/amber-caravan-auction/'+asset,timeout=10) as r:
    assert r.read()==(root/'public'/'amber-caravan-auction'/asset).read_bytes()
  api='/api/amber-caravan-auction/rooms'
  a=do(api,{'name':'漆木商队'}); code=api+'/'+a['code']; b=do(code+'/join',{'name':'亮帆商队'});tokens=[a['token'],b['token']]
  ready=do(code+'/ready',{'rev':b['rev'],'match':0,'ready':True},tokens[1])
  s=do(code+'/start',{'rev':ready['rev'],'match':0},tokens[0])
  def send(s,seat,action):return do(code+'/act',{'rev':s['rev'],'match':s['match'],'action':action},tokens[seat])
  for i in range(4):
   actor=s['game']['active'];v=do(code,token=tokens[actor])
   # Local documented game operations only: bid, response, explicit drop.
   a1=next(a for a in v['game']['legal'] if a['kind']=='bid')
   s=send(v,actor,a1)
   v=do(code,token=tokens[1-actor])
   a2=next(a for a in v['game']['legal'] if a['kind']=='bid')
   s=send(v,1-actor,a2)
   v=do(code,token=tokens[actor]);s=send(v,actor,next(a for a in v['game']['legal'] if a['kind']=='drop'))
  assert s['game']['phase']=='dispatch'
  sa=[do(code,token=t) for t in tokens]
  choice=sa[0]['game']['legal'][0]
  send(sa[0],0,choice)
  before=[do(code,token=q) for q in tokens]
  assert before[0]['game']['ownPending']==choice['id'] and before[1]['game']['ready']==[True,False]
  assert before[1]['game']['ownPending'] is None and before[1]['game']['deliveries']==[]
  stop(p);p=launch()
  after=[do(code,token=q) for q in tokens]
  assert after==before
  s=send(sa[1],1,sa[1]['game']['legal'][-1])
  assert s['game']['deliveries'][0]['ids']==[choice['id'],sa[1]['game']['legal'][-1]['id']]
  for k in range(1,4):
   x=[do(code,token=q) for q in tokens];assert x[0]['rev']==x[1]['rev']
   from concurrent.futures import ThreadPoolExecutor
   with ThreadPoolExecutor(2) as pool:
    futures=[pool.submit(send,x[n],n,x[n]['game']['legal'][0]) for n in (0,1)]
    for f in futures:f.result()
  s=do(code,token=tokens[0]);g=s['game'];assert g['phase']=='finished'
  d={'rev':s['rev'],'match':1,'ready':True}
  do(code+'/again',d,tokens[0]);z=do(code+'/again',d,tokens[1])
  assert z['match']==2 and z['game']['first']==1
  print(json.dumps({'workerD1Restart':True,'partialSealPersistedPrivately':True,'normalPhaseBidsAndDeliveries':True,
       'servedThreeThemesAndJSMatched':True,'actions':g['seq'],'sales':len(g['sales']),'dispatches':len(g['deliveries']),
       'coldRebootRevision':before[0]['rev'],'result':g['finish'],'repeatMatch':z['match']}))
 finally:stop(p)
