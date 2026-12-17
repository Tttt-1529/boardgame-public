"""Clicks the public UI in two genuinely independent browser contexts."""
import asyncio,json,os,re,subprocess
from pathlib import Path
from playwright.async_api import async_playwright,expect
root=Path(os.environ['MISTBANKS_SOURCE'])
chromium=os.environ['CHROMIUM_BIN']
baseline=Path(os.environ['BOARD_HOME_REPO'])
candidate=Path(os.environ['MISTBANKS_HOME'])
assert not (candidate/'local-data').exists(),'请先使用全新的验收候选，勿使用含存量记录的目录'
proof=Path(os.environ['MISTBANKS_PROOF']);proof.mkdir(parents=True,exist_ok=True)
base='http://127.0.0.1:'+os.environ.get('MISTBANKS_TEST_PORT','3080')
proc=None
def launch():
 global proc
 proc=subprocess.Popen(['node',str(baseline/'scripts/start-home.mjs'),base.rsplit(':',1)[1],str(candidate)],stdout=subprocess.PIPE,text=True)
 assert '桌游大全 v79 ' in proc.stdout.readline()
def stop():
 global proc
 if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=14);proc=None
pilot_proc=None
def pick(game,seat):
 global pilot_proc
 if pilot_proc is None:
  driver="""import {pilot} from './tests/pilot.mjs';import{createInterface}from'node:readline';for await(const line of createInterface({input:process.stdin,terminal:false})) console.log(JSON.stringify(pilot(...JSON.parse(line))));"""
  pilot_proc=subprocess.Popen(['node','--input-type=module','-e',driver],cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
 pilot_proc.stdin.write(json.dumps([game,seat])+'\n');pilot_proc.stdin.flush()
 return json.loads(pilot_proc.stdout.readline())
async def main():
 launch()
 try:
  async with async_playwright() as p:
   async def open_browser():
    return await p.chromium.launch(executable_path=chromium,args=['--no-sandbox','--disable-gpu','--disable-background-networking','--disable-dev-shm-usage','--renderer-process-limit=2'])
   b=await open_browser()
   pages=[];ctxs=[];errs=[]
   for i in range(2):
    mobile=bool(i)
    c=await b.new_context(viewport={'width':390 if mobile else 1320,'height':880},is_mobile=mobile,has_touch=mobile)
    page=await c.new_page();page.on('pageerror',lambda e:errs.append(str(e)));ctxs.append(c);pages.append(page)
    await page.goto(base+'/',wait_until='domcontentloaded')
    await page.locator('#player-name').fill(['整合验主','整合验客'][i])
    await page.locator('form button').click()
    await expect(page.locator('.library-card')).to_have_count(17,timeout=15000)
   async def press(i,loc):
    await pages[i].bring_to_front()
    await (loc.tap(timeout=18000) if i else loc.click(timeout=18000))
   h,guest=pages
   cards=await h.locator('.library-card').evaluate_all("(links)=>links.map(l=>[l.dataset.gameId,l.getAttribute('href')])")
   old=dict(cards);assert len(old)==17 and old.pop('mistbanks')=='/mistbanks/'
   await h.screenshot(path=str(proof/'01-shared-lobby.png'))
   for href in old.values():
    response=await h.request.get(base+href);assert response.ok,(href,response.status);await response.dispose()
   print('17 lobby covers and 16 old HTTP entries confirmed',flush=True)
   await h.get_by_role('button',name=re.compile('策略建设')).click()
   await expect(h.locator('.library-card')).to_have_count(5)
   await h.locator('.lobby-search input').fill('Mistbanks')
   card=h.locator('.library-card[data-game-id="mistbanks"]')
   await expect(card).to_be_visible()
   await expect(h.locator('.library-card')).to_have_count(1)
   faults=[]
   async def fail(route):
    faults.append(1);await route.fulfill(status=503,body='normal test interruption')
   await h.route('**/mistbanks/engine.mjs',fail,times=1)
   await card.click()
   await expect(h.get_by_role('button',name='重试加载')).to_be_visible()
   assert faults==[1] and await h.locator('#create').count()==0
   await h.screenshot(path=str(proof/'02-real-loader-503.png'))
   await h.get_by_role('button',name='重试加载').click()
   await expect(h.locator('#create')).to_be_visible()
   await expect(h.locator('#loading-gate')).to_be_hidden()
   async def setup(i,selector,name):
    page=pages[i];form=page.locator(selector)
    await expect(form.locator('[name=name]')).to_have_value(name)
    assert await form.locator('[name=name]').get_attribute('readonly') is not None
    async with page.expect_response(lambda r:r.request.method=='POST' and '/api/mistbanks/rooms' in r.url) as waiter:
     await press(i,form.locator('button'))
    r=await waiter.value;assert r.ok,await r.text()
    v=await r.json();assert v['players'][i]['name']==name
    return v
   print('category search and real resource-retry checked',flush=True)
   a=await setup(0,'#create','整合验主')
   code=a['code'];number=a['roomHub']['number'];assert re.fullmatch(r'[A-Z2-9]{6}',code) and re.fullmatch(r'\d{6,9}',number)
   resolved=await guest.request.get(base+'/api/room-hub/resolve?code='+number);assert resolved.ok and await resolved.json()==a['roomHub']
   await expect(h.locator('#waiting [data-seat="1"]')).to_contain_text('待加入')
   await expect(h.locator('#waiting [data-seat="0"]')).to_contain_text(re.compile('整合验主\\s*（你）'))
   await h.get_by_role('button',name='复制邀请房号').focus()
   await h.keyboard.press('Enter')
   await expect(h.locator('#status')).to_contain_text(number)
   await guest.locator('#home-room-code').fill(number)
   await guest.locator('.lobby-room-entry button').tap()
   await expect(guest.locator('#join [name=code]')).to_have_value(code)
   c=await setup(1,'#join','整合验客')
   await expect(guest.locator('#waiting .code')).to_have_text(number)
   await expect(guest.locator('#waiting [data-seat="1"]')).to_contain_text(re.compile('整合验客\\s*（你）'))
   await expect(guest.locator('#waiting [data-seat="1"] .mb-seat-status')).to_have_text('未准备')
   await guest.screenshot(path=str(proof/'03-mobile-waiting.png'),full_page=True)
   tokens=[a['token'],c['token']]
   endpoint=base+'/api/mistbanks/rooms/'+code
   no_account=await p.request.new_context()
   unauth=await no_account.get(base+'/mistbanks/',max_redirects=0)
   assert unauth.status==303 and 'mistbanks' in unauth.headers['location']
   unauth_api=await no_account.get(endpoint)
   assert unauth_api.status==401
   await no_account.dispose()
   cross=await guest.request.get(endpoint,headers={'Authorization':'Bearer '+tokens[0]})
   assert cross.status==403
   async def read(i=0):
    r=await pages[i].request.get(endpoint,headers={'Authorization':'Bearer '+tokens[i]})
    assert r.ok,await r.text()
    value=await r.json();await r.dispose();return value
   def sel(i,k):
    return pages[i].locator('[data-room="'+k+'"]')
   await h.goto(base+'/',wait_until='domcontentloaded')
   room=h.locator('.lobby-active-rooms a').filter(has_text=number)
   await expect(room).to_be_visible(timeout=15000)
   await h.screenshot(path=str(proof/'05-my-room-number.png'))
   await h.locator('#home-room-code').fill('MB-'+code)
   await h.locator('.lobby-room-entry button').click()
   await expect(h.locator('#waiting .code')).to_have_text(number)
   logout=await h.request.post(base+'/api/player/logout')
   assert logout.ok and (await h.request.get(endpoint)).status==401
   await ctxs[0].close()
   ctxs[0]=await b.new_context(viewport={'width':1320,'height':880})
   h=await ctxs[0].new_page();h.on('pageerror',lambda e:errs.append(str(e)));pages[0]=h
   await h.goto(base+'/',wait_until='domcontentloaded')
   await h.locator('#player-name').fill('整合验主')
   await h.locator('form button').click()
   room=h.locator('.lobby-active-rooms a').filter(has_text=number)
   await expect(room).to_be_visible(timeout=15000)
   await room.click()
   await expect(h.locator('#waiting [data-seat="0"]')).to_contain_text(re.compile(r'整合验主\s*（你）'))
   session=await h.request.get(base+'/api/player/session')
   saved=[x for x in (await session.json())['seats'] if x['game']=='mistbanks']
   assert len(saved)==1 and saved[0]['number']==number and saved[0]['token']==tokens[0]
   assert (await read(1))['players'][0]['name']=='整合验主'
   print('numeric room, old MB invite, original My Rooms, sign-out and fresh-browser sign-in restored exactly one original seat',flush=True)
   async with guest.expect_response(lambda r:r.url==endpoint+'/ready' and r.request.method=='POST',timeout=16000) as ready_capture:
    await press(1,sel(1,'ready'))
   response=await ready_capture.value;assert response.ok,await response.text()
   await expect(sel(0,'start')).not_to_be_disabled(timeout=12000)
   async with h.expect_response(lambda r:r.url==endpoint+'/start' and r.request.method=='POST',timeout=18000) as start_capture:
    await press(0,sel(0,'start'))
   response=await start_capture.value;assert response.ok,await response.text()
   started=await response.json();assert started['game']['phase']=='play'
   print('authenticated ready and start accepted',started['rev'],flush=True)
   try:
    for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','1',timeout=16000)
   except Exception:
    for page in pages:
     print('board-state',await page.locator('#status').inner_text(),[x['players'] for x in [await read(0),await read(1)]],errs,flush=True)
    raise
   profiles=[await c.storage_state() for c in ctxs]
   renderer_recoveries=0
   async def reopen(restart=False):
    nonlocal b
    await b.close()
    if restart:stop();launch()
    b=await open_browser()
    for j,profile in enumerate(profiles):
     mobile=bool(j)
     ctxs[j]=await b.new_context(storage_state=profile,viewport={'width':390 if mobile else 1320,'height':880},is_mobile=mobile,has_touch=mobile)
     pages[j]=await ctxs[j].new_page()
     pages[j].on('pageerror',lambda e:errs.append(str(e)))
     await pages[j].goto(base+'/mistbanks/',wait_until='commit',timeout=18000)
   counts=[0,0];kinds={};restored=False;recovered=False;previewVerified=False;cancelSafe=False
   async def sync(i,rev):
    await expect(pages[i].locator('#table')).to_have_attribute('data-rev',str(rev),timeout=7500)
   for step in range(285):
    v=await read();g=v['game']
    if g['phase']=='finished':break
    i=g['active'];v=await read(i);g=v['game']
    try:await sync(i,v['rev'])
    except Exception as err:
     if 'crash' not in str(err).lower() or renderer_recoveries>=3:raise
     renderer_recoveries+=1
     print('recovering cloud renderer at original revision',v['rev'],flush=True)
     await reopen()
     assert (await read(i))==v
     await sync(i,v['rev'])
    a=pick(g,i)
    assert a in g['legal'],(step,a)
    k=a['kind'];page=pages[i]
    async def square(n):await press(i,page.locator(f'[data-square="{n}"]'))
    async def mode(n):
     button=page.locator(f'[data-mode="{n}"]')
     if await button.get_attribute('aria-pressed')!='true':await press(i,button)
    if k=='cross':
     await mode('walk');await square(a['to'])
    else:
     await mode('pivot' if k=='turn' else a['o'])
     await square(a['y']*7+a['x'])
     preview=page.locator('.estimate')
     for di in a['d']:await expect(preview).to_contain_text(str(di)+' 格')
     assert (await read(i))['rev']==v['rev'];previewVerified=True
     if step==0:
      await press(i,page.locator('[data-clear]'));await expect(preview).to_have_count(0)
      assert (await read(i))['rev']==v['rev'];cancelSafe=True
      await square(a['y']*7+a['x'])
     await press(i,page.locator('[data-submit]'))
    await sync(i,v['rev']+1)
    print('confirmed move',step,i,k,flush=True)
    counts[i]+=1;kinds[k]=kinds.get(k,0)+1
    if step==8:
     snapshots=[await read(0),await read(1)]
     await reopen(restart=True)
     for j in range(2):await sync(j,snapshots[j]['rev'])
     assert snapshots==[await read(0),await read(1)]
     restored=True
     print('service and two browser profiles cold-restored same revision',snapshots[0]['rev'],flush=True)
     await press(0,pages[0].locator('#exit'))
     await expect(pages[0].get_by_role('heading',name='恢复本机原座')).to_be_visible()
     await press(0,pages[0].locator('[data-resume]'))
     await sync(0,snapshots[0]['rev'])
     await pages[0].close()
     h=await ctxs[0].new_page()
     h.on('pageerror',lambda e:errs.append(str(e)))
     pages[0]=h
     # Simulate a framework 404 without this game's typed reason/header.
     transientState={'fired':False}
     async def temporary(route):
      if route.request.method=='GET' and not transientState['fired']:
       transientState['fired']=True;await route.fulfill(status=404,content_type='application/json',body='{"error":"generic proxy error"}')
      else:await route.continue_()
     await h.route(endpoint,temporary)
     await h.goto(base+'/mistbanks/index.html')
     await sync(0,snapshots[0]['rev'])
     assert transientState['fired']
     assert await h.locator('#status').inner_text()==''
     await h.unroute(endpoint,temporary)
     recovered=True
   v=await read();w=await read(1);g=v['game']
   assert g['phase']=='finished' and g['finish']['winner'] in (0,1),(g['n'],g['finish'])
   assert v['game']['finish']==w['game']['finish']
   assert not any(t in json.dumps(w) for t in tokens)
   for j,page in enumerate(pages):
    await sync(j,v['rev']);await expect(page.locator('.end h2')).to_contain_text('已渡到对岸')
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   await pages[1].screenshot(path=str(proof/'04-mobile-result.png'),full_page=True)
   await press(0,sel(0,'again'))
   await sync(1,v['rev']+1)
   await press(1,sel(1,'again'))
   for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','2')
   assert (await read(0))['game']['first']==1 and not errs,errs
   print(json.dumps({'actualV79Port':int(base.rsplit(':',1)[1]),'all16OldPaths200':len(old)==16,'sharedLobby17CardsAndSearch':True,'numericAndMbInvite':True,'publicMyRoomsAndFreshLogin':True,'sameAccountAndWrongAccountRejected':True,'desktopAnd390Touch':True,'roomFromActualUI':True,'actions':counts,
    'kinds':kinds,'finishTurn':g['n'],'winner':g['finish']['winner'],'previewVerified':previewVerified,'cancelDoesNotConsumeStock':cancelSafe,'localServiceRestartExercised':restored,'closedTabRecoveryAndGeneric404':recovered,
    'rendererRecoveries':renderer_recoveries,'rematchFirstReversed':True},ensure_ascii=False))
   await b.close()
 finally:
  stop()
  if pilot_proc is not None:pilot_proc.terminate();pilot_proc.wait(timeout=8)
asyncio.run(main())
