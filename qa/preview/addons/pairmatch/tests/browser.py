"""Drive ordinary UI controls on two real loopback browser profiles."""
import argparse,asyncio,json,os
from pathlib import Path
from playwright.async_api import async_playwright,expect

a=argparse.ArgumentParser()
a.add_argument('origin');a.add_argument('proof',type=Path)
args=a.parse_args()
base=args.origin.rstrip('/')
assert base.startswith('http://127.0.0.1:')
args.proof.mkdir(parents=True,exist_ok=True)

async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],
    args=['--no-sandbox','--disable-dev-shm-usage'])
  dc=await browser.new_context(viewport={'width':1360,'height':920})
  tc=await browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,
    reduced_motion='reduce')
  errors=[]; outside=[]; answers=[0,0]; statuses=[]; early=[]
  async def prepare(ctx,i):
   page=await ctx.new_page()
   page.set_default_timeout(15000)
   page.on('pageerror',lambda e:errors.append(str(e)))
   def request(r):
    if not r.url.startswith(base+'/'):outside.append(r.url)
    if r.method=='POST' and r.url.endswith('/act'):answers[i]+=1
   page.on('request',request)
   async def response(r):
    if not r.url.endswith('/act'):return
    statuses.append(r.status)
    if r.ok:
     v=await r.json()
     if v['game']['phase']=='playing' and not v['game']['open']:early.append(v['game']['cards'] is None)
   page.on('response',response)
   return page
  d=await prepare(dc,0);m=await prepare(tc,1)
  async def watch(round_no):
   for page in (d,m):
    await expect(page.locator('#match')).to_have_attribute('data-round',str(round_no),timeout=25000)
    await expect(page.locator('#cards > .card')).to_have_count(2,timeout=4000)
  async def common(page):
   aa,bb=await page.locator('.card').evaluate_all(
     "(cards)=>cards.map(c=>Array.from(c.querySelectorAll('[data-symbol]'), n=>n.dataset.symbol))")
   keys=set(aa)&set(bb)
   assert len(keys)==1 and len(aa)==len(bb)==6
   return keys.pop(),next(x for x in aa if x not in bb)
  for page in (d,m):
   await page.goto(base+'/');await expect(page.get_by_role('heading',name='一眼同频')).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  await d.locator('#create input').fill('北斗')
  await d.locator('#create select[name=mode]').select_option('quick')
  await d.get_by_role('button',name='开桌').click()
  code=await d.locator('#room-code').inner_text()
  await m.locator('#join input[name=code]').fill(code)
  await m.locator('#join input[name=name]').fill('萤火')
  await m.get_by_role('button',name='加入',exact=True).tap()
  await m.get_by_role('button',name='准备',exact=True).tap()
  await d.get_by_role('button',name='开始',exact=True).click()
  await watch(1)
  sizes=[]
  for page in (d,m):
   await expect(page.locator('#cards .glyph')).to_have_count(12)
   sizes.append(await page.locator('.glyph').evaluate_all(
     "(n)=>Math.min(...n.map(x=>Math.min(x.offsetWidth,x.offsetHeight)))"))
   assert sizes[-1]>=44 and await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  await d.screenshot(path=str(args.proof/'01-desktop.png'),full_page=True)
  await m.screenshot(path=str(args.proof/'02-touch390.png'),full_page=True)
  async def pick(page,symbol):
   b=page.locator('[data-symbol="'+symbol+'"]').first
   if page==m:await b.tap()
   else:await b.click()
  both=await common(d)
  await asyncio.gather(pick(d,both[0]),pick(m,both[0]))
  await watch(2)
  values=await d.locator('.seats li span').all_text_contents()
  assert sum(int(s.split()[0]) for s in values)==1
  wrong=(await common(d))[1]
  await pick(d,wrong)
  await expect(d.locator('#prompt')).to_contain_text('本轮答错')
  await expect(d.locator('.glyph').first).to_be_disabled()
  assert await m.locator('.glyph').first.is_enabled()
  before=answers[1]
  await pick(m,(await common(m))[0])
  await watch(3)
  assert answers[1]==before+1
  await m.close()
  m=await prepare(tc,1)
  await m.goto(base+'/?room='+code)
  await expect(m.get_by_role('heading',name='恢复本机席位')).to_be_visible()
  async def temporary(route):
   await route.fulfill(status=404,content_type='application/json',body='{"error":"not-found"}')
  api=base+'/api/pairmatch/rooms/'+code
  await m.route(api,temporary)
  await m.get_by_role('button',name='恢复',exact=True).tap()
  await expect(m.locator('#notice')).to_contain_text('保存的席位仍在')
  await m.unroute(api,temporary)
  await m.get_by_role('button',name='恢复',exact=True).tap()
  await watch(3)
  await expect(m.locator('.seats .mine strong')).to_contain_text('萤火')
  await expect(m.locator('#left-time')).to_contain_text('秒')
  # One actual 18-second clock expiry, neither client answers.
  await watch(4)
  await expect(d.locator('.receipt')).to_contain_text('到时')
  await expect(m.locator('.receipt')).to_contain_text('到时')
  values=await d.locator('.seats li span').all_text_contents()
  assert sum(int(s.split()[0]) for s in values)==2
  played=0
  for n in range(4,32):
   if await d.locator('#scores').count():break
   await watch(n)
   actor=(d,m)[n%2]
   await pick(actor,(await common(actor))[0])
   played+=1
   await d.wait_for_function('r=>Number(document.querySelector("#match").dataset.round)>r || document.querySelector("#scores")!==null',arg=n)
  for page in (d,m):await expect(page.locator('#scores')).to_be_visible()
  assert await d.locator('#scores ol').inner_text()==await m.locator('#scores ol').inner_text()
  await m.screenshot(path=str(args.proof/'03-end390.png'),full_page=True)
  await d.get_by_role('button',name='同桌再开').click()
  await expect(m.locator('#ready-again')).to_have_text('1 / 2 席想再开')
  await m.get_by_role('button',name='同桌再开').tap()
  for page in (d,m):
   await expect(page.locator('#match')).to_have_attribute('data-match','2')
   await expect(page.locator('#match')).to_have_attribute('data-round','1')
  assert not errors and not outside and early and all(early),(errors,outside,early)
  data={'minIconTargetCSSPx':sizes,'authorizedAnswerPOSTsBySeat':answers,
    'exactlyOneFirstRoundPoint':True,'coveredAnswerReceipts':len(early),'wrongLocksOnlyThePlayer':True,'singleTouchPOST':True,
    'real18SecondTimeoutNoPoint':True,'liveRoundsCompletedWithAnswerAfterTimeout':played,
    'coldNewTabAnd404Recovery':True,'sameFinalScores':True,'unanimousReplay':True,
    'browserJSProblems':len(errors),'outsideRequests':len(outside),'response200':statuses.count(200),
    'responseStale409':statuses.count(409)}
  print(json.dumps(data));(args.proof/'browser.json').write_text(json.dumps(data)+'\n')
  await browser.close()

asyncio.run(main())
