"""Actual local entry, three independent Chromium seats, one 390px touch screen."""
import argparse
import itertools
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser()
parser.add_argument('--chromium')
parser.add_argument('--output', required=True)
opts = parser.parse_args()
output = Path(opts.output).resolve()
output.mkdir(parents=True, exist_ok=True)
cwd = Path(__file__).resolve().parents[1]


def solve(ids, clues):
    def check(p, text):
        positions = {token: n+1 for n, token in enumerate(p)}
        if m := re.fullmatch(r'(\S+) 不在 (\d+) 号柜。', text):
            return positions[m[1]] != int(m[2])
        if m := re.fullmatch(r'(\S+) 在 (\S+) 的左边（不一定相邻）。', text):
            return positions[m[1]] < positions[m[2]]
        if m := re.fullmatch(r'(\S+) 和 (\S+) 相邻。', text):
            return abs(positions[m[1]]-positions[m[2]]) == 1
        if m := re.fullmatch(r'(\S+) 和 (\S+) 之间恰有一个柜。', text):
            return abs(positions[m[1]]-positions[m[2]]) == 2
        if m := re.fullmatch(r'(\S+) 紧靠 (\S+) 的右边。', text):
            return positions[m[1]] == positions[m[2]]+1
        raise ValueError(text)
    solutions = [p for p in itertools.permutations(ids) if all(check(p, c) for c in clues)]
    assert len(solutions) == 1
    return solutions[0]


