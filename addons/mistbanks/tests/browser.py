"""Clicks the public UI in two genuinely independent browser contexts."""
import asyncio,json,os,re,socket,subprocess,tempfile
from pathlib import Path
from playwright.async_api import async_playwright,expect
root=Path(__file__).resolve().parent.parent
chromium=os.environ['CHROMIUM_BIN']
target=os.environ.get('MISTBANKS_TEST_BASE')
candidate=bool(target)
state=tempfile.TemporaryDirectory(prefix='mistbanks-qa-')
with socket.socket() as s:
 s.bind(('127.0.0.1',0))
 port=s.getsockname()[1]
base=target or f'http://127.0.0.1:{port}'
proc=None
def launch():
 global proc
 if candidate:return
 api="""import {createMistbanksServer as make} from './server/mistbanks-local.mjs'; const s=await make({seedValue:()=>13});s.listen(Number(process.argv[1]),'127.0.0.1',()=>console.log('READY'));"""
 proc=subprocess.Popen(['node','--input-type=module','-e',api,str(port)],cwd=root,
     env={**os.environ,'MISTBANKS_STATE_DIR':state.name},stdout=subprocess.PIPE,text=True)
 assert proc.stdout.readline().strip()=='READY'
def stop():
 global proc
 if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=8);proc=None
def pick(game,seat):
 s='''import {pilot} from './tests/pilot.mjs';import fs from 'node:fs';let x=JSON.parse(fs.readFileSync(0));console.log(JSON.stringify(pilot(...x)));'''
 return json.loads(subprocess.run(['node','--input-type=module','-e',s],cwd=root,input=json.dumps([game,seat]),text=True,check=True,capture_output=True).stdout)
async def main():
 launch()
 try:
  async with async_playwright() as p:
   b=await p.chromium.launch(executable_path=chromium,args=['--no-sandbox'])
   pages=[];ctxs=[];errs=[]
   for i in range(2):
    mobile=bool(i)
    c=await b.new_context(viewport={'width':390 if mobile else 1320,'height':880},is_mobile=mobile,has_touch=mobile)
    page=await c.new_page();page.on('pageerror',lambda e:errs.append(str(e)));ctxs.append(c);pages.append(page)
    await page.goto(base+'/mistbanks/')
    await expect(page).to_have_title(re.compile('雾汐渡线'))
   async def press(i,loc):
    await (loc.tap() if i else loc.click())
   h,guest=pages
   async def setup(i,selector,name,code=''):
    page=pages[i];form=page.locator(selector)
    await form.locator('[name=name]').fill(name)
    if code:await form.locator('[name=code]').fill(code)
    async with page.expect_response(lambda r:r.request.method=='POST' and '/api/mistbanks/rooms' in r.url) as waiter:
     await press(i,form.locator('button'))
    r=await waiter.value;assert r.ok,await r.text()
    return await r.json()
   a=await setup(0,'#create','风纹')
   code=a['code']; assert re.fullmatch(r'[A-Z2-9]{6}',code)
   c=await setup(1,'#join','潮汐',code)
   tokens=[a['token'],c['token']]
   endpoint=base+'/api/mistbanks/rooms/'+code
   async def read(i=0):
    r=await pages[i].request.get(endpoint,headers={'Authorization':'Bearer '+tokens[i]})
    assert r.ok,await r.text()
    return await r.json()
   def sel(i,k):
    return pages[i].locator('[data-room="'+k+'"]')
   await press(1,sel(1,'ready'))
   await expect(sel(0,'start')).not_to_be_disabled(timeout=5500)
   await press(0,sel(0,'start'))
   for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','1')
   counts=[0,0];kinds={};restored=False;recovered=False;previewVerified=False;cancelSafe=False
   async def sync(i,rev):
    await expect(pages[i].locator('#table')).to_have_attribute('data-rev',str(rev),timeout=7500)
   for step in range(285):
    v=await read();g=v['game']
    if g['phase']=='finished':break
    i=g['active'];v=await read(i);g=v['game'];await sync(i,v['rev'])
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
    counts[i]+=1;kinds[k]=kinds.get(k,0)+1
    if step==8:
     snapshots=[await read(0),await read(1)]
     if not candidate:stop();launch();restored=True
     for j,page in enumerate(pages):
      await page.reload();await sync(j,snapshots[j]['rev'])
     assert snapshots==[await read(0),await read(1)]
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
   if os.environ.get('MISTBANKS_QA_SCREEN') and not candidate:
    await h.screenshot(path=os.environ['MISTBANKS_QA_SCREEN'])
   await press(0,sel(0,'again'))
   await sync(1,v['rev']+1)
   await press(1,sel(1,'again'))
   for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','2')
   assert (await read(0))['game']['first']==1 and not errs,errs
   print(json.dumps({'candidateWorker':candidate,'desktopAnd390Touch':True,'roomFromActualUI':True,'actions':counts,
    'kinds':kinds,'finishTurn':g['n'],'winner':g['finish']['winner'],'previewVerified':previewVerified,'cancelDoesNotConsumeStock':cancelSafe,'localServiceRestartExercised':restored,'closedTabRecoveryAndGeneric404':recovered,
    'rematchFirstReversed':True},ensure_ascii=False))
   await b.close()
 finally:
  stop();state.cleanup()
asyncio.run(main())
