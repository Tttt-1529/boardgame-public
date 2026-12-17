"""Real V79 entry and interaction against a disposable, already running 18-game local build."""
import json, os, re, subprocess, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base, proof = sys.argv[1:]
url = urlsplit(base)
assert url.scheme == 'http' and url.hostname in ('127.0.0.1','localhost','::1') and url.port
proof = Path(proof)
proof.mkdir(parents=True, exist_ok=True)
root = Path(__file__).resolve().parents[1] / 'addons/lantern-relay'
expect.set_options(timeout=22000)
names = ['灯信实测主', '灯信实测客']
program = """import {browserAction} from './tests/pilot.mjs'; import{createInterface}from'node:readline'; for await(const line of createInterface({input:process.stdin})) console.log(JSON.stringify(browserAction(...JSON.parse(line))));"""

with sync_playwright() as p:
 b = p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],args=['--no-sandbox','--disable-gpu','--disable-background-networking','--disable-dev-shm-usage','--renderer-process-limit=2'])
 pages,contexts,errors=[],[],[]
 def login(i):
  context=b.new_context(viewport={'width':390 if i else 1320,'height':870},is_mobile=bool(i),has_touch=bool(i))
  page=context.new_page()
  page.on('pageerror',lambda error:errors.append(str(error)))
  page.add_init_script("window.qaBeacons=0;document.addEventListener('animationstart',e=>{if(e.animationName==='beacon'&&e.target.matches('.tile.selected'))window.qaBeacons++;});")
  page.goto(base+'/',wait_until='domcontentloaded')
  page.locator('#player-name').fill(names[i])
  page.locator('form button').click()
  expect(page.locator('.library-card')).to_have_count(18)
  return page,context
 for i in range(2):
  page,context=login(i)
  pages.append(page);contexts.append(context)
 h,m=pages
 def press(i,loc):
  pages[i].bring_to_front()
  return loc.tap(timeout=18000) if i else loc.click(timeout=18000)
 def before_resources(route):
  route.fulfill(status=503,body='test theme outage')
 h.route('**/lantern-relay/engine.mjs',before_resources,times=1)
 expect(h.locator('[data-game-id="mistbanks"]')).to_have_count(1)
 h.locator('.lobby-search input').fill('Fogbound')
 assert h.locator('.library-card').count()==1
 h.locator('[data-game-id="lantern-relay"]').click()
 expect(h.get_by_role('button',name='重试加载')).to_be_visible()
 assert h.locator('#create').count()==0
 h.screenshot(path=str(proof/'01-theme-503.png'))
 h.get_by_role('button',name='重试加载').click()
 expect(h.locator('#create')).to_be_visible()
 def enter(i, form):
  page=pages[i]
  form=page.locator(form)
  expect(form.locator('[name=name]')).to_have_value(names[i])
  with page.expect_response(lambda res: '/api/lantern-relay/rooms' in res.url and res.request.method=='POST') as event:
   press(i,form.locator('button'))
  res=event.value
  assert res.ok,res.status
  return res.json()
 a=enter(0,'#create')
 number,code=a['roomHub']['number'],a['code']
 expect(h.locator('#waiting [data-seat="1"]')).to_contain_text('待加入')
 m.locator('#home-room-code').fill(number)
 press(1,m.locator('.lobby-room-entry button'))
 expect(m.locator('#join [name=code]')).to_have_value(code)
 guest=enter(1,'#join')
 expect(m.locator('#waiting .code')).to_have_text(number)
 m.screenshot(path=str(proof/'02-waiting-390.png'))
 tokens=[a['token'],guest['token']]
 def read(i):
  response=pages[i].request.get(base+'/api/lantern-relay/rooms/'+code,headers={'Authorization':'Bearer '+tokens[i]})
  assert response.ok,response.status
  result=response.json();response.dispose()
  return result
 def click_state(i,state):
  press(i,pages[i].locator('[data-room="'+state+'"]'))
 def rev(i,want):
  expect(pages[i].locator('#table')).to_have_attribute('data-rev',str(want))
 click_state(1,'ready')
 expect(h.locator('[data-room=start]')).not_to_be_disabled()
 click_state(0,'start')
 picker=subprocess.Popen(['node','--input-type=module','-e',program],cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
 kinds={};real_motion=False;fresh_login=False
 try:
  for turn in range(90):
   vv=[read(0),read(1)]
   v=vv[0]
   if v['game']['phase']=='finished':break
   i=v['game']['active'];v=vv[i];rev(i,v['rev']);page=pages[i]
   assert all('s' not in c and 'n' not in c for c in v['game']['hands'][i])
   assert all('s' in c and 'n' in c for c in v['game']['hands'][1-i])
   assert 'deck' not in v['game']
   assert page.locator('[data-own][data-motif],[data-own][data-rank]').count()==0
   picker.stdin.write(json.dumps([x['game'] for x in vv])+'\n');picker.stdin.flush()
   choice=json.loads(picker.stdout.readline())
   action=choice['a'];kind=action['kind']
   if 'id' in action:press(i,page.locator(f'[data-own="{action["id"]}"]'))
   selection=page.locator(f'[data-review="{choice["index"]}"]')
   before_pulse=page.evaluate('window.qaBeacons')
   press(i,selection)
   expect(page.locator('.review')).to_be_visible()
   if turn==0:
    assert kind=='hint' and page.locator('[data-partner].selected').count()>0
    page.wait_for_function('(previous)=>window.qaBeacons>previous',arg=before_pulse)
    real_motion=True
    assert real_motion and read(i)['rev']==v['rev']
    press(i,page.locator('[data-cancel]'))
    expect(page.locator('.review')).to_have_count(0)
    assert read(i)['rev']==v['rev']
    press(i,selection)
   press(i,page.locator('[data-confirm]'))
   expected=v['rev']+1
   rev(i,expected)
   kinds[kind]=kinds.get(kind,0)+1
   if turn==0:
    rev(1-i,expected)
    other=read(1-i)['game']
    assert any(len(c['motifs'])<4 or len(c['steps'])<4 for c in other['hands'][1-i])
    pages[1].screenshot(path=str(proof/'03-hidden-hand-390.png'))
   if turn==2:
    retained=read(0)
    assert pages[0].request.post(base+'/api/player/logout').ok
    contexts[0].close()
    pages[0],contexts[0]=login(0)
    mine=pages[0].locator('.lobby-active-rooms a').filter(has_text=number)
    expect(mine).to_be_visible()
    mine.click()
    rev(0,retained['rev'])
    assert read(0)==retained
    fresh_login=True
  v,w=read(0),read(1)
  assert v['game']['phase']=='finished' and v['game']['result']==w['game']['result']
  assert fresh_login and real_motion and not errors,errors
  for i,page in enumerate(pages):
   rev(i,v['rev']);expect(page.locator('.finish h2')).to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  pages[1].screenshot(path=str(proof/'04-result-390.png'))
  click_state(0,'again');rev(1,v['rev']+1);click_state(1,'again')
  for page in pages:expect(page.locator('#table')).to_have_attribute('data-match','2')
  assert read(0)['game']['first']==1
  print(json.dumps({'originalLobby18':True,'resource503Retry':True,'desktopAnd390Touch':True,'numericLobbyJoin':True,'freshBrowserSameSeat':fresh_login,'visualMotion':real_motion,'privateSeatProjection':True,'realActions':kinds,'result':v['game']['result'],'rematch':True,'originalAudioPresent':False},ensure_ascii=False))
 finally:
  picker.terminate();picker.wait(timeout=8);b.close()
