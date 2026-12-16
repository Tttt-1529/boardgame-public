"""Clicks the public UI in two genuinely independent browser contexts."""
import asyncio,json,os,re,socket,subprocess,tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright,expect
root=Path(__file__).resolve().parent.parent
chromium=os.environ['CHROMIUM_BIN']
target=os.environ.get('LANTERN_RELAY_TEST_BASE')
candidate=bool(target)
if candidate:
 endpoint=urlsplit(target)
 assert endpoint.scheme=='http' and endpoint.hostname in ('127.0.0.1','localhost','::1') and endpoint.port and not (endpoint.username or endpoint.password), 'Run only against an isolated loopback Workerd'
state=tempfile.TemporaryDirectory(prefix='lantern-relay-qa-')
with socket.socket() as s:
 s.bind(('127.0.0.1',0))
 port=s.getsockname()[1]
base=target or f'http://127.0.0.1:{port}'
proc=None
def launch():
 global proc
 if candidate:return
 api="""import {createLanternRelayServer as make} from './server/lantern-relay-local.mjs'; const s=await make({seedValue:()=>57});s.listen(Number(process.argv[1]),'127.0.0.1',()=>console.log('READY'));"""
 proc=subprocess.Popen(['node','--input-type=module','-e',api,str(port)],cwd=root,
     env={**os.environ,'LANTERN_RELAY_STATE_DIR':state.name},stdout=subprocess.PIPE,text=True)
 assert proc.stdout.readline().strip()=='READY'
def stop():
 global proc
 if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=8);proc=None
def pick(v0,v1):
 s="""import {browserAction} from './tests/pilot.mjs';import fs from 'node:fs';let x=JSON.parse(fs.readFileSync(0));console.log(JSON.stringify(browserAction(...x)));"""
 return json.loads(subprocess.run(['node','--input-type=module','-e',s],cwd=root,input=json.dumps([v0,v1]),text=True,check=True,capture_output=True).stdout)
def check_private(v):
 g=v['game'];i=v['seat']
 assert 'deck' not in g and 'seed' not in g and 'next' not in g
 assert all(set(c)=={'id','motifs','steps'} for c in g['hands'][i])
 assert all(set(c)=={'id','motifs','steps','s','n'} for c in g['hands'][1-i])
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
    await page.goto(base+'/lantern-relay/')
    await expect(page).to_have_title(re.compile('灯信归港'))
   async def press(i,loc):
    await (loc.tap() if i else loc.click())
   h,guest=pages
   async def setup(i,selector,name,code=''):
    page=pages[i];form=page.locator(selector)
    await form.locator('[name=name]').fill(name)
    if code:await form.locator('[name=code]').fill(code)
    async with page.expect_response(lambda r:r.request.method=='POST' and '/api/lantern-relay/rooms' in r.url) as waiter:
     await press(i,form.locator('button'))
    r=await waiter.value;assert r.ok,await r.text()
    return await r.json()
   a=await setup(0,'#create','风纹')
   code=a['code']; assert re.fullmatch(r'[A-Z2-9]{6}',code)
   c=await setup(1,'#join','潮汐',code)
   tokens=[a['token'],c['token']]
   endpoint=base+'/api/lantern-relay/rooms/'+code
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
   counts=[0,0];kinds={};restored=False;recovered=False
   async def sync(i,rev):
    await expect(pages[i].locator('#table')).to_have_attribute('data-rev',str(rev),timeout=7500)
   effects={'cluedCardBack':False,'previewNoWrites':False,'beaconReturned':False}
   for step in range(90):
    v0,v1=[await read(0),await read(1)]
    if v0['game']['phase']=='finished':break
    i=v0['game']['active'];v=[v0,v1][i];g=v['game'];await sync(i,v['rev'])
    for mine in [v0,v1]:check_private(mine)
    for j in [0,1]:
     assert await pages[j].locator('[data-own][data-motif],[data-own][data-rank]').count()==0
    q=pick(v0['game'],v1['game']);a=q['a'];idx=q['index'];k=a['kind'];page=pages[i]
    if 'id' in a:await press(i,page.locator(f'[data-own="{a["id"]}"]'))
    choice=page.locator(f'[data-review="{idx}"]')
    await press(i,choice)
    preview=page.locator('.review')
    await expect(preview).to_be_visible()
    if step==0:
     assert k=='hint'
     assert await page.locator('[data-partner].selected').count()>=1
     assert (await read(i))['rev']==v['rev']
     await press(i,page.locator('[data-cancel]'));await expect(preview).to_have_count(0)
     effects['previewNoWrites']=(await read(i))['rev']==v['rev']
     await press(i,choice)
    await press(i,page.locator('[data-confirm]'))
    await sync(i,v['rev']+1)
    counts[i]+=1;kinds[k]=kinds.get(k,0)+1
    new=await read(1-i);check_private(new)
    if step==0:
     await sync(1-i,v['rev']+1)
     assert any(len(c['motifs'])<4 or len(c['steps'])<4 for c in new['game']['hands'][1-i])
     effects['cluedCardBack']=True
    if new['game']['trail'][-1].get('beacon'):effects['beaconReturned']=True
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
     await h.goto(base+'/lantern-relay/index.html')
     await sync(0,snapshots[0]['rev'])
     assert transientState['fired']
     assert await h.locator('#status').inner_text()==''
     await h.unroute(endpoint,temporary)
     recovered=True
   v=await read();w=await read(1);g=v['game'];result=g['result']
   assert g['phase']=='finished' and result['reason'] in ['fog','deck','complete'],(g['turn'],result)
   assert v['game']['result']==w['game']['result']
   if not candidate:assert result['won'],result
   assert all(x in kinds for x in ['hint','beacon','signal','salvage']) or result['reason']=='complete',kinds
   assert all(effects.values()),effects
   assert not any(t in json.dumps(w) for t in tokens)
   for j,page in enumerate(pages):
    await sync(j,v['rev']);await expect(page.locator('.finish h2')).to_be_visible()
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if os.environ.get('LANTERN_RELAY_QA_SCREEN') and not candidate:
    await h.screenshot(path=os.environ['LANTERN_RELAY_QA_SCREEN'])
   await asyncio.gather(press(0,sel(0,'again')),press(1,sel(1,'again')))
   for page in pages:await expect(page.locator('#table')).to_have_attribute('data-match','2',timeout=7500)
   assert (await read(0))['game']['first']==1 and not errs,errs
   print(json.dumps({'candidateWorker':candidate,'desktopAnd390Touch':True,'roomFromActualUI':True,'actions':counts,
    'kinds':kinds,'finishTurn':g['turn'],'result':result,**effects,'localServiceRestartExercised':restored,
    'closedTabRecoveryAndGeneric404':recovered,'simultaneousRematchFirstReversed':True,'privateSeatViews':True},ensure_ascii=False))
   await b.close()
 finally:
  stop();state.cleanup()
asyncio.run(main())
