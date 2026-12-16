"""Freeze-proof from the real game card, resources and room UI using two isolated local browser profiles."""
import asyncio,json,os,re,socket,subprocess,tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright,expect
root=Path(__file__).resolve().parent.parent
chromium=os.environ['CHROMIUM_BIN']
target=os.environ.get('FROSTPRINT_LEDGER_TEST_BASE')
if target:
 parts=urlsplit(target)
 assert parts.scheme=='http' and parts.hostname in ('127.0.0.1','::1','localhost') and parts.port and not (parts.username or parts.password)
state=tempfile.TemporaryDirectory(prefix='frost-qa-')
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
base=target or f'http://127.0.0.1:{port}'
entry=base+'/frostprint-ledger/'
proc=None
def launch():
 global proc
 if target:return
 code="""import {createFrostprintLedgerServer as make} from './server/frostprint-ledger-local.mjs';const s=await make({seedValue:()=>18});s.listen(Number(process.argv[1]),'127.0.0.1',()=>console.log('READY'));"""
 proc=subprocess.Popen(['node','--input-type=module','-e',code,str(port)],cwd=root,
   env={**os.environ,'FROSTPRINT_LEDGER_STATE_DIR':state.name},stdout=subprocess.PIPE,text=True)
 assert proc.stdout.readline().strip()=='READY'
def stop():
 global proc
 if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=8);proc=None
def script():
 code="import {steps} from './tests/pilot.mjs';console.log(JSON.stringify(steps));"
 return json.loads(subprocess.run(['node','--input-type=module','-e',code],cwd=root,text=True,check=True,capture_output=True).stdout)
