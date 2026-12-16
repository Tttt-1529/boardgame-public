"""Freeze-proof from the real game card, resources and room UI using two isolated local browser profiles."""
import asyncio,json,os,re,socket,subprocess,tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright,expect
root=Path(__file__).resolve().parent.parent
chromium=os.environ['CHROMIUM_BIN']
target=os.environ.get('AMBER_CARAVAN_AUCTION_TEST_BASE')
if target:
 parts=urlsplit(target)
 assert parts.scheme=='http' and parts.hostname in ('127.0.0.1','::1','localhost') and parts.port and not (parts.username or parts.password)
state=tempfile.TemporaryDirectory(prefix='amber-qa-')
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
base=target or f'http://127.0.0.1:{port}'
entry=base+'/amber-caravan-auction/'
proc=None
def launch():
 global proc
 if target:return
 code="""import {createAmberCaravanAuctionServer as make} from './server/amber-caravan-auction-local.mjs';const s=await make({seedValue:()=>18});s.listen(Number(process.argv[1]),'127.0.0.1',()=>console.log('READY'));"""
 proc=subprocess.Popen(['node','--input-type=module','-e',code,str(port)],cwd=root,
   env={**os.environ,'AMBER_CARAVAN_AUCTION_STATE_DIR':state.name},stdout=subprocess.PIPE,text=True)
 assert proc.stdout.readline().strip()=='READY'
def stop():
 global proc
 if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=8);proc=None
def pick(g,seat):
 code="""import {pilot} from './tests/pilot.mjs';import fs from 'node:fs';const x=JSON.parse(fs.readFileSync(0));console.log(JSON.stringify(pilot(x.g,x.seat,13)));"""
 return json.loads(subprocess.run(['node','--input-type=module','-e',code],cwd=root,input=json.dumps({"g":g,"seat":seat}),text=True,check=True,capture_output=True).stdout)
