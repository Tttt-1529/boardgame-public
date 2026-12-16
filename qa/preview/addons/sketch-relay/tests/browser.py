"""Actual mouse/touch strokes and room commands, with synthetic original captions."""
import argparse,asyncio,json,os
from pathlib import Path
from playwright.async_api import async_playwright,expect

cli=argparse.ArgumentParser()
cli.add_argument('origin');cli.add_argument('proof',type=Path)
args=cli.parse_args()
base=args.origin.rstrip('/')
assert base.startswith('http://127.0.0.1:')
args.proof.mkdir(parents=True,exist_ok=True)
names=['灰鸽','釉叶','白门']
seeds=['星图上迷路的咖啡杯','戴雨靴的青豆','纸船穿过厨房窗']
guesses=['月亮忘了戴帽子','一把弯曲的伞','圆点追着铁路走']

async def coords(page,shape):
 canvas=page.locator('#canvas')
 await canvas.scroll_into_view_if_needed()
 area=await canvas.bounding_box()
 return [(area['x']+area['width']*x,area['y']+area['height']*y) for x,y in shape]
async def mouse(page,points):
 p=await coords(page,points)
 await page.mouse.move(*p[0]);await page.mouse.down()
 for xy in p[1:]:await page.mouse.move(*xy,steps=3)
 await page.mouse.up()
async def touching(page,points,hold=None):
 p=await coords(page,points);client=await page.context.new_cdp_session(page)
 def case(xy):return {'touchPoints':[{'x':xy[0],'y':xy[1]}]}
 await client.send('Input.dispatchTouchEvent',{'type':'touchStart',**case(p[0])})
 for i,xy in enumerate(p[1:]):
  await client.send('Input.dispatchTouchEvent',{'type':'touchMove',**case(xy)})
  if i==0 and hold:await hold()
 await client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 await client.detach()

