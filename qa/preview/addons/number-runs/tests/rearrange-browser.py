"""Comparable real-room staged rearrangement; all changes through normal UI."""
import asyncio,json,os,sys
from pathlib import Path
from playwright.async_api import async_playwright,expect

async def move(page, source, target, touch):
 await source.scroll_into_view_if_needed()
 await target.scroll_into_view_if_needed()
 a=await source.bounding_box(); b=await target.bounding_box()
 x,y=a['x']+a['width']/2,a['y']+a['height']/2
 destx,desty=b['x']+b['width']/2,b['y']+b['height']/2
 if touch:
  session=await page.context.new_cdp_session(page)
  await session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  for i in range(1,13):
   await session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(destx-x)*i/12,'y':y+(desty-y)*i/12}]})
  await session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 else:
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(destx,desty,steps=12)
  await page.mouse.up()

async def main():
 base=sys.argv[1]; dest=Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
 reports=[]
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],args=['--no-sandbox','--disable-dev-shm-usage'])
  for want_touch in [False,True]:
   d=await (await b.new_context(viewport={'width':1320,'height':930})).new_page()
   m=await (await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')).new_page()
   faults=[]
   for p in (d,m):p.on('pageerror',lambda e:faults.append(str(e)));await p.goto(base+'/')
   # The fixture server is restarted with the same seed for each input method.
   # Host the desktop case from the opposite device, so the target input is always the first turn.
   host,other=(m,d) if want_touch else (d,m)
   touch_click=lambda p,s:p.locator(s).tap() if p is m else p.locator(s).click()
   await host.locator('#create input').fill('工台')
   await touch_click(host,'#create button')
   code=await host.locator('#room-code').inner_text()
   await other.locator('#join [name=code]').fill(code);await other.locator('#join [name=name]').fill('看台')
   await touch_click(other,'#join button');await touch_click(other,'[data-op="ready"]')
   await touch_click(host,'[data-op="start"]')
   await expect(host.locator('#match')).to_have_attribute('data-turns','0')
   active=host if await host.get_by_role('heading',name='轮到你').is_visible() else other
   if (active is m)!=want_touch:
    await d.context.close();await m.context.close()
    # Room seed may change first seat; retry this case separately via fixed first selection in fixture.
    raise AssertionError('wrong fixture first seat')
   # This room starts with 3, 4, wild, 6, 7, 8 in one row and a fresh four-tile rack.
   for id in (44,104,48):await touch_click(active,f'[data-op="tile:{id}"]')
   await touch_click(active,'[data-op="new"]')
   for id in (10,12,14):await touch_click(active,f'[data-op="tile:{id}"]')
   await touch_click(active,'[data-op="new"]')
   await expect(active.locator('.row.needs')).to_have_count(1)
   await move(active,active.locator('[data-op="tile:8"]'),active.locator('[data-drop="0"]'),want_touch)
   await expect(active.get_by_role('button',name='确认出牌')).to_be_enabled()
   await active.screenshot(path=str(dest/('touch-rearrange.png' if want_touch else 'desktop-rearrange.png')),full_page=True)
   await touch_click(active,'[data-op="submit"]')
   for p in (d,m):
    await expect(p.locator('#match')).to_have_attribute('data-turns','1')
    await expect(p.locator('#groups article')).to_have_count(3)
   await expect(active.locator('#rack-total')).to_have_text('1')
   assert await d.locator('#groups').inner_text()==await m.locator('#groups').inner_text()
   assert not faults,faults
   reports.append({'touch390':want_touch,'threeLegalGroups':True,'privateHandAfterPlay':1,'peerSynced':True})
   await d.context.close();await m.context.close()
  print(json.dumps(reports));await b.close()

asyncio.run(main())
