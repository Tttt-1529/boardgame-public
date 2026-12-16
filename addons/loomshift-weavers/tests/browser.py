"""Freeze-proof from the real game card, resources and room UI using two isolated local browser profiles."""
import asyncio,json,os,re,socket,subprocess,tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright,expect
root=Path(__file__).resolve().parent.parent
chromium=os.environ['CHROMIUM_BIN']
target=os.environ.get('LOOMSHIFT_WEAVERS_TEST_BASE')
if target:
 parts=urlsplit(target)
 assert parts.scheme=='http' and parts.hostname in ('127.0.0.1','::1','localhost') and parts.port and not (parts.username or parts.password)
state=tempfile.TemporaryDirectory(prefix='loomshift-qa-')
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
base=target or f'http://127.0.0.1:{port}'
entry=base+'/loomshift-weavers/'
proc=None
def launch():
 global proc
 if target:return
 code="""import {createLoomshiftWeaversServer as make} from './server/loomshift-weavers-local.mjs';const s=await make({seedValue:()=>97});s.listen(Number(process.argv[1]),'127.0.0.1',()=>console.log('READY'));"""
 proc=subprocess.Popen(['node','--input-type=module','-e',code,str(port)],cwd=root,
   env={**os.environ,'LOOMSHIFT_WEAVERS_STATE_DIR':state.name},stdout=subprocess.PIPE,text=True)
 assert proc.stdout.readline().strip()=='READY'
def stop():
 global proc
 if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=8);proc=None