async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],args=['--no-sandbox','--disable-dev-shm-usage'])
  contexts=[await browser.new_context(viewport={'width':1280,'height':900}),
     await browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce'),
     await browser.new_context(viewport={'width':1000,'height':820})]
  errors=[];outside=[];writes=[0,0,0]
  async def fresh(i):
   page=await contexts[i].new_page();page.set_default_timeout(12000)
   page.on('pageerror',lambda e:errors.append(str(e)))
   def requests(r):
    if not r.url.startswith(base+'/'):outside.append(r.url)
    if r.method=='POST' and r.url.endswith('/act'):writes[i]+=1
   page.on('request',requests)
   return page
  seats=[await fresh(i) for i in range(3)]
  async def click(i,locator):
   if i==1:await locator.tap()
   else:await locator.click()
  for page in seats:
   await page.goto(base+'/')
   await expect(page.get_by_role('heading',name='回声画册')).to_be_visible()
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  await seats[0].locator('#create input').fill(names[0])
  await seats[0].get_by_role('button',name='建房',exact=True).click()
  key=await seats[0].locator('#room-code').inner_text()
  for i in [1,2]:
   await seats[i].locator('#join [name=code]').fill(key)
   await seats[i].locator('#join [name=name]').fill(names[i])
   await click(i,seats[i].get_by_role('button',name='加入',exact=True))
   await click(i,seats[i].get_by_role('button',name='准备',exact=True))
  await seats[0].get_by_role('button',name='开局',exact=True).click()

  async def step(n,phase='writing'):
   for page in seats:
    await expect(page.locator('#match')).to_have_attribute('data-phase',phase)
    await expect(page.locator('#match')).to_have_attribute('data-step',str(n))
  await step(0)
  for i,page in enumerate(seats):
   await page.locator('#caption').fill(seeds[i])
  await click(0,seats[0].get_by_role('button',name='传文字',exact=True))
  await expect(seats[1].locator('#progress-count')).to_have_text('1 / 3 席已交页')
  await expect(seats[1].locator('#caption')).to_have_value(seeds[1])
  for i in [1,2]:await click(i,seats[i].get_by_role('button',name='传文字',exact=True))
  await step(1)
  for i,page in enumerate(seats):
   await expect(page.locator('.clue-caption')).to_have_text(seeds[i-1])
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  await mouse(seats[0],[(.19,.28),(.48,.57),(.73,.34),(.80,.72)])
  async def other_finishes():
   await click(0,seats[0].get_by_role('button',name='传画',exact=True))
   await expect(seats[1].locator('#progress-count')).to_have_text('1 / 3 席已交页')
  await touching(seats[1],[(.2,.58),(.33,.24),(.62,.44),(.78,.79)],other_finishes)
  await expect(seats[1].locator('#ink-count')).to_have_text('1 / 28 笔')
  await touching(seats[1],[(.28,.77),(.42,.70),(.52,.73)])
  await expect(seats[1].locator('#ink-count')).to_have_text('2 / 28 笔')
  await click(1,seats[1].get_by_role('button',name='撤一笔',exact=True))
  await expect(seats[1].locator('#ink-count')).to_have_text('1 / 28 笔')
  assert await seats[1].locator('#canvas').evaluate(
    '(c)=>c.getContext("2d").getImageData(0,0,900,560).data.some((v,i)=>i%4===3&&v>0)')
  await seats[1].screenshot(path=str(args.proof/'01-drawing-touch390.png'),full_page=True)
  await seats[0].close()
  seats[0]=await fresh(0)
  await seats[0].goto(base+'/?room='+key)
  await expect(seats[0].get_by_role('heading',name='恢复本机席位')).to_be_visible()
  route=base+'/api/sketch-relay/rooms/'+key
  async def temporary(r):
   await r.fulfill(status=404,content_type='application/json',body='{"error":"not-found"}')
  await seats[0].route(route,temporary)
  await click(0,seats[0].get_by_role('button',name='恢复',exact=True))
  await expect(seats[0].locator('#notice')).to_contain_text('席位仍在')
  await seats[0].unroute(route,temporary)
  await click(0,seats[0].get_by_role('button',name='恢复',exact=True))
  await expect(seats[0].get_by_text('已经传给下一位',exact=False)).to_be_visible()
  await click(1,seats[1].get_by_role('button',name='传画',exact=True))
  await mouse(seats[2],[(.20,.60),(.33,.34),(.65,.35),(.82,.66)])
  await click(2,seats[2].get_by_role('button',name='传画',exact=True))
  await step(2)
  for page in seats:
   await expect(page.locator('.clue svg')).to_have_count(1)
   visible=await page.locator('main').inner_text()
   assert not any(s in visible for s in seeds)
  for i,page in enumerate(seats):
   await page.locator('#caption').fill(guesses[i])
   await click(i,page.get_by_role('button',name='传文字',exact=True))
  await step(3,'gallery')
  for i in range(3):
   await click(i,seats[i].get_by_role('button',name=names[0]+'的册子',exact=True))
   await expect(seats[i].locator('#book-pages li')).to_have_count(3)
   await expect(seats[i].locator('#book-pages')).to_contain_text(seeds[0])
   await expect(seats[i].locator('#book-pages')).to_contain_text(guesses[2])
  await seats[0].screenshot(path=str(args.proof/'02-relay-desktop.png'),full_page=True)
  for i,target in enumerate([1,2,1]):
   await click(i,seats[i].get_by_role('button',name=names[target]+'的册子',exact=True))
   await click(i,seats[i].get_by_role('button',name='给这本盖章',exact=True))
  await step(3,'finished')
  result=await seats[0].locator('#scores').inner_text()
  assert '2 枚星章' in result and '1 枚星章' in result
  for page in seats:
   assert result==await page.locator('#scores').inner_text()
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  await seats[1].screenshot(path=str(args.proof/'03-gallery-result390.png'),full_page=True)
  for i in range(3):await click(i,seats[i].get_by_role('button',name='再开一本',exact=True))
  await step(0)
  for page in seats:await expect(page.locator('#match')).to_have_attribute('data-match','2')
  # Two windows in one profile can each create a separate table without overwriting the saved key.
  x,y=await contexts[0].new_page(),await contexts[0].new_page()
  async def another(page,title):
   await page.goto(base+'/')
   await page.locator('#create input').fill(title)
   await page.get_by_role('button',name='建房',exact=True).click()
   return await page.locator('#room-code').inner_text()
  keyx,keyy=await asyncio.gather(another(x,'册子甲'),another(y,'册子乙'))
  assert keyx!=keyy and keyx!=key and keyy!=key
  for page,total in ((x,keyx),(y,keyy)):
   await page.reload()
   await expect(page.locator('#room-code')).to_have_text(total)
   await page.close()
  p=await contexts[0].new_page();await p.goto(base+'/')
  for total in (keyx,keyy,key):
   await expect(p.locator('[data-op="resume:'+total+'"]')).to_be_visible()
  assert writes==[4,4,4] and not errors and not outside,(writes,errors,outside)
  result={'threeSeats':True,'desktopAnd390':True,'threeRawPOSTsOfEachPage':True,
    'validDrawingViaActualPointer':True,'touchDraftSurvivedPeerSubmitMidStroke':True,
    'noDuplicatePost':writes,'handoffOnlyPreviousArtifact':True,'coldResumeAfterTemporary404':True,'separateRememberedRoomsInSameProfile':True,
    'sharedGalleryAndTally':[0,2,1],'newMatchSameRoom':True,'external':len(outside),'pageErrors':len(errors)}
  print(json.dumps(result));(args.proof/'browser.json').write_text(json.dumps(result)+'\n')
  await browser.close()

asyncio.run(main())