async def main():
 launch()
 try:
  async with async_playwright() as p:
   b=await p.chromium.launch(executable_path=chromium,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2'])
   pages=[];ctxs=[];errors=[]
   for i in range(2):
    m=bool(i);c=await b.new_context(viewport={'width':390 if m else 1370,'height':880},is_mobile=m,has_touch=m)
    await c.add_init_script("""globalThis.qaOsc=0;globalThis.qaPaint=[];globalThis.qaSlides=[];const wa=Element.prototype.animate; Element.prototype.animate=function(k,o){if(this.classList.contains('card-face'))qaSlides.push({cell:this.parentElement.dataset.cell,k,o});return wa.call(this,k,o);};
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...x){globalThis.qaOsc++;return start.apply(this,x);};
    addEventListener('animationstart',e=>{if(e.target.closest('.album-grid'))globalThis.qaPaint.push({style:e.animationName,on:e.target.closest('[data-cell]')?.dataset.cell});},true);""")
    h=await c.new_page();h.on('pageerror',lambda x:errors.append(str(x)))
    pages.append(h);ctxs.append(c)
   async def press(i,loc):
    await pages[i].bring_to_front()
    await expect(loc).to_be_visible(timeout=7500)
    await expect(loc).to_be_enabled(timeout=7500)
    await loc.evaluate("(e)=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
    x,y=await loc.evaluate("""e=>{
      const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      if(!e.contains(document.elementFromPoint(x,y)))throw Error('Touch target is not under its center');
      return [x,y];
    }""")
    if i:await pages[i].touchscreen.tap(x,y)
    else:await pages[i].mouse.click(x,y)
   async def witness_for(page,expr):
    for _ in range(70):
     value=await page.evaluate(expr)
     if value:return value
     await asyncio.sleep(.1)
    raise AssertionError(expr)
   async def capture(page,label):
    p=os.environ.get('FROSTPRINT_LEDGER_PROOF_DIR')
    if p:
     Path(p).mkdir(parents=True,exist_ok=True)
     await page.screenshot(path=str(Path(p)/(label+'.png')),full_page=label in ('06-album-desktop','07-album-touch','08-settlement-touch'))
   desktop,mobile=pages
   await desktop.goto(base+'/',wait_until='domcontentloaded')
   await expect(desktop).to_have_title(re.compile('霜笺寻印'))
   await expect(desktop.locator('#game-card img')).to_be_visible()
   await witness_for(desktop,"()=>document.querySelector('#game-card img')?.naturalWidth>=1000")
   await capture(desktop,'01-cover')
   intercepted=[]
   async def broken_once(route):
    if not intercepted:
     intercepted.append(True);await route.fulfill(status=503,content_type='text/plain',body='local simulated missing theme')
    else:await route.continue_()
   await desktop.route('**/felt.svg*',broken_once)
   await press(0,desktop.locator('#launch'))
   await expect(desktop.locator('#theme-loading')).to_have_attribute('data-failed','true',timeout=12000)
   assert len(intercepted)==1 and await desktop.locator('#create').count()==0
   await capture(desktop,'02-loader-retry')
   await press(0,desktop.locator('#retry-theme'))
   await expect(desktop.locator('#create')).to_be_visible()
   await desktop.unroute('**/felt.svg*',broken_once)
   assert await desktop.locator('#sound').get_attribute('aria-pressed')=='false'
   await capture(desktop,'03-room-entry')
   async def setup(i,sel,n):
    page=pages[i];f=page.locator(sel);await f.locator('[name=name]').fill(n)
    async with page.expect_response(lambda r:r.request.method=='POST' and '/api/frostprint-ledger/rooms' in r.url) as waiter:
     await press(i,f.locator('button'))
    r=await waiter.value;assert r.ok,await r.text();return await r.json()
   a=await setup(0,'#create','寒窗印师');code=a['code'];assert re.fullmatch(r'[A-Z2-9]{6}',code)
   await expect(desktop.locator('[data-room=start]')).to_be_disabled()
   await press(0,desktop.locator('[data-copy]'))
   await expect(desktop.locator('#status')).to_contain_text(re.compile('已复制|'+code),timeout=6500)
   await mobile.goto(entry+'?room='+code,wait_until='domcontentloaded')
   await press(1,mobile.locator('#launch'))
   await expect(mobile.locator('#join [name=code]')).to_have_value(code)
   c=await setup(1,'#join','深霜印师')
   tokens=[a['token'],c['token']];endpoint=base+'/api/frostprint-ledger/rooms/'+code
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
   proof={'shifts':0,'positivePairs':0,'folds':0,'lifts':0};localReboot=False;rejoined=False;native=False;sounds=False
   for n,(i,a) in enumerate(script()):
    v=await read(i);g=v['game'];assert g['active']==i;await sync(i,v['rev']);page=pages[i]
    if os.environ.get('FROSTPRINT_LEDGER_TRACE'):print('step',n,i,a,flush=True)
    if a['kind']=='shift':
     await press(i,page.locator('[data-swap-mode]'))
     await press(i,page.locator(f'[data-cell="{a["a"]}"]'))
     await press(i,page.locator(f'[data-cell="{a["b"]}"]'))
     await expect(page.locator('.folio.marked')).to_have_count(2)
     assert (await read(i))['rev']==v['rev']
     if n==0:
      await press(i,page.locator('[data-swap-mode]'))
      await expect(page.locator('[data-confirm-shift]')).to_have_count(0)
      assert (await read(i))['rev']==v['rev']
      await press(i,page.locator('[data-swap-mode]'))
      await press(i,page.locator(f'[data-cell="{a["a"]}"]'))
      await press(i,page.locator(f'[data-cell="{a["b"]}"]'))
     loc=page.locator('[data-confirm-shift]');proof['shifts']+=1
    elif a['kind']=='fold':
     await expect(page.locator('.folio.up')).to_have_count(2)
     loc=page.locator('[data-fold]');proof['folds']+=1
    else:
     loc=page.locator(f'[data-cell="{a["at"]}"]');proof['lifts']+=1
    async with page.expect_response(lambda q:q.request.method=='POST' and q.url==endpoint+'/act',timeout=8500) as e:
     await press(i,loc)
    result=await e.value;assert result.ok,await result.text();r=await result.json();await sync(i,r['rev'])
    f=r['game'];assert all(x['mode']!='down' or 'stamp' not in x for x in f['cells'])
    if a['kind']=='shift' and n==0:
     await witness_for(desktop,"()=>qaSlides.length===2")
     wa=await desktop.evaluate('qaSlides');assert {int(x['cell']) for x in wa}=={a['a'],a['b']}
     assert all(x['k'][0]['transform']!='translate(0,0)' and x['k'][-1]['transform']=='translate(0,0)' and x['o']['duration']==480 for x in wa)
     assert all(x['mode']=='down' for x in f['cells']) and f['last']['kind']=='shift'
     await expect(desktop.locator('#sound')).to_have_attribute('data-audible','shift')
     assert await desktop.evaluate('qaOsc')>=2 and await mobile.evaluate('qaOsc')==0;sounds=True
    if n==1:
     await witness_for(desktop,"()=>qaPaint.some(x=>x.style==='print-open')")
     assert f['cells'][0]['mode']=='up' and f['cells'][1]['mode']=='down'
     await capture(desktop,'06-album-desktop')
    if n==2:
     assert f['step']=='study' and f['active']==1 and f['open']==[0,1]
     await sync(1,r['rev']);await expect(mobile.locator('.folio.up')).to_have_count(2);await capture(mobile,'07-album-touch')
     keep=[await read(0),await read(1)]
     if not target:stop();launch();localReboot=True
     for j,pp in enumerate(pages):
      await pp.reload(wait_until='domcontentloaded');await sync(j,keep[j]['rev'])
     assert keep==[await read(0),await read(1)]
     await press(0,pages[0].locator('#exit'))
     await expect(pages[0].get_by_role('heading',name='恢复本机原座')).to_be_visible()
     await press(0,pages[0].locator('[data-resume]'));await sync(0,keep[0]['rev'])
     await pages[0].close()
     h=await ctxs[0].new_page();h.on('pageerror',lambda e:errors.append(str(e)));pages[0]=desktop=h
     temporary=[]
     async def generic404(route):
      if route.request.method=='GET' and not temporary:
       temporary.append(True);await route.fulfill(status=404,content_type='application/json',body='{"error":"Transient QA proxy"}')
      else:await route.continue_()
     await h.route(endpoint,generic404)
     await h.goto(entry,wait_until='domcontentloaded');await press(0,h.locator('#launch'));await sync(0,keep[0]['rev'])
     assert temporary;await h.unroute(endpoint,generic404);rejoined=True
     await expect(h.locator('.folio.up')).to_have_count(2)
     await press(0,h.locator('#sound'));await expect(h.locator('#sound')).to_have_text('音效开')
    if f['last']['kind']=='pair':
     proof['positivePairs']+=1
     assert f['cells'][f['last']['a']]['mode']=='gone' and f['cells'][f['last']['b']]['mode']=='gone'
     if n==6:
      assert f['last']['bonus']==1 and f['last']['stamp']==8
      await sync(0,r['rev']);await witness_for(desktop,"()=>qaPaint.some(x=>x.style==='print-collect')")
      await expect(desktop.locator('#sound')).to_have_attribute('data-audible','pair');native=True
   t=await read();u=await read(1);g=t['game']
   assert g['phase']=='finished' and g['finish']==u['game']['finish'] and not any(tkn in json.dumps(u) for tkn in tokens)
   assert proof=={'shifts':2,'positivePairs':10,'folds':2,'lifts':24} and native and sounds and rejoined
   for j,page in enumerate(pages):
    await sync(j,t['rev']);await expect(page.locator('.ending h2')).to_contain_text(re.compile('赢得印册|两册同分'))
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert await mobile.evaluate('qaOsc')==0
   await capture(mobile,'08-settlement-touch')
   await asyncio.gather(*(press(i,pages[i].locator('[data-room=again]')) for i in (0,1)))
   for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','2',timeout=8000)
   assert (await read())['game']['first']==1 and not errors,errors
   print(json.dumps({'worker':bool(target),'actualGalleryCover':True,'requiredTheme503BlockedUntilRetry':True,
    'inviteCodeMobileProfile':True,'readyBeforeStart':True,'desktopAnd390Touch':True,'ordinaryPlayerOperations':proof,
    'hiddenFacesNeverProjectedBeforeFlip':True,'privateSwapPreviewCancelledBeforeCommit':True,
    'actualPairAndSwapMotionAndSelectivelyEnabledAudio':True,'otherSeatSilent':True,'mismatchPreservedAtColdRestart':localReboot,
    'mismatchAcknowledgedByNextSeat':True,'result':g['finish'],'authRecoveryAfterGeneric404':rejoined,'simultaneousRematch':True},ensure_ascii=False))
   await b.close()
 finally:stop();state.cleanup()
asyncio.run(main())