def start(dirpath, port=0):
    p = subprocess.Popen(['node', 'server.mjs', str(port)], cwd=cwd,
                         env={**os.environ, 'HARBOR_CLUES_STATE_DIR': dirpath},
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    url = p.stdout.readline().strip()
    if not url.startswith('http://127.0.0.1:'):
        raise RuntimeError(p.communicate(timeout=5))
    return p, url


def stop(p):
    if p.poll() is None:
        p.terminate()
        p.wait(timeout=4)


errors, posts, outsiders = [], [], []
with tempfile.TemporaryDirectory(prefix='lighthouse-ui-') as state, sync_playwright() as pw:
    server, url = start(state)
    port = urlparse(url).port
    browser = pw.chromium.launch(headless=True, executable_path=opts.chromium, args=['--no-sandbox'])
    try:
        options = [{'viewport': {'width': 1260, 'height': 880}},
                   {'viewport': {'width': 390, 'height': 844}, 'is_mobile': True, 'has_touch': True, 'device_scale_factor': 1},
                   {'viewport': {'width': 960, 'height': 820}, 'reduced_motion': 'reduce'}]
        contexts = [browser.new_context(**spec) for spec in options]

        def open_page(context):
            p = context.new_page()
            p.on('pageerror', lambda err: errors.append(str(err)))
            p.on('request', lambda req: outsiders.append(req.url) if not req.url.startswith(url) else None)
            p.on('response', lambda res: posts.append([res.url.rsplit('/', 1)[-1], res.status])
                 if res.request.method == 'POST' else None)
            p.add_init_script("""window.localNotes=0; const proto=OscillatorNode.prototype, orig=proto.start;
                proto.start=function(...a){window.localNotes++;return orig.apply(this,a)};""")
            return p

        p = [open_page(ctx) for ctx in contexts]
        def actuate(page, locator):
            if page.context == contexts[1]:
                locator.tap()
            else:
                locator.click()

        p[0].route('**/cover.svg', lambda route: route.abort())
        p[0].goto(url)
        expect(p[0].get_by_role('heading', name='灯塔失物簿')).to_be_visible()
        p[0].get_by_role('button',name='打开案簿').click()
        expect(p[0].get_by_text('封面加载失败，尚未打开房间入口。')).to_be_visible()
        expect(p[0].get_by_role('button',name='创建房间')).to_be_hidden()
        p[0].unroute('**/cover.svg')
        p[0].get_by_role('button',name='重新加载案簿').click()
        expect(p[0].get_by_role('heading',name='领一本案簿')).to_be_visible()
        p[0].get_by_role('button',name='回封面').click()
        p[0].screenshot(path=str(output/'desktop-cover.png'), full_page=True)
        p[0].get_by_role('button',name='打开案簿').click()
        for page in p[1:]:
            page.goto(url)
            expect(page.locator('#cover')).to_be_visible()
            actuate(page,page.get_by_role('button',name='打开案簿'))
            expect(page.get_by_role('heading',name='领一本案簿')).to_be_visible()
        host=p[0].locator('#newroom')
        host.get_by_label('你的昵称').fill('岬角馆长')
        host.get_by_label('席位人数').select_option('3')
        host.get_by_label('案簿难度').select_option('fog')
        host.get_by_role('button',name='创建房间').click()
        expect(p[0].get_by_role('heading',name='好友待命室')).to_be_visible()
        p[0].get_by_role('button',name='复制邀请码').click()
        room=re.search(r'[A-Z2-9]{6}',p[0].locator('#desk .section-main .type').inner_text()).group(0)
        expect(p[0].locator('#notice')).to_contain_text(room)
        for i,page in enumerate(p[1:],1):
            f=page.locator('#joinroom')
            f.get_by_label('你的昵称').fill('物主甲' if i==1 else '轮值乙')
            f.get_by_label('六位邀请码').fill(room.lower())
            actuate(page,f.get_by_role('button',name='加入房间'))
            expect(page.get_by_role('heading',name='好友待命室')).to_be_visible()
        expect(p[0].get_by_role('button',name='开启调查')).to_be_disabled()
        for page in p[1:]:
            actuate(page,page.get_by_role('button',name='准备',exact=True))
            expect(page.get_by_role('button',name='取消准备')).to_be_enabled()
        p[0].get_by_role('button',name='开启调查').click()
        for page in p:expect(page.get_by_role('heading',name='案簿 1')).to_be_visible()
        for page in p:
            assert page.locator('.evidence li.private').count()>=1
            expect(page.get_by_text('暂未贴证；有些同伴拿到了关键的相对位置。')).to_be_visible()
            expect(page.get_by_role('button',name='核对无误 · 封缄')).to_be_disabled()
        priv=[page.locator('.evidence li.private b').all_text_contents() for page in p]
        assert len(set(itertools.chain.from_iterable(priv)))==sum(map(len,priv))
        actuate(p[1],p[1].get_by_role('button',name='音效：关'))
        expect(p[1].get_by_role('button',name='音效：开')).to_have_attribute('aria-pressed','true')
        for page in p:
            for clue in page.locator('button[data-which=pin]').all():
                # Query the first remaining clue afresh; the accepted update removes its button.
                first=page.locator('button[data-which=pin]').first
                n=page.locator('button[data-which=pin]').count()
                with page.expect_response(lambda r:r.request.method=='POST' and r.url.endswith('/act')) as reply:
                    actuate(page,first)
                assert reply.value.status==200
                expect(page.locator('button[data-which=pin]')).to_have_count(n-1)
        expected=sum(map(len,priv))
        for page in p:
            expect(page.locator('.evidence li:not(.private)')).to_have_count(expected)
        clues=p[0].locator('.evidence li:not(.private) b').all_text_contents()
        ids=p[0].locator('.tray .item-name').all_text_contents()
        solution=solve(ids,clues)
        notes=p[1].evaluate('window.localNotes')
        assert notes>0 and p[0].evaluate('window.localNotes')==0
        assert p[2].evaluate("parseFloat(getComputedStyle(document.querySelector('.slots button')).transitionDuration)")<.01

        def assign(target):
            for i,wanted in enumerate(target):
                page=p[i%len(p)]
                slot=page.locator('.slots button').nth(i)
                if slot.locator('.item-name').text_content()==wanted: continue
                selector=page.get_by_role('button',name='选择 '+wanted,exact=True)
                if not selector.count():
                    selector=page.get_by_role('button',name=re.compile(r'^\d+ 号柜 '+wanted+'$'))
                expect(selector).to_be_visible()
                actuate(page,selector)
                with page.expect_response(lambda r:r.request.method=='POST' and r.url.endswith('/act')) as reply:
                    actuate(page,slot)
                assert reply.value.status==200,reply.value.text()
                for view in p:
                    expect(view.locator('.slots button').nth(i).locator('.item-name')).to_have_text(wanted)
        mistaken=list(solution)
        mistaken[0],mistaken[1]=mistaken[1],mistaken[0]
        assign(mistaken)
        p[1].screenshot(path=str(output/'mobile-case.png'),full_page=True,animations='disabled')
        assert p[1].evaluate('document.documentElement.scrollWidth===innerWidth')
        assert all(page.locator('.slots button').count()==6 for page in p)
        for page in p:
            actuate(page,page.get_by_role('button',name='核对无误 · 封缄'))
        for page in p:
            expect(page.get_by_text('第 1 次复核：4/6 格正确')).to_be_visible()
            expect(page.get_by_text('失物全部归柜')).to_be_hidden()

        # Same guest recovery after browser page close, temporary intermediary error, then host service restart.
        p[1].close()
        p[1]=open_page(contexts[1]);p[1].goto(url)
        actuate(p[1],p[1].get_by_role('button',name='打开案簿'))
        expect(p[1].get_by_role('button',name='恢复 '+room)).to_be_visible()
        injected={'done':False}
        def one_fault(route):
            if not injected['done']:
                injected['done']=True;route.fulfill(status=404,content_type='text/plain',body='Proxy temporarily unavailable')
            else: route.continue_()
        p[1].route('**/api/harbor-clues/rooms/'+room,one_fault)
        actuate(p[1],p[1].get_by_role('button',name='恢复 '+room))
        expect(p[1].get_by_text('同步接口暂时不可用，已保留座位。')).to_be_visible()
        actuate(p[1],p[1].get_by_role('button',name='恢复 '+room))
        expect(p[1].get_by_text('物主甲 · 你')).to_be_visible()
        stop(server)
        expect(p[1].get_by_text('暂未同步，座位保留，正在重试。')).to_be_visible(timeout=9000)
        server,restarted=start(state,port)
        assert restarted==url
        expect(p[1].get_by_text('已恢复同步。')).to_be_visible()
        expect(p[1].get_by_text('第 1 次复核：4/6 格正确')).to_be_visible()
        assign(solution)
        for page in p:
            actuate(page,page.get_by_role('button',name='核对无误 · 封缄'))
        for page in p:
            expect(page.get_by_text('失物全部归柜')).to_be_visible()
        p[0].screenshot(path=str(output/'desktop-result.png'),full_page=True,animations='disabled')
        for page in p:
            actuate(page,page.get_by_role('button',name='同桌再开'))
        for page in p:expect(page.get_by_role('heading',name='案簿 2')).to_be_visible()
        # Same browser/profile can preserve different rooms without cross-tab credentials.
        other=open_page(contexts[0]);other.goto(url)
        other.get_by_role('button',name='打开案簿').click()
        h=other.locator('#newroom')
        h.get_by_label('你的昵称').fill('备用馆长')
        h.get_by_role('button',name='创建房间').click()
        expect(other.get_by_role('heading',name='好友待命室')).to_be_visible()
        expect(p[0].get_by_role('heading',name='案簿 2')).to_be_visible()
        another=re.search('[A-Z2-9]{6}',other.locator('#desk .section-main .type').inner_text())[0]
        assert another!=room
        for page in (other,p[0]):
            page.reload();page.get_by_role('button',name='打开案簿').click()
        expect(other.get_by_role('heading',name='好友待命室')).to_be_visible()
        expect(p[0].get_by_role('heading',name='案簿 2')).to_be_visible()
        other.close();p[0].close()
        review=open_page(contexts[0]);review.goto(url)
        review.get_by_role('button',name='打开案簿').click()
        expect(review.get_by_role('button',name='恢复 '+room)).to_be_visible()
        expect(review.get_by_role('button',name='恢复 '+another)).to_be_visible()
        # The recovery tab has also used this same shared seat. Forget it in the
        # observer while the other tab is online; no stale in-memory merge may
        # restore the deleted entry when that online tab returns to the list.
        seated=open_page(contexts[0]);seated.goto(url)
        seated.get_by_role('button',name='打开案簿').click()
        seated.get_by_role('button',name='恢复 '+room).click()
        expect(seated.get_by_role('heading',name='案簿 2')).to_be_visible()
        review.once('dialog',lambda dialog:dialog.dismiss())
        review.get_by_role('button',name='忘记 '+room).click()
        expect(review.get_by_role('button',name='恢复 '+room)).to_be_visible()
        racing=open_page(contexts[0]);racing.goto(url)
        racing.get_by_role('button',name='打开案簿').click()
        holding=[]
        racing.route('**/api/harbor-clues/rooms/'+room,lambda route:holding.append(route))
        with racing.expect_request(lambda req:req.url.endswith('/rooms/'+room)):
            racing.get_by_role('button',name='恢复 '+room).click()
        racing.wait_for_timeout(60)
        assert len(holding)==1
        review.once('dialog',lambda dialog:dialog.accept())
        review.get_by_role('button',name='忘记 '+room).click()
        expect(review.get_by_role('button',name='恢复 '+room)).to_have_count(0)
        holding[0].continue_()
        expect(racing.get_by_role('heading',name='案簿 2')).to_be_visible()
        expect(seated.get_by_role('heading',name='案簿 2')).to_be_visible()
        seated.get_by_role('button',name='回好友房').click()
        expect(seated.get_by_role('button',name='恢复 '+room)).to_have_count(0)
        expect(seated.get_by_role('button',name='恢复 '+another)).to_be_visible()
        seated.reload();seated.get_by_role('button',name='打开案簿').click()
        expect(seated.get_by_role('button',name='恢复 '+room)).to_have_count(0)
        expect(review.get_by_role('button',name='恢复 '+room)).to_have_count(0)

        ephemeral_ctx=browser.new_context(viewport={'width':1000,'height':780})
        ephemeral_ctx.add_init_script("""
            const nativeSet=Storage.prototype.setItem;
            Storage.prototype.setItem=function(key,value) {
              if (this===localStorage && key.startsWith('lighthouse-ledger:v1:room:'))
                throw new DOMException('Persistent room storage denied','QuotaExceededError');
              return nativeSet.call(this,key,value);
            };
        """)
        ep=open_page(ephemeral_ctx);ep.goto(url)
        ep.get_by_role('button',name='打开案簿').click()
        ep.locator('#newroom').get_by_label('你的昵称').fill('只用本页')
        ep.get_by_role('button',name='创建房间').click()
        expect(ep.get_by_role('heading',name='好友待命室')).to_be_visible()
        expect(ep.get_by_text('当前无法保存关页恢复记录，本页面仍可原席操作。')).to_be_visible()
        ephemeral_room=re.search('[A-Z2-9]{6}',ep.locator('#desk .section-main .type').inner_text())[0]
        ep.get_by_role('button',name='回好友房').click()
        ep.get_by_role('button',name='恢复 '+ephemeral_room).click()
        expect(ep.get_by_role('heading',name='好友待命室')).to_be_visible()
        ep.close()
        ep=open_page(ephemeral_ctx);ep.goto(url)
        ep.get_by_role('button',name='打开案簿').click()
        expect(ep.get_by_role('button',name='恢复 '+ephemeral_room)).to_have_count(0)
        assert not outsiders,outsiders
        assert not errors,errors
        assert all(status in (200,201) for _,status in posts),posts
        print(json.dumps({'seats':3,'touch_width':390,'private_clues':list(map(len,priv)),
                          'all_public_clues':expected,'accepted_ui_posts':len(posts),'notes_audible_path':notes,
                          'first_verdict':'4/6','success_verdict':'6/6','restored_after_404_and_cold_process':True,
                          'multi_room_two_tabs_and_reopen':True,'shared_forget_no_resurrection':True,'concurrent_forget_and_restore':True,
                          'blocked_storage_current_tab_only':True,'match_after_vote':2,'errors':errors,'external_requests':outsiders},ensure_ascii=False))
    finally:
        browser.close()
        stop(server)
