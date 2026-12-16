"""Local Playwright regression; never run against a published site."""
import asyncio, json, os, socket, subprocess, tempfile
from pathlib import Path
from playwright.async_api import async_playwright, expect

root=Path(__file__).resolve().parent.parent
slug='tideglass'
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
url=f'http://127.0.0.1:{port}'
create=url+f'/api/{slug}/rooms'
root_url=url+f'/{slug}/'
with tempfile.TemporaryDirectory(prefix=slug+'-tabs-') as state:
 server=subprocess.Popen(['node',f'server/{slug}-local.mjs',str(port)],cwd=root,
     env={**os.environ,'TIDEGLASS_STATE_DIR':state},stdout=subprocess.PIPE,text=True)
 assert root_url in server.stdout.readline()
 async def check():
  async with async_playwright() as p:
   browser=await p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],args=['--no-sandbox'])
   ctx=await browser.new_context();tabs=[await ctx.new_page() for _ in range(6)]
   for tab in tabs:await tab.goto(root_url)
   seen=[]
   async def host(i):
    q=tabs[i]
    async with q.expect_response(lambda r:r.url==create and r.request.method=='POST') as waiter:
     await q.locator('#create button').click()
    r=await waiter.value;assert r.ok
    v=await r.json();seen.append(v['code']);return v
   async def same(tab,code):await expect(tab.locator('#waiting .room-code')).to_have_text(code)
   async def typing(i):await tabs[i].locator('#create [name=name]').fill('测试同机'+str(i))
   await typing(1);await typing(0)
   first=await host(0);a=first['code'];await same(tabs[0],a)
   await expect(tabs[1].locator('#create [name=name]')).to_have_value('测试同机1')
   second=await host(1);b=second['code'];assert a!=b
   await tabs[0].reload();await same(tabs[0],a)
   await tabs[1].reload();await same(tabs[1],b)
   await tabs[0].locator('#exit').click()
   await expect(tabs[0].locator('[data-local-code]')).to_have_count(2)
   await tabs[0].locator(f'[data-resume="{a}"]').click();await same(tabs[0],a)
   rejected=[]
   async def fail_once(route):
    if route.request.method=='GET' and not rejected:
     rejected.append(404)
     await route.fulfill(status=404,content_type='application/json',body='{"error":"Temporary generic error"}')
    else:await route.continue_()
   await tabs[0].route(create+'/'+a,fail_once)
   await tabs[0].reload();await same(tabs[0],a)
   assert rejected==[404]
   await tabs[0].close()
   restored=await ctx.new_page();await restored.goto(root_url)
   await expect(restored.locator('#waiting')).to_be_visible()
   await restored.locator('#exit').click();await expect(restored.locator('[data-local-code]')).to_have_count(2)
   await restored.locator(f'[data-resume="{a}"]').click();await same(restored,a)
   migrated=await browser.new_context()
   old={'current':b,'rooms':[{'code':r['code'],'token':r['token']} for r in (second,first)]}
   await migrated.add_init_script("localStorage.setItem("+json.dumps(slug+'/v1')+","+json.dumps(json.dumps(old))+");")
   existing=await migrated.new_page();await existing.goto(root_url)
   await same(existing,b)
   await existing.locator('#exit').click();await expect(existing.locator('[data-local-code]')).to_have_count(2)
   await existing.locator(f'[data-resume="{a}"]').click();await same(existing,a)
   await migrated.close()
   await typing(2);await host(2);await typing(3);await host(3)
   for i in (4,5):await typing(i);await expect(tabs[i].locator('[data-local-code]')).to_have_count(4)
   posts=[]
   async def delayed(q):
    if q.request.method!='POST':await q.continue_();return
    posts.append(True);await asyncio.sleep(.35);await q.continue_()
   for i in (4,5):await tabs[i].route(create,delayed)
   await asyncio.gather(*(tabs[i].locator('#create button').click() for i in (4,5)))
   winner=[]
   for _ in range(80):
    winner=[i for i in (4,5) if await tabs[i].locator('#waiting').count()]
    if len(winner)==1 and len(posts)==1:break
    await asyncio.sleep(.05)
   assert len(winner)==len(posts)==1
   blocked=tabs[9-winner[0]]
   await expect(blocked.locator('[data-local-code]')).to_have_count(5)
   await expect(blocked.locator('#create button')).to_be_disabled()
   blocked.once('dialog',lambda d:d.accept())
   await blocked.locator(f'[data-forget="{a}"]').click()
   await expect(blocked.locator('[data-local-code]')).to_have_count(4)
   await expect(blocked.locator('#create button')).to_be_enabled()
   await expect(blocked.locator(f'[data-resume="{b}"]')).to_have_count(1)
   await same(tabs[1],b)
   print(json.dumps({'game':slug,'normalTwoTabsNoOverwrite':True,'reloadKeepsEachRoom':True,'legacyTwoSeatsMigrated':True,'generic404Preserved':True,'exitAndCloseRecovery':True,'fiveSeatLimitOneConcurrentRequest':True,'forgetOnlyOne':True}))
   await browser.close()
 try:asyncio.run(check())
 finally:
  if server.poll() is None:server.terminate();server.wait(timeout=8)
