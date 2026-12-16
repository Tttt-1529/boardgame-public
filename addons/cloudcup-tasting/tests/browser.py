"""Freeze-proof from the real game card, resources and room UI using two isolated local browser profiles."""
import asyncio,json,os,re,socket,subprocess,tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright,expect
root=Path(__file__).resolve().parent.parent
chromium=os.environ['CHROMIUM_BIN']
target=os.environ.get('CLOUDCUP_TASTING_TEST_BASE')
if target:
 parts=urlsplit(target)
 assert parts.scheme=='http' and parts.hostname in ('127.0.0.1','::1','localhost') and parts.port and not (parts.username or parts.password)
state=tempfile.TemporaryDirectory(prefix='cloudcup-qa-')
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
base=target or f'http://127.0.0.1:{port}'
entry=base+'/cloudcup-tasting/'
proc=None
def launch():
 global proc
 if target:return
 code="""import {createCloudcupTastingServer as make} from './server/cloudcup-tasting-local.mjs';const s=await make({seedValue:()=>19});s.listen(Number(process.argv[1]),'127.0.0.1',()=>console.log('READY'));"""
 proc=subprocess.Popen(['node','--input-type=module','-e',code,str(port)],cwd=root,
   env={**os.environ,'CLOUDCUP_TASTING_STATE_DIR':state.name},stdout=subprocess.PIPE,text=True)
 assert proc.stdout.readline().strip()=='READY'
def stop():
 global proc
 if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=8);proc=None
def pick(g,i,warm=False):
 code="""import {pilot} from './tests/pilot.mjs';import fs from 'node:fs';const x=JSON.parse(fs.readFileSync(0));console.log(JSON.stringify(pilot(...x)));"""
 return json.loads(subprocess.run(['node','--input-type=module','-e',code],cwd=root,input=json.dumps([g,i,warm]),text=True,check=True,capture_output=True).stdout)
