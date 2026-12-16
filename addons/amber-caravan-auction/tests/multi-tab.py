"""Regression for actual normal and concurrent same-profile tab seating. Loopback only."""
import asyncio,json,os,re,socket,subprocess,tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright,expect

root=Path(__file__).resolve().parent.parent
candidate=os.environ.get('AMBER_CARAVAN_AUCTION_TEST_BASE')
if candidate:
 t=urlsplit(candidate)
 assert t.scheme=='http' and t.hostname in ('127.0.0.1','::1','localhost') and t.port and not (t.username or t.password)
state=tempfile.TemporaryDirectory(prefix='celadon-tab-')
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
base=candidate or f'http://127.0.0.1:{port}'
path=base+'/amber-caravan-auction/'
proc=None
if not candidate:
 proc=subprocess.Popen(['node','server/amber-caravan-auction-local.mjs',str(port)],cwd=root,env={**os.environ,'AMBER_CARAVAN_AUCTION_STATE_DIR':state.name},stdout=subprocess.PIPE,text=True)
 assert path in proc.stdout.readline()
async def click(page,loc):
 await page.bring_to_front()
 await expect(loc).to_be_visible(timeout=12000)
 await expect(loc).to_be_enabled(timeout=12000)
 await loc.evaluate("(e)=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
 xy=await loc.evaluate("""e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
 if(!e.contains(document.elementFromPoint(x,y)))throw Error('Not at center');return [x,y];}""")
 await page.mouse.click(*xy)
async def run():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2'])
  c=await browser.new_context(viewport={'width':1250,'height':850})
  pages=[await c.new_page() for _ in range(6)];errors=[]
  for page in pages:
   page.on('pageerror',lambda x:errors.append(str(x)))
   await page.bring_to_front();await page.goto(path)
   await expect(page).to_have_title(re.compile('Amber Caravan Auction'))
   await click(page,page.locator('#launch'))
   await expect(page.locator('#create')).to_be_visible(timeout=12000)
  async def fill(i):await pages[i].locator('#create [name=name]').fill('多标签测试'+str(i))
  async def post(i):
   page=pages[i];btn=page.locator('#create button')
   async with page.expect_response(lambda r:r.url==base+'/api/amber-caravan-auction/rooms' and r.request.method=='POST') as waiter:
    await click(page,btn)
   r=await waiter.value;assert r.ok,await r.text()
   j=await r.json();return j['code']
  async def room(page,code):await expect(page.locator('.room-top .code')).to_have_text(code)
  await fill(1) # Opening a separate room elsewhere must not erase input in this tab.
  await fill(0);a=await post(0);await room(pages[0],a)
  await expect(pages[1].locator('#create [name=name]')).to_have_value('多标签测试1')
  b=await post(1);await room(pages[1],b);assert b!=a
  for page,code in [(pages[0],a),(pages[1],b)]:
   await page.reload();await room(page,code)
  await click(pages[0],pages[0].locator('#exit'))
  await expect(pages[0].locator('[data-local-code]')).to_have_count(2)
  await click(pages[0],pages[0].locator(f'[data-resume="{a}"]'))
  await room(pages[0],a);await room(pages[1],b)
  await pages[0].close()
  replacement=await c.new_page();await replacement.goto(path);await click(replacement,replacement.locator('#launch'))
  await expect(replacement.locator('#waiting')).to_be_visible()
  await click(replacement,replacement.locator('#exit'))
  await expect(replacement.locator('[data-local-code]')).to_have_count(2)
  await click(replacement,replacement.locator(f'[data-resume="{a}"]'));await room(replacement,a)
  for i in (2,3):await fill(i);await post(i)
  for i in (4,5):await fill(i);await expect(pages[i].locator('[data-local-code]')).to_have_count(4)
  created=[]
  async def delayed(route):
   if route.request.method=='POST':
    await asyncio.sleep(.4)
    response=await route.fetch();body=await response.json()
    assert response.ok and body['code'];created.append(body['code'])
    await route.fulfill(response=response)
   else:await route.continue_()
  for i in (4,5):await pages[i].route(base+'/api/amber-caravan-auction/rooms',delayed)
  await asyncio.gather(*(click(pages[i],pages[i].locator('#create button')) for i in (4,5)))
  waiting=[]
  for _ in range(40):
   waiting=[i for i in (4,5) if await pages[i].locator('#waiting').count()]
   if len(waiting)==1 and len(created)==1:break
   await asyncio.sleep(.1)
  assert len(waiting)==len(created)==1,(waiting,len(created))
  stopped=(9-waiting[0]);disabled=pages[stopped]
  await expect(disabled.locator('[data-local-code]')).to_have_count(5)
  await expect(disabled.locator('#create button')).to_be_disabled()
  disabled.once('dialog',lambda d:d.accept())
  await click(disabled,disabled.locator(f'[data-forget="{a}"]'))
  await expect(disabled.locator('[data-local-code]')).to_have_count(4)
  await expect(disabled.locator(f'[data-resume="{b}"]')).to_have_count(1)
  await expect(disabled.locator('#create button')).to_be_enabled()
  await disabled.unroute(base+'/api/amber-caravan-auction/rooms',delayed)
  await post(stopped)
  await room(pages[1],b)
  await click(disabled,disabled.locator('#exit'))
  await expect(disabled.locator('[data-local-code]')).to_have_count(5)
  assert not errors,errors
  print(json.dumps({'worker':bool(candidate),'realSameProfileTabs':True,'sequentialTwoTablesAndReload':True,'closedTabRecovery':True,'inputSurvivesPeerUpdate':True,'simultaneousNewAtLimitOnlyOnePOST':True,'fiveSeatCapAndOnlyExplicitForget':True,'unrelatedRoomStillOpen':True}))
  await browser.close()
try:asyncio.run(run())
finally:
 if proc and proc.poll() is None:proc.terminate();proc.wait(timeout=8)
 state.cleanup()
