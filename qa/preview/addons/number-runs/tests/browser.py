"""Run from an extracted source tree. Inputs and screenshots stay local."""
import argparse,asyncio,json,os
from pathlib import Path
from playwright.async_api import async_playwright,expect

cli=argparse.ArgumentParser()
cli.add_argument('origin'); cli.add_argument('proof',type=Path)
args=cli.parse_args()
base=args.origin.rstrip('/')
assert base.startswith('http://127.0.0.1:')
args.proof.mkdir(parents=True,exist_ok=True)

async def main():
 async with async_playwright() as pw:
  browser=await pw.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],args=['--no-sandbox','--disable-dev-shm-usage'])
  desktop=await (await browser.new_context(viewport={'width':1320,'height':930})).new_page()
  touch=await (await browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')).new_page()
  faults=[]; remote=[]; visits=[]
  for p in (desktop,touch):
   p.set_default_timeout(12000)
   p.on('pageerror',lambda e:faults.append(str(e)))
   p.on('request',lambda r:remote.append(r.url) if not r.url.startswith(base+'/') else None)
   p.on('response',lambda r:visits.append(r.url.partition(base)[2]))
   await p.goto(base+'/')
   await expect(p.get_by_role('heading',name='数序工坊')).to_be_visible()
   assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  await desktop.locator('#create input').fill('松影')
  await desktop.get_by_role('button',name='创建房间').click()
  code=await desktop.locator('#room-code').inner_text()
  await touch.locator('#join [name=code]').fill(code)
  await touch.locator('#join [name=name]').fill('拾光')
  await touch.get_by_role('button',name='加入房间').tap()
  await touch.get_by_role('button',name='准备',exact=True).tap()
  await desktop.get_by_role('button',name='开始对局').click()
  for p in (desktop,touch):
   await expect(p.locator('#match')).to_have_attribute('data-match','1')
   await expect(p.locator('#rack-tiles .tile')).to_have_count(14)
   assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  await desktop.screenshot(path=str(args.proof/'01-desktop.png'),full_page=True)
  await touch.screenshot(path=str(args.proof/'02-touch390.png'),full_page=True)
  count_draw=count_play=0
  by_seat=[0,0]
  restored=False; manual_checked=False
  for turn in range(230):
   for p in (desktop,touch):
    await expect(p.locator('#match')).to_have_attribute('data-turns',str(turn))
   if await desktop.locator('#scores').is_visible():break
   both=(desktop,touch)
   actor=0 if await desktop.get_by_role('heading',name='轮到你').is_visible() else 1
   if turn==3:
    before=await touch.locator('#rack-total').inner_text()
    possible=await touch.locator('#rack-tiles .tile').evaluate_all("(nodes)=>nodes.map(x=>x.getAttribute('aria-label'))")
    await touch.reload()
    await expect(touch.locator('#match')).to_have_attribute('data-turns','3')
    ctx=touch.context
    await touch.close()
    touch=await ctx.new_page()
    touch.on('pageerror',lambda e:faults.append(str(e)))
    touch.on('request',lambda r:remote.append(r.url) if not r.url.startswith(base+'/') else None)
    await touch.goto(base+'/')
    await expect(touch.get_by_role('heading',name='恢复本机席位')).to_be_visible()
    api=base+'/api/number-runs/rooms/'+code
    async def ghost404(route):
     await route.fulfill(status=404,content_type='application/json',body='{"error":"not-found"}')
    await touch.route(api,ghost404)
    await touch.get_by_role('button',name='恢复',exact=True).tap()
    await expect(touch.locator('#notice')).to_contain_text('保存的席位还在')
    await touch.unroute(api,ghost404)
    await touch.get_by_role('button',name='恢复',exact=True).tap()
    await expect(touch.locator('#match')).to_have_attribute('data-turns','3')
    assert await touch.locator('#rack-total').inner_text()==before
    assert await touch.locator('#rack-tiles .tile').evaluate_all("(nodes)=>nodes.map(x=>x.getAttribute('aria-label'))")==possible
    restored=True
   p=(desktop,touch)[actor]
   click=(lambda x:x.tap()) if actor else (lambda x:x.click())
   if not manual_checked:
    await click(p.locator('#rack-tiles button').first)
    await click(p.get_by_role('button',name='新建一组'))
    assert await p.locator('.row.needs').count()==1
    await expect(p.get_by_role('button',name='确认出牌')).to_be_disabled()
    await click(p.get_by_role('button',name='撤回草稿'))
    manual_checked=True
   await click(p.get_by_role('button',name='找一组'))
   if await p.get_by_role('button',name='确认出牌').is_enabled():
    if count_play==0:await p.screenshot(path=str(args.proof/'03-first-play.png'),full_page=True)
    await click(p.get_by_role('button',name='确认出牌'))
    count_play+=1
   else:
    b=p.get_by_role('button',name='摸牌结束')
    if not await b.is_visible():b=p.get_by_role('button',name='跳过',exact=True)
    await click(b)
    count_draw+=1
   by_seat[actor]+=1
  for p in (desktop,touch):
   await expect(p.locator('#scores')).to_be_visible()
   assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert count_play>=2 and count_draw>=1 and min(by_seat)>0 and restored
  assert await desktop.locator('#scores ol').inner_text()==await touch.locator('#scores ol').inner_text()
  await touch.screenshot(path=str(args.proof/'04-end390.png'),full_page=True)
  await desktop.get_by_role('button',name='同桌再开').click()
  await expect(touch.locator('#rematch-status')).to_contain_text('1 / 2')
  await touch.get_by_role('button',name='同桌再开').tap()
  for p in (desktop,touch):
   await expect(p.locator('#match')).to_have_attribute('data-match','2')
   await expect(p.locator('#match')).to_have_attribute('data-turns','0')
   await expect(p.locator('#rack-total')).to_have_text('14')
  assert not faults and not remote,(faults,remote)
  result={'desktop':[1320,930],'touch':[390,844],'bySeat':by_seat,'played':count_play,'drewOrPassed':count_draw,
    'manualIllegalDraftRejected':manual_checked,'refreshAndNewTabRetainSeatAndHand':restored,'transient404RetainsSavedSeat':restored,'sameFinalScore':True,
    'unanimousNewGame':True,'outsideRequests':len(remote),'pageErrors':len(faults)}
  (args.proof/'browser.json').write_text(json.dumps(result)+'\n')
  print(json.dumps(result))
  await browser.close()

asyncio.run(main())