async def main():
 launch()
 try:
  async with async_playwright() as p:
   b=await p.chromium.launch(executable_path=chromium,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2'])
   pages=[];ctxs=[];errors=[]
   for i in range(2):
    m=bool(i);c=await b.new_context(viewport={'width':390 if m else 1370,'height':880},is_mobile=m,has_touch=m)
    await c.add_init_script("""globalThis.qaOsc=0;globalThis.qaPaint=0;
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...x){globalThis.qaOsc++;return start.apply(this,x);};
    addEventListener('animationstart',e=>{if(e.animationName==='serveTea')globalThis.qaPaint++;},true);""")
    h=await c.new_page();h.on('pageerror',lambda x:errors.append(str(x)))
    pages.append(h);ctxs.append(c)
   async def press(i,loc):
    await pages[i].bring_to_front()
    if not i:await loc.click();return
    await expect(loc).to_be_visible(timeout=7500)
    await expect(loc).to_be_enabled(timeout=7500)
    await loc.evaluate("(e)=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
    x,y=await loc.evaluate("""e=>{
      const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      if(!e.contains(document.elementFromPoint(x,y)))throw Error('Touch target is not under its center');
      return [x,y];
    }""")
    await pages[i].touchscreen.tap(x,y)
   async def capture(page,label):
    p=os.environ.get('CLOUDCUP_TASTING_PROOF_DIR')
    if p:
     Path(p).mkdir(parents=True,exist_ok=True)
     await page.screenshot(path=str(Path(p)/(label+'.png')),full_page=label in ('07-cup-touch','08-settlement-touch'))
   desktop,mobile=pages
   await desktop.goto(base+'/')
   await expect(desktop).to_have_title(re.compile('云盏小宴'))
   await expect(desktop.locator('#game-card img')).to_be_visible()
   await desktop.wait_for_function("document.querySelector('#game-card img')?.naturalWidth>=1000")
   await capture(desktop,'01-cover')
   intercepted=[]
   async def broken_once(route):
    if not intercepted:
     intercepted.append(True);await route.fulfill(status=503,content_type='text/plain',body='local simulated missing theme')
    else:await route.continue_()
   await desktop.route('**/cloth.svg*',broken_once)
   await press(0,desktop.locator('#launch'))
   await expect(desktop.locator('#theme-loading')).to_have_attribute('data-failed','true')
   assert len(intercepted)==1 and await desktop.locator('#create').count()==0
   await capture(desktop,'02-loader-retry')
   await press(0,desktop.locator('#retry-theme'))
   await expect(desktop.locator('#create')).to_be_visible()
   await desktop.unroute('**/cloth.svg*',broken_once)
   assert await desktop.locator('#sound').get_attribute('aria-pressed')=='false'
   await capture(desktop,'03-room-entry')
   async def setup(i,sel,n):
    page=pages[i];f=page.locator(sel);await f.locator('[name=name]').fill(n)
    async with page.expect_response(lambda r:r.request.method=='POST' and '/api/cloudcup-tasting/rooms' in r.url) as waiter:
     await press(i,f.locator('button'))
    r=await waiter.value;assert r.ok,await r.text();return await r.json()
   a=await setup(0,'#create','青衡茶席');code=a['code'];assert re.fullmatch(r'[A-Z2-9]{6}',code)
   await expect(desktop.locator('[data-room=start]')).to_be_disabled()
   await press(0,desktop.locator('[data-copy]'))
   await expect(desktop.locator('#status')).to_contain_text(re.compile('已复制|'+code),timeout=6500)
   await mobile.goto(entry+'?room='+code)
   await press(1,mobile.locator('#launch'))
   await expect(mobile.locator('#join [name=code]')).to_have_value(code)
   c=await setup(1,'#join','麦帘茶席')
   tokens=[a['token'],c['token']];endpoint=base+'/api/cloudcup-tasting/rooms/'+code
   await expect(mobile.locator('#waiting')).to_be_visible()
   await capture(mobile,'04-waiting-touch')
   async def read(i=0):
    r=await pages[i].request.get(endpoint,headers={'Authorization':'Bearer '+tokens[i]})
    assert r.ok,await r.text();return await r.json()
   async def sync(i,rev):
    await expect(pages[i].locator('#table')).to_have_attribute('data-rev',str(rev),timeout=8000)
   await press(1,mobile.locator('[data-room=ready]'))
   await expect(desktop.locator('[data-room=start]')).not_to_be_disabled()
   await capture(desktop,'05-waiting-ready')
   await press(0,desktop.locator('#sound'))
   await expect(desktop.locator('#sound')).to_have_text('音效开',timeout=5500)
   await press(0,desktop.locator('[data-room=start]'))
   for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','1')
   audio=False;localRestart=False;rejoin=False;nativeAudio=0;pairs=0;breaks=0;private=False;warm=0;pairedAtSameRev=0
   async def prep(i,cmd):
    page=pages[i];await press(i,page.locator('[data-hand="'+cmd['id']+'"]'))
    if cmd['warm']:await press(i,page.locator('[data-warm]'))
    await expect(page.locator('[data-confirm]')).to_be_visible()
   async def paired(expectedRev,selector):
    held=[];gate=asyncio.Event()
    async def connect(route):
     d=route.request.post_data_json
     if d.get('rev')==expectedRev:
      held.append(d)
      if len(held)==2:gate.set()
      await asyncio.wait_for(gate.wait(),8)
     else:
      raise AssertionError('live UI requests did not share the same revision')
     await route.continue_()
    for p in pages:await p.route(endpoint+'/act',connect)
    try:
     await press(0,pages[0].locator(selector));await press(1,pages[1].locator(selector))
     for i in (0,1):await sync(i,expectedRev+2)
     assert len(held)==2 and held[0]['action']['stage']==held[1]['action']['stage']
    finally:
     for p in pages:await p.unroute(endpoint+'/act',connect)
   for _ in range(20):
    values=[await read(0),await read(1)];g=values[0]['game'];rev=values[0]['rev']
    if g['phase']=='finished':break
    assert all(x['rev']==rev for x in values)
    for j in (0,1):
     await sync(j,rev)
     assert 'hand' not in values[j]['game']['players'][1-j] and 'deck' not in values[j]['game']
    if g['phase']=='interlude':
     assert len(g['history'])==breaks+1
     await expect(pages[0].get_by_role('heading',name=re.compile('本席结算'))).to_be_visible()
     await paired(rev,'[data-next-course]');pairedAtSameRev+=1;breaks+=1;continue
    phase=g['seq']
    picks=[pick(x['game'],i,warm=phase==0) for i,x in enumerate(values)]
    for i in (0,1):await prep(i,picks[i])
    warm+=sum(c['warm'] for c in picks)
    if phase==0:
     assert (await read())['rev']==rev and await desktop.evaluate('qaOsc')==0
     await press(0,desktop.locator('[data-cancel]'));await expect(desktop.locator('[data-confirm]')).to_have_count(0)
     await prep(0,picks[0])
     await press(1,mobile.locator('[data-confirm]'))
     await sync(0,rev+1);await sync(1,rev+1)
     locked=await read(0);mine=await read(1)
     assert locked['game']['ownPending'] is None and locked['game']['last'] is None
     assert ('"'+picks[1]['id']+'"') not in json.dumps(locked)
     assert mine['game']['ownPending']['id']==picks[1]['id']
     assert await desktop.evaluate('qaOsc')==0
     await expect(desktop.locator('[data-hand="'+picks[0]['id']+'"]')).to_have_attribute('aria-pressed','true')
     await press(0,desktop.locator('[data-confirm]'));private=True
     await sync(0,rev+2);await sync(1,rev+2)
     await expect(desktop.locator('#sound')).to_have_attribute('data-audible','reveal')
     await desktop.wait_for_function('()=>globalThis.qaPaint>=1')
     nativeAudio=await desktop.evaluate('qaOsc');assert nativeAudio>=3 and await mobile.evaluate('qaOsc')==0
     audio=True;await capture(desktop,'06-cup-desktop')
    elif phase==7:
     await press(0,desktop.locator('[data-confirm]'))
     await sync(0,rev+1);await sync(1,rev+1)
     pending=[await read(0),await read(1)]
     assert pending[0]['game']['ownPending'] and pending[1]['game']['ownPending'] is None
     if not target:stop();launch();localRestart=True
     for j,page in enumerate(pages):
      await page.reload();await sync(j,rev+1)
     assert pending==[await read(0),await read(1)]
     await press(0,pages[0].locator('#exit'))
     await expect(pages[0].get_by_role('heading',name='恢复本机原座')).to_be_visible()
     await press(0,pages[0].locator('[data-resume]'));await sync(0,rev+1)
     await pages[0].close()
     h=await ctxs[0].new_page();h.on('pageerror',lambda e:errors.append(str(e)));pages[0]=desktop=h
     temporary=[]
     async def generic404(route):
      if route.request.method=='GET' and not temporary:
       temporary.append(True);await route.fulfill(status=404,content_type='application/json',body='{"error":"Transient QA proxy"}')
      else:await route.continue_()
     await h.route(endpoint,generic404);await h.goto(entry);await press(0,h.locator('#launch'));await sync(0,rev+1)
     assert temporary and (await read(1))['game']['ownPending'] is None
     await h.unroute(endpoint,generic404);rejoin=True
     await prep(1,picks[1]);await press(1,mobile.locator('[data-confirm]'))
     for j in (0,1):await sync(j,rev+2)
    else:
     await paired(rev,'[data-confirm]');pairedAtSameRev+=1
    pairs+=1
    q=await read(0);r=await read(1)
    assert q['game']['last']==r['game']['last'] and q['game']['seq']==phase+1
    assert [c['id'] for c in q['game']['last']['plates']]==[a['id'] for a in picks]
    if phase==4:
     await capture(mobile,'07-cup-touch')
   f=await read(0);u=await read(1);g=f['game']
   assert g['phase']=='finished' and g['finish']==u['game']['finish'] and not any(t in json.dumps(u) for t in tokens)
   assert len(g['history'])==3 and pairs==15 and breaks==2 and pairedAtSameRev==15 and warm==2
   for j,page in enumerate(pages):
    await sync(j,f['rev']);await expect(page.locator('.ending h2')).to_contain_text(re.compile('赢得云盏宴|两席平分'))
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert rejoin and private and audio and await pages[1].evaluate('qaOsc')==0
   await capture(pages[1],'08-settlement-touch')
   await asyncio.gather(*(press(i,pages[i].locator('[data-room=again]')) for i in (0,1)))
   for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','2',timeout=8000)
   assert (await read())['game']['first']==1 and not errors,errors
   print(json.dumps({'worker':bool(target),'actualGalleryCover':True,'requiredTheme503BlockedUntilRetry':True,'inviteCodeMobileProfile':True,
    'readyBeforeStart':True,'desktopAnd390Touch':True,'twoSeatReveals':pairs,'coursesClosed':len(g['history']),'courseAcks':breaks,
    'twoValidIntentsSameBase':pairedAtSameRev,'heatAdjustments':warm,'pendingAndOpponentCardsMasked':private,
    'firstPreviewSurvivedOpponentLock':True,'nativeOscillatorsOnJointReveal':nativeAudio,'otherSeatSilent':True,
    'actualRevealAnimation':True,'finish':g['finish'],'restartWithPendingChoiceInSameRoom':localRestart,
    'authRecoveryAfterGeneric404':rejoin,'sameRoomRematch':True},ensure_ascii=False))
   await b.close()
 finally:stop();state.cleanup()
asyncio.run(main())
