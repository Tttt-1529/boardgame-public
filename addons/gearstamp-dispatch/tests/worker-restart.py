"""Ephemeral D1 candidate only. Never run against deployed rooms."""
import json,os,signal,socket,subprocess,sys,tempfile,time,urllib.request
from pathlib import Path
root=Path(sys.argv[1]).resolve()
env={**os.environ,'WRANGLER_SEND_METRICS':'false','CLOUDFLARE_CF_FETCH_ENABLED':'false','CI':'true'}
with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
base=f'http://127.0.0.1:{port}'
prefix=['node',os.environ['WRANGLER_BIN']]
with tempfile.TemporaryDirectory(prefix='gearstamp-dispatch-worker-reboot-') as d:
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
    r=urllib.request.urlopen(base+'/gearstamp-dispatch/index.html',timeout=1)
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
   with urllib.request.urlopen(base+'/gearstamp-dispatch/'+asset,timeout=10) as r:
    assert r.read()==(root/'public'/'gearstamp-dispatch'/asset).read_bytes()
  api='/api/gearstamp-dispatch/rooms'
  a=do(api,{'name':'青轴机匠'}); code=api+'/'+a['code']; b=do(code+'/join',{'name':'砂橙机匠'});tokens=[a['token'],b['token']]
  ready=do(code+'/ready',{'rev':b['rev'],'match':0,'ready':True},tokens[1])
  s=do(code+'/start',{'rev':ready['rev'],'match':0},tokens[0])
  plan=[[['N','E','S'],['S','W','N']],[['S','E','N'],['N','W','S']],[['N','H','H'],['S','H','H']],[['W','S','H'],['E','N','H']]]
  def program(v,seat,k):
   flip={'E':'W','W':'E'} if v['game']['layout']==1 else {}
   return {'kind':'program','stage':v['game']['stage'],'cmds':[flip.get(x,x) for x in plan[k][seat]]}
  def send(v,seat,action):return do(code+'/act',{'rev':v['rev'],'match':v['match'],'action':action},tokens[seat])
  sa=[do(code,token=t) for t in tokens]
  choice=program(sa[0],0,0)
  send(sa[0],0,choice)
  before=[do(code,token=q) for q in tokens]
  assert before[0]['game']['ownPending']==choice['cmds'] and before[1]['game']['ready']==[True,False]
  assert before[1]['game']['ownPending'] is None and before[1]['game']['last'] is None
  stop(p);p=launch();after=[do(code,token=q) for q in tokens];assert after==before
  sb=program(sa[1],1,0)
  s=send(sa[1],1,sb);assert s['game']['last']['commands']==[choice['cmds'],sb['cmds']]
  for k in range(1,4):
   x=[do(code,token=q) for q in tokens];assert x[0]['rev']==x[1]['rev']
   from concurrent.futures import ThreadPoolExecutor
   with ThreadPoolExecutor(2) as pool:
    fs=[pool.submit(send,x[n],n,program(x[n],n,k)) for n in (0,1)]
    for f in fs:f.result()
   if k==1:
    g=do(code,token=tokens[0])['game'];assert g['last']['beats'][1]['blocked']==['swap','swap']
  s=do(code,token=tokens[0]);g=s['game'];assert g['phase']=='finished' and g['finish']['winner'] is None and len(g['last']['beats'])==2
  d={'rev':s['rev'],'match':1,'ready':True}
  do(code+'/again',d,tokens[0]);z=do(code+'/again',d,tokens[1]);assert z['match']==2 and z['game']['round']==0
  print(json.dumps({'workerD1Restart':True,'privatePartialProgramPersisted':True,'simultaneousProgramsAndSwapBlock':True,
     'servedThreeThemesAndJSMatched':True,'confirmedPrograms':g['seq'],'sameBeatSuddenTie':True,
     'coldRebootRevision':before[0]['rev'],'result':g['finish'],'repeatMatch':z['match']}))
 finally:stop(p)
