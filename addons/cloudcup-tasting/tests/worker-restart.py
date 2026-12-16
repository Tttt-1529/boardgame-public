"""Ephemeral D1 candidate only. Never run against deployed rooms."""
import json,os,signal,socket,subprocess,sys,tempfile,time,urllib.request
from pathlib import Path
root=Path(sys.argv[1]).resolve()
env={**os.environ,'WRANGLER_SEND_METRICS':'false','CLOUDFLARE_CF_FETCH_ENABLED':'false','CI':'true'}
with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
base=f'http://127.0.0.1:{port}'
prefix=['node',os.environ['WRANGLER_BIN']]
with tempfile.TemporaryDirectory(prefix='cloudcup-tasting-worker-reboot-') as d:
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
    r=urllib.request.urlopen(base+'/cloudcup-tasting/index.html',timeout=1)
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
  api='/api/cloudcup-tasting/rooms'
  a=do(api,{'name':'双席重启甲'});code=api+'/'+a['code'];b=do(code+'/join',{'name':'双席重启乙'})
  start=do(code+'/ready',{'rev':b['rev'],'match':0,'ready':True},b['token'])
  s=do(code+'/start',{'rev':start['rev'],'match':0},a['token'])
  pick={'kind':'choose','stage':s['game']['stage'],'id':s['game']['players'][0]['hand'][0],'warm':True}
  do(code+'/act',{'rev':s['rev'],'match':1,'action':pick},a['token'])
  before=[do(code,token=x['token']) for x in [a,b]]
  assert before[0]['game']['ownPending']['id']==pick['id'] and before[1]['game']['ownPending'] is None
  assert before[0]['game']['ready']==before[1]['game']['ready']==[True,False]
  assert pick['id'] not in before[1]['game']['players'][1]['hand'] and before[1]['game']['last'] is None
  stop(p);p=launch()
  after=[do(code,token=x['token']) for x in [a,b]]
  assert after==before and after[0]['rev']==5,(after[0]['rev'],before[0]['rev'])
  print(json.dumps({'workerD1Restart':True,'bothIndividualProjectionsPersisted':True,'pendingRestoredBeforeReveal':True,'otherSeatCannotSeePending':True,'persistedRevision':after[0]['rev']}))
 finally:stop(p)