def pick(g,twist=False):
 code="""import {pilot} from './tests/pilot.mjs';import fs from 'node:fs';const x=JSON.parse(fs.readFileSync(0));console.log(JSON.stringify(pilot(x[0],{firstTwist:x[1]})));"""
 return json.loads(subprocess.run(['node','--input-type=module','-e',code],cwd=root,input=json.dumps([g,twist]),text=True,check=True,capture_output=True).stdout)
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
    addEventListener('animationstart',e=>{if(e.animationName==='stitch')globalThis.qaPaint++;},true);""")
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
    p=os.environ.get('LOOMSHIFT_WEAVERS_PROOF_DIR')
    if p:
     Path(p).mkdir(parents=True,exist_ok=True)
     await page.screenshot(path=str(Path(p)/(label+'.png')),full_page=label in ('07-loom-touch','08-settlement-touch'))
   desktop,mobile=pages
   await desktop.goto(base+'/')
   await expect(desktop).to_have_title(re.compile('时织纹坊'))
   await expect(desktop.locator('#game-card img')).to_be_visible()
   await desktop.wait_for_function("document.querySelector('#game-card img')?.naturalWidth>=1000")
   await capture(desktop,'01-cover')
   intercepted=[]
   async def broken_once(route):
    if not intercepted:
     intercepted.append(True);await route.fulfill(status=503,content_type='text/plain',body='local simulated missing theme')
    else:await route.continue_()
   await desktop.route('**/loom.svg*',broken_once)
   await press(0,desktop.locator('#launch'))
   await expect(desktop.locator('#theme-loading')).to_have_attribute('data-failed','true')
   assert len(intercepted)==1 and await desktop.locator('#create').count()==0
   await capture(desktop,'02-loader-retry')
   await press(0,desktop.locator('#retry-theme'))
   await expect(desktop.locator('#create')).to_be_visible()
   await desktop.unroute('**/loom.svg*',broken_once)
   assert await desktop.locator('#sound').get_attribute('aria-pressed')=='false'
   await capture(desktop,'03-room-entry')
   async def setup(i,sel,n):
    page=pages[i];f=page.locator(sel);await f.locator('[name=name]').fill(n)
    async with page.expect_response(lambda r:r.request.method=='POST' and '/api/loomshift-weavers/rooms' in r.url) as waiter:
     await press(i,f.locator('button'))
    r=await waiter.value;assert r.ok,await r.text();return await r.json()
   a=await setup(0,'#create','青衡柴坊');code=a['code'];assert re.fullmatch(r'[A-Z2-9]{6}',code)
   await expect(desktop.locator('[data-room=start]')).to_be_disabled()
   await press(0,desktop.locator('[data-copy]'))
   await expect(desktop.locator('#status')).to_contain_text(re.compile('已复制|'+code),timeout=6500)
   await mobile.goto(entry+'?room='+code)
   await press(1,mobile.locator('#launch'))
   await expect(mobile.locator('#join [name=code]')).to_have_value(code)
   c=await setup(1,'#join','麦帘纹坊')
   tokens=[a['token'],c['token']];endpoint=base+'/api/loomshift-weavers/rooms/'+code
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
   firstAudio=False;localReboot=False;rejoined=False;seenAudio=0;indices=[0,0];counts={};motion=False;rotated=False;holeAnchor=False;off=0
   for n in range(70):
    v=await read();g=v['game']
    if g['phase']=='finished':break
    i=g['active'];await sync(i,v['rev']);page=pages[i]
    r=pick(g,twist=n==0)
    if os.environ.get("LOOMSHIFT_WEAVERS_TRACE"):print("test step",n,"seat",i,r,flush=True)
    assert n!=0 or r['kind']=='weave',r
    if r['kind']=='wind':
     await press(i,page.locator('[data-wind]'))
    else:
     async def place():
      nonlocal holeAnchor
      await press(i,page.locator(f'[data-tile="{r["id"]}"]'))
      if r['turn']&4:await press(i,page.locator('[data-flip]'))
      for _ in range(r['turn']&3):await press(i,page.locator('[data-rotate]'))
      anchor=page.locator('[data-cell="'+str(r['y']*7+r['x'])+'"]')
      if 'stitched' in (await anchor.get_attribute('class')):holeAnchor=True
      await press(i,anchor)
      await expect(page.locator('[data-commit]')).to_be_visible()
      await expect(page.locator('.ghost').first).to_be_visible()
     await place()
     if n==0:
      assert r['turn']>=5
      assert (await read())['rev']==v['rev']
      assert await desktop.evaluate('qaOsc')==0
      await press(i,page.locator('[data-clear]'));await expect(page.locator('.ghost')).to_have_count(0)
      await place();rotated=True
     await press(i,page.locator('[data-commit]'))
    counts[r['kind']]=counts.get(r['kind'],0)+1
    if r.get('id')=='knot':counts['knot']=counts.get('knot',0)+1
    indices[i]+=1;await sync(i,v['rev']+1)
    if n==0:
     await expect(desktop.locator('#sound')).to_have_attribute('data-audible','weave')
     await desktop.wait_for_function('()=>globalThis.qaPaint>=1')
     assert await desktop.evaluate('qaOsc')>=3
     assert await mobile.evaluate('qaOsc')==0
     firstAudio=True;motion=True;seenAudio=await desktop.evaluate('qaOsc')
     await capture(desktop,'06-loom-weave')
    if n==3:
     await capture(mobile,'07-loom-touch')
    if n==7:
     keep=[await read(0),await read(1)]
     off=await mobile.evaluate('qaOsc')
     if not target:stop();launch();localReboot=True
     for j,page in enumerate(pages):
      await page.reload();await sync(j,keep[j]['rev'])
     assert keep==[await read(0),await read(1)]
     await press(0,pages[0].locator('#exit'))
     await expect(pages[0].get_by_role('heading',name='恢复本机原座')).to_be_visible()
     await press(0,pages[0].locator('[data-resume]'))
     await sync(0,keep[0]['rev']);await pages[0].close()
     h=await ctxs[0].new_page();h.on('pageerror',lambda e:errors.append(str(e)));pages[0]=h
     temporary=[]
     async def generic404(route):
      if route.request.method=='GET' and not temporary:
       temporary.append(True);await route.fulfill(status=404,content_type='application/json',body='{"error":"Transient QA proxy"}')
      else:await route.continue_()
     await h.route(endpoint,generic404)
     await h.goto(entry);await press(0,h.locator('#launch'));await sync(0,keep[0]['rev'])
     assert temporary;await h.unroute(endpoint,generic404);rejoined=True
   t=await read();u=await read(1);g=t['game']
   assert g['phase']=='finished' and g['result']==u['game']['result'] and not any(tkn in json.dumps(u) for tkn in tokens)
   assert 'weave' in counts and 'wind' in counts and min(indices)>0
   if not target:assert holeAnchor
   assert rejoined and all([firstAudio,motion,rotated])
   for j,page in enumerate(pages):
    await sync(j,t['rev']);await expect(page.locator('.ending h2')).to_contain_text('赢得织坊评审')
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert off==0 and await pages[1].evaluate('qaOsc')==0 and seenAudio>=3
   await capture(pages[1],'08-settlement-touch')
   await asyncio.gather(*(press(i,pages[i].locator('[data-room=again]')) for i in (0,1)))
   for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','2',timeout=8000)
   assert (await read())['game']['first']==1 and not errors,errors
   print(json.dumps({'worker':bool(target),'actualGalleryCover':True,'requiredTheme503BlockedUntilRetry':True,
    'inviteCodeMobileProfile':True,'readyBeforeStart':True,'desktopAnd390Touch':True,'seatActions':indices,'kinds':counts,
    'rotationReflectionPreviewConfirmed':rotated,'occupiedHoleAnchorActuallyTappable':holeAnchor,'nativeOscillatorsFirstConfirmedWeave':seenAudio,'otherSeatSilent':True,
    'animationStartedAfterRealWeave':motion,'guideNoWriteBeforeConfirm':firstAudio,'finishTurn':g['n'],'result':g['result'],
    'restartInSameRoom':localReboot,'authRecoveryAfterGeneric404':rejoined,'simultaneousRematch':True},ensure_ascii=False))
   await b.close()
 finally:stop();state.cleanup()
asyncio.run(main())
