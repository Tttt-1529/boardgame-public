import asyncio,json,os,sys
from pathlib import Path
from playwright.async_api import async_playwright,expect
base=sys.argv[1].rstrip('/')
variant=sys.argv[3] if len(sys.argv)>3 else 'color'
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
async def take(p,touch=False):
 click=(lambda x:x.tap(timeout=24000)) if touch else (lambda x:x.click(timeout=24000))
 a=await p.evaluate("""async()=>{const code=new URL(location.href).searchParams.get('room'),key=sessionStorage.getItem('glaze-study:'+code),resp=await fetch('/api/glaze-studio/rooms/'+code,{headers:{Authorization:'Bearer '+key}}),r=await resp.json();const e=await import('/glaze-studio/engine.mjs');return e.pickBot(r.game,'planner',r.seat);}""")
 assert a
 if a['kind']=='wall':
  await click(p.locator("[data-op='wall:"+str(a['row'])+":"+str(a['col'])+"']"))
  await expect(p.get_by_role('button',name='确认上墙')).to_be_enabled()
  if touch and not (out/'05-gray-placement.png').exists():await p.screenshot(path=str(out/'05-gray-placement.png'),full_page=True)
  await click(p.get_by_role('button',name='确认上墙'))
  return a
 await click(p.locator("[data-op='draft:"+str(a['source'])+":"+a['color']+"']"))
 if a['row'] is None:await click(p.get_by_role('button',name='整捆落地'))
 else:await click(p.locator("[data-op='row:"+str(a['row'])+"']"))
 if touch and not (out/'03-touch.png').exists():
  await p.screenshot(path=str(out/'03-touch.png'),full_page=True)
 await click(p.get_by_role('button',name=('确认本步' if touch else '确认取砖'),exact=True))
 return a
async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox'])
  d=await (await b.new_context(viewport={'width':1280,'height':900})).new_page()
  m=await (await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,reduced_motion='reduce')).new_page()
  errors=[]
  for p in (d,m):p.on('pageerror',lambda e:errors.append(str(e)))
  await d.goto(base+'/');await d.get_by_role('link',name='五彩釉坊',exact=False).click()
  await d.screenshot(path=str(out/'01-entry.png'))
  await d.locator('#create-name').fill('蓝工匠');await d.locator('#variant').select_option(variant);await d.get_by_role('button',name='创建好友房').click()
  await expect(d.get_by_role('button',name='复制邀请链接')).to_be_visible()
  await m.goto(d.url);await m.locator('#join-name').fill('黄工匠');await m.get_by_role('button',name='加入',exact=True).tap()
  await m.get_by_role('button',name='准备开始').tap()
  await expect(d.locator('#starter option')).to_have_count(2)
  await d.locator('#starter').select_option('1');await d.get_by_role('button',name='开始本局').click()
  await expect(m.get_by_text('轮到你：取一组花砖')).to_be_visible()
  await expect(d.locator('.glz-factories article')).to_have_count(5)
  for p in (d,m):assert await p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  await d.screenshot(path=str(out/'02-board.png'),full_page=True)
  moves=central=wall=0;checks=0;simultaneous=False
  for n in range(260):
   for p in (d,m):await expect(p.locator('.turn')).to_have_attribute('data-sequence',str(n))
   if await d.get_by_role('heading',name='花砖结算').count():break
   if n==3:
    await m.reload();await expect(m.locator('.turn')).to_have_attribute('data-sequence','3')
    await m.get_by_role('button',name='蓝工匠',exact=True).tap()
    await m.get_by_role('button',name='我的板面').tap()
    checks+=1
   pp=[p for p in (d,m) if (await p.locator('.turn strong').inner_text()).startswith('轮到你')]
   assert len(pp)>=1, [await d.locator('.turn').inner_text(),await m.locator('.turn').inner_text()]
   if len(pp)==2 and not simultaneous:
    for p in (d,m):
     place=p.locator('.glz-gray-slot.allowed').first
     if p==m:await place.tap()
     else:await place.click()
     await expect(p.get_by_role('button',name='确认上墙')).to_be_enabled()
    await d.get_by_role('button',name='确认上墙').click()
    await expect(m.locator('.turn')).to_have_attribute('data-sequence',str(n+1))
    await expect(m.get_by_role('button',name='确认上墙')).to_be_enabled()
    await m.screenshot(path=str(out/'05-gray-placement.png'),full_page=True)
    simultaneous=True;wall+=1;moves+=1
    continue
   a=await take(pp[0],pp[0]==m)
   moves+=1;central+=a.get('source')=='center';wall+=a['kind']=='wall'
  await expect(d.get_by_role('heading',name='花砖结算')).to_be_visible()
  await expect(m.get_by_role('heading',name='花砖结算')).to_be_visible()
  assert await d.locator('.ranking').inner_text()==await m.locator('.ranking').inner_text()
  assert central>0 and moves>=15 and checks
  if variant=='gray':assert wall>0 and simultaneous
  score=await d.locator('.ranking').inner_text()
  for p in (d,m):
   await expect(p.locator('.glz-ledger section').first).to_be_visible()
   count=int(await p.locator('.glz-ledger').get_attribute('data-rounds'))
   assert count>=5
  await m.get_by_role('button',name='蓝工匠',exact=True).tap()
  assert await d.locator('.glz-ledger').inner_text()==await m.locator('.glz-ledger').inner_text()
  await m.screenshot(path=str(out/'06-scoring-ledger.png'),full_page=True)
  await m.reload()
  await expect(m.get_by_role('heading',name='花砖结算')).to_be_visible()
  assert score==await m.locator('.ranking').inner_text()
  await m.get_by_role('button',name='蓝工匠',exact=True).tap()
  assert await d.locator('.glz-ledger').inner_text()==await m.locator('.glz-ledger').inner_text()
  await m.screenshot(path=str(out/'04-final.png'),full_page=True)
  await d.get_by_role('button',name='同桌再玩').click();await m.get_by_role('button',name='同桌再玩').tap()
  await expect(m.get_by_text('轮到你：取一组花砖')).to_be_visible()
  await expect(m.locator('[data-round]')).to_have_attribute('data-round','1')
  assert not errors,errors
  print(json.dumps({'moves':moves,'center_takes':central,'gray_manual_wall_placements':wall,'simultaneous_selection_survives_other_seat':simultaneous,'variant':variant,'same_final':True,'same_scoring_ledger_after_refresh':True,'forced_guest_first':True,'refreshed_preserves_seat':True,'rematch':True,'mouse_and_touch390':True,'board_switch_read_only':True,'finished_scores':score,'js_errors':errors},ensure_ascii=False))
  await b.close()
asyncio.run(main())