async def main():
 launch()
 try:
  async with async_playwright() as p:
   b=await p.chromium.launch(executable_path=chromium,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2'])
   pages=[];ctxs=[];errors=[]
   for i in range(2):
    m=bool(i);c=await b.new_context(viewport={'width':390 if m else 1370,'height':880},is_mobile=m,has_touch=m)
    await c.add_init_script("""globalThis.qaOsc=0;globalThis.qaPaint=[];
    const start=OscillatorNode.prototype.start;
    OscillatorNode.prototype.start=function(...x){globalThis.qaOsc++;return start.apply(this,x);};
    addEventListener('animationstart',e=>{if(e.target.closest('#table'))globalThis.qaPaint.push(e.animationName);},true);""")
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
    p=os.environ.get('AMBER_CARAVAN_AUCTION_PROOF_DIR')
    if p:
     Path(p).mkdir(parents=True,exist_ok=True)
     await page.screenshot(path=str(Path(p)/(label+'.png')),full_page=label in ('06-market-desktop','07-dispatch-touch','08-settlement-touch'))
   desktop,mobile=pages
   await desktop.goto(base+'/',wait_until='domcontentloaded')
   await expect(desktop).to_have_title(re.compile('驼铃竞市'))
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
    async with page.expect_response(lambda r:r.request.method=='POST' and '/api/amber-caravan-auction/rooms' in r.url) as waiter:
     await press(i,f.locator('button'))
    r=await waiter.value;assert r.ok,await r.text();return await r.json()
   a=await setup(0,'#create','暮光商旅');code=a['code'];assert re.fullmatch(r'[A-Z2-9]{6}',code)
   await expect(desktop.locator('[data-room=start]')).to_be_disabled()
   await press(0,desktop.locator('[data-copy]'))
   await expect(desktop.locator('#status')).to_contain_text(re.compile('已复制|'+code),timeout=6500)
   await mobile.goto(entry+'?room='+code,wait_until='domcontentloaded')
   await press(1,mobile.locator('#launch'))
   await expect(mobile.locator('#join [name=code]')).to_have_value(code)
   c=await setup(1,'#join','彩织商旅')
   tokens=[a['token'],c['token']];endpoint=base+'/api/amber-caravan-auction/rooms/'+code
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
   counts={'bid':0,'drop':0,'send':0}; charges=[]; captured=[]; blocked=False; localReboot=False; rejoined=False
   async def act(i,data):
    page=pages[i]
    if data['kind']=='bid':loc=page.locator(f'[data-bid="{data["coins"]}"]')
    elif data['kind']=='drop':loc=page.locator('[data-drop]')
    else:loc=page.locator(f'[data-cargo="{data["id"]}"]')
    await press(i,loc);await expect(page.locator('[data-confirm]')).to_be_visible()
    if data['kind']=='send' and i==1:
     assert await page.evaluate("()=>document.querySelector('[data-confirm]').getBoundingClientRect().top>=document.querySelector('.cargo-list').getBoundingClientRect().bottom")
   async def confirm(i):
    page=pages[i]
    async with page.expect_response(lambda r:r.request.method=='POST' and r.url==endpoint+'/act',timeout=9500) as waiter:
     await press(i,page.locator('[data-confirm]'))
    r=await waiter.value;assert r.ok,await r.text()
    request=r.request.post_data_json
    captured.append((i,request['rev'],request['action']['stage']))
    return await r.json()
   for n in range(52):
    v=await read();g=v['game']
    if g['phase']!='auction':break
    i=g['active'];v=await read(i);g=v['game'];await sync(i,v['rev']);page=pages[i]
    a=pick(g,i);assert a in g['legal']
    await act(i,a)
    if n==0:
     assert (await read())['rev']==v['rev'] and await desktop.evaluate('qaOsc')==0
     await press(i,page.locator('[data-clear]'));await expect(page.locator('[data-confirm]')).to_have_count(0)
     await act(i,a);blocked=True
    z=await confirm(i);counts[a['kind']]+=1
    assert z['rev']==v['rev']+1
    if a['kind']=='drop':
     assert len(z['game']['sales'])==len(g['sales'])+1
     sale=z['game']['sales'][-1];charges.append(sale['fee'])
     assert z['game']['players'][i]['cash']==g['players'][i]['cash']-sale['fee']
    if n==0:
     await sync(0,z['rev']);await expect(desktop.locator('#sound')).to_have_attribute('data-audible','bid')
     await witness_for(desktop,"()=>qaPaint.includes('coin-rise')")
     assert await desktop.evaluate('qaOsc')>=2 and await mobile.evaluate('qaOsc')==0
    if n==2:
     await sync(0,z['rev']);await capture(desktop,'06-market-desktop')
    if os.environ.get('AMBER_CARAVAN_AUCTION_TRACE'):print('auction',n,i,a,flush=True)
   assert (await read())['game']['phase']=='dispatch' and len(charges)==4 and max(charges)>0 and blocked
   projected=[await read(0),await read(1)]
   assert all(x['game']['stage']=='D0' for x in projected)
   pair=[pick(x['game'],i) for i,x in enumerate(projected)]
   await sync(0,projected[0]['rev']);await sync(1,projected[1]['rev']);await capture(mobile,'07-dispatch-touch')
   await act(1,pair[1]);await act(0,pair[0]);single=await confirm(0);counts['send']+=1
   hidden=await read(1)
   assert hidden['game']['ready']==[True,False] and hidden['game']['ownPending'] is None and not hidden['game']['deliveries']
   assert hidden['game']['notes']==projected[1]['game']['notes'] and 'pending' not in hidden['game']
   assert single['game']['ownPending']==pair[0]['id'] and await desktop.evaluate('qaOsc')>=2
   await sync(1,single['rev'])
   await expect(mobile.locator('[data-confirm]')).to_be_visible() # peer commit cannot erase our local preview
   keep=[await read(0),await read(1)]
   if not target:stop();launch();localReboot=True
   for i,page in enumerate(pages):
    await page.reload(wait_until='domcontentloaded');await sync(i,keep[i]['rev'])
   assert keep==[await read(0),await read(1)]
   await press(0,pages[0].locator('#exit'))
   await expect(pages[0].get_by_role('heading',name='恢复本机原座')).to_be_visible()
   await press(0,pages[0].locator('[data-resume]'))
   await sync(0,keep[0]['rev']);await pages[0].close()
   h=await ctxs[0].new_page();h.on('pageerror',lambda e:errors.append(str(e)));pages[0]=desktop=h
   temporary=[]
   async def generic404(route):
    if route.request.method=='GET' and not temporary:
     temporary.append(True);await route.fulfill(status=404,content_type='application/json',body='{"error":"Transient QA proxy"}')
    else:await route.continue_()
   await h.route(endpoint,generic404)
   await h.goto(entry,wait_until='domcontentloaded');await press(0,h.locator('#launch'));await sync(0,keep[0]['rev'])
   assert temporary;await h.unroute(endpoint,generic404);rejoined=True
   await press(0,desktop.locator('#sound'));await expect(desktop.locator('#sound')).to_have_text('音效开')
   await act(1,pair[1]);out=await confirm(1);counts['send']+=1
   q=out['game']['deliveries'][-1];assert q['ids']==[x['id'] for x in pair]
   await sync(0,out['rev']);await witness_for(desktop,"()=>qaPaint.includes('unfurl')")
   await expect(desktop.locator('#sound')).to_have_attribute('data-audible','reveal')
   assert await desktop.evaluate('qaOsc')>=3
   for do in range(1,4):
    projected=[await read(0),await read(1)];pair=[pick(x['game'],i) for i,x in enumerate(projected)]
    assert projected[0]['game']['stage']==f'D{do}'
    for i in (0,1):
     await sync(i,projected[i]['rev']);await act(i,pair[i])
    aa=await asyncio.gather(*(confirm(i) for i in (0,1)))
    cap=await read();q=cap['game']['deliveries'][-1]
    assert q['ids']==[x['id'] for x in pair] and q['round']==do
    counts['send']+=2
   t=await read();u=await read(1);g=t['game']
   assert g['phase']=='finished' and g['finish']==u['game']['finish'] and not any(tkn in json.dumps(u) for tkn in tokens)
   assert counts['drop']==4 and counts['send']==8 and counts['bid']>4 and rejoined
   for j,page in enumerate(pages):
    await sync(j,t['rev']);await expect(page.locator('.ending h2')).to_contain_text(re.compile('赢得驼市|两席平分商路'))
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert await mobile.evaluate('qaOsc')==0
   await capture(mobile,'08-settlement-touch')
   await asyncio.gather(*(press(i,pages[i].locator('[data-room=again]')) for i in (0,1)))
   for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','2',timeout=8000)
   assert (await read())['game']['first']==1 and not errors,errors
   same=sum(1 for r in range(1,4) if len({rev for _,rev,k in captured if k==f'D{r}'})==1)
   print(json.dumps({'worker':bool(target),'actualGalleryCover':True,'requiredTheme503BlockedUntilRetry':True,
    'inviteCodeMobileProfile':True,'readyBeforeStart':True,'desktopAnd390Touch':True,'tradeActions':counts,'dropFees':charges,
    'sealedSelectionNeverInOpponentProjection':True,'partialOrderColdRestore':localReboot,'successfulSameRevisionPairsObserved':same,
    'confirmedBidAndRevealNativeMotionAndAudio':True,'otherSeatSilent':True,'noWriteBeforeConfirm':True,'result':g['finish'],
    'authRecoveryAfterGeneric404':rejoined,'simultaneousRematch':True},ensure_ascii=False))
   await b.close()
 finally:stop();state.cleanup()
asyncio.run(main())
