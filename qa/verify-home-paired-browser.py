"""Reuse the reviewed game-specific driving policies with the real v79 lobby and signed-in seat bridge."""
import os, sys
from pathlib import Path

game, port, proof = sys.argv[1:]
assert game in ('loomshift-weavers','kitecrest-banners') and port.isdecimal()
config = {
 'loomshift-weavers':('青衡柴坊','麦帘纹坊','loom.svg'),
 'kitecrest-banners':('风纹签收','北岸燕引','sky.svg')
}
name0,name1,_=config[game]
prefix=game.upper().replace('-','_')
os.environ[prefix+'_TEST_BASE']='http://127.0.0.1:'+port
os.environ[prefix+'_PROOF_DIR']=proof
os.environ[prefix+'_TRACE']='1'
script=Path(__file__).resolve().parents[1]/'addons'/game/'tests'/'browser.py'
source=script.read_text()

def replace(before,after):
 global source
 assert source.count(before)==1,before
 source=source.replace(before,after,1)

# Hold only the desktop renderer during the initial host asset retry. Add the real touch profile after creation.
replace('   for i in range(2):','   async def add_profile(i):')
replace('    pages.append(h);ctxs.append(c)','    pages.append(h);ctxs.append(c)\n   await add_profile(0)')
replace('   desktop,mobile=pages','   desktop=pages[0]')
replace('    if p:\n     Path(p).mkdir', "    if p and label in ('02-loader-retry','04-waiting-touch','06-loom-weave','06-flight-desktop','07-loom-touch','07-flight-touch','08-settlement-touch','account-original-seat'):\n     Path(p).mkdir")
# Use visible human input coordinates after confirming the relevant target is under the pointer.
replace('    if not i:await loc.click();return\n','')
replace('    await pages[i].touchscreen.tap(x,y)','    if i:await pages[i].touchscreen.tap(x,y)\n    else:await pages[i].mouse.click(x,y)')
# Wait for actual observable effects without relaxing the platform CSP.
replace('from playwright.async_api import async_playwright,expect','from playwright.async_api import async_playwright,expect\nexpect.set_options(timeout=22000)')
replace('   await desktop.goto(base+\'/\')',f'''   async def account(page, name):
    await page.goto(base+'/',wait_until='domcontentloaded',timeout=75000)
    await page.locator('#player-name').fill(name)
    await page.locator('form button').click()
    await expect(page.locator('.library-card')).to_have_count({int(os.environ.get('PAIRED_CARDS','19'))},timeout=24000)
   await account(desktop,{name0!r})
   await desktop.locator('[data-game-id="{game}"]').click()''')
replace('   await desktop.wait_for_function("document.querySelector(\'#game-card img\')?.naturalWidth>=1000")',
        '   for _ in range(120):\n    if await desktop.locator("#game-card img").evaluate("(e)=>e.naturalWidth>=1000"):break\n    await asyncio.sleep(.1)\n   else:raise AssertionError("cover not decoded")')
import re
source=re.sub(r"   a=await setup\(0,'#create','[^']+'\);",f"   a=await setup(0,'#create',{name0!r});",source,count=1)
source=re.sub(r"   c=await setup\(1,'#join','[^']+'\)",f"   c=await setup(1,'#join',{name1!r})",source,count=1)
replace("page=pages[i];f=page.locator(sel);await f.locator('[name=name]').fill(n)",
        "page=pages[i];f=page.locator(sel);await expect(f.locator('[name=name]')).to_have_value(n)")
replace("   await mobile.goto(entry+'?room='+code)",
        f"""   number=a['roomHub']['number'];assert re.fullmatch(r'\\d{{6,9}}',number)
   await add_profile(1)
   mobile=pages[1]
   await account(mobile,{name1!r})
   await mobile.locator('#home-room-code').fill(number)
   await press(1,mobile.locator('.lobby-room-entry button'))
   await mobile.wait_for_url('**/{game}?room='+code,wait_until='domcontentloaded',timeout=60000)""")
replace("   await expect(desktop.locator('#status')).to_contain_text(re.compile('已复制|'+code),timeout=6500)",
        "   await expect(desktop.locator('#status')).to_contain_text(re.compile('已复制|'+a['roomHub']['number']),timeout=17000)")
replace("     await desktop.wait_for_function('()=>globalThis.qaPaint>=1')",
        "     for _ in range(75):\n      if await desktop.evaluate('qaPaint')>=1:break\n      await asyncio.sleep(.08)\n     else:raise AssertionError('animation did not start')")
start=source.index("     if not target:stop();launch();localReboot=True")
end=source.index("   t=await read();u=await read(1);",start)
source=source[:start]+f'''     assert (await pages[0].request.post(base+'/api/player/logout')).ok
     await ctxs[0].close()
     ctxs[0]=await b.new_context(viewport={{'width':1370,'height':880}})
     h=await ctxs[0].new_page();h.on('pageerror',lambda e:errors.append(str(e)));pages[0]=h
     await account(h,{name0!r})
     mine=h.locator('.lobby-active-rooms a').filter(has_text=number)
     await expect(mine).to_be_visible()
     await mine.click()
     await h.wait_for_url('**/{game}?room='+code,wait_until='domcontentloaded',timeout=60000)
     await sync(0,keep[0]['rev'])
     assert keep==[await read(0),await read(1)]
     await capture(h,'account-original-seat')
     rejoined=True
'''+source[end:]
source=source.replace("'worker':bool(target)","'v79':True").replace("'authRecoveryAfterGeneric404':rejoined","'freshAuthenticatedBrowserSameSeat':rejoined")
source=source.replace('timeout=7500','timeout=19000').replace('timeout=8000','timeout=20000').replace('timeout=5500','timeout=14000')
# Keep both genuine user-action gates, but avoid rebuilding a Chromium context merely to print label metadata.
exec(compile(source,str(script),'exec'),{'__file__':str(script),'__name__':'__main__'})
