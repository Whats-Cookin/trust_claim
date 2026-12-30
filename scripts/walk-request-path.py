"""Walks a request page as both people, the asker and whoever answers, and opens every link the page offers:
in the asker's own browser, in a stranger's, and on a new device. Deletes what it signs. Exits 1 if anything is wrong.

  pip install playwright && playwright install chromium
  python scripts/walk-request-path.py https://dev.linkedtrust.us endorsement phone /tmp/walk

View: endorsement, testimonial, testimonial-nonprofit, letter. Device: phone, computer. Screenshots go in the last argument.
CHROME: path of a browser to use in place of playwright's own."""
import os,sys,re
from playwright.sync_api import sync_playwright
base,view,dev,out=sys.argv[1:5]; os.makedirs(out,exist_ok=True)
SHARE="const mm=window.matchMedia.bind(window);window.matchMedia=q=>q.includes('pointer: coarse')?{matches:true,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm(q);navigator.share=async d=>{(window.__shared=window.__shared||[]).push(d)};navigator.canShare=()=>false;"
bad=[]
def ok(what,yes,saw=''):
    print(('ok   ' if yes else 'BAD  ')+what+('' if yes else f'  << {saw}')); 
    if not yes: bad.append(what)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROME'))
    o=pw.devices['iPhone 13'] if dev=='phone' else {'viewport':{'width':1280,'height':850}}
    def person(state=None):
        c=b.new_context(**o,permissions=['clipboard-read','clipboard-write'],storage_state=state); 
        if dev=='phone': c.add_init_script(SHARE)
        p=c.new_page(); p.set_default_timeout(15000); return c,p
    n=[0]
    def snap(p,t): p.wait_for_timeout(900); n[0]+=1; p.screenshot(path=f'{out}/{view}-{dev}-{n[0]}-{t}.png',full_page=True)
    clip=lambda p:p.evaluate('navigator.clipboard.readText()')
    c,p=person(); p.goto(f'{base}/{view}',wait_until='networkidle')
    f=[e for e in p.query_selector_all('form input:not([type=file])') if e.is_visible()]
    f[0].fill('Test Asker'); f[1].fill('https://example.com/test-asker')
    p.get_by_role('button',name='Get my link').click(); p.wait_for_url('**/mine'); p.wait_for_timeout(1200); snap(p,'asker')
    mine=p.url; p.get_by_role('button',name='Copy',exact=True).click(); p.wait_for_timeout(300); link=clip(p)
    ok('copied link is the plain link', link==mine[:-5], link)
    if dev=='phone':
        p.get_by_role('button',name='Send',exact=True).click(); p.wait_for_timeout(300)
        s=p.evaluate('window.__shared[0].text'); ok('Send hands over the same link', s.endswith(link) and '#' not in s, s)
    else:
        for h in [a.get_attribute('href') for a in p.query_selector_all('.ways a')]:
            ok('app link carries it: '+h[:22], re.search(re.escape(link.split('//')[1].replace('/','%2F'))+'$',h), h)
    p.get_by_label('Your message').fill('Hello, words of my own.'); p.reload(wait_until='networkidle'); p.wait_for_timeout(900)
    ok('their message is still there', p.get_by_label('Your message').input_value()=='Hello, words of my own.')
    p.locator('.elsewhere summary').click(); snap(p,'asker-private')
    if dev=='phone': p.get_by_role('button',name='Send it to myself').click(); p.wait_for_timeout(300); private=p.evaluate('window.__shared.at(-1).text').split(' ')[-1]
    else: p.get_by_role('button',name=re.compile('my own page')).click(); p.wait_for_timeout(300); private=clip(p)
    ok('private link has the key', private.startswith(mine+'#'), private)
    writes=lambda p: p.get_by_role('button',name='Sign',exact=True).is_visible()
    p.goto(link,wait_until='networkidle'); snap(p,'asker-opens-link'); ok('asker opens link: writing page', writes(p), p.url)
    ok('and nothing typed for them', p.get_by_label('Your name').first.input_value()=='' )
    p.locator('.preview-bar a').click(); p.wait_for_url('**/mine'); ok('and the way back', True)
    p.goto(f'{base}/{view}',wait_until='networkidle'); p.wait_for_timeout(800); ok('asking again opens own page', p.url==mine, p.url)
    state=c.storage_state(); c.close()
    old=link+'#'+private.split('#')[1]
    pieces=[]
    try:
        for i,(who,addr) in enumerate([('Test Giver One',link),('Test Giver Two',mine)]):   # the second was sent the asker's address bar
            c,p=person(); p.goto(addr,wait_until='networkidle'); p.wait_for_timeout(900)
            ok(f'{who} opens {"the link" if i==0 else "the address bar of the asker"}: writing page', writes(p) and p.url==link, p.url)
            if i==0: snap(p,'giver')
            p.locator('textarea[name=words]').first.fill(f'Test words, please ignore. Number {i+1}.')
            if p.locator('input[type=radio]').count() and view=='testimonial': p.locator('input[type=radio]').nth(4 if i==0 else 1).check(force=True)
            p.get_by_label('Your name').first.fill(who)
            p.get_by_role('button',name='Sign',exact=True).click(); p.wait_for_url(re.compile(r'/\d+(#.*)?$'),timeout=30000); p.wait_for_timeout(1000)
            if i==0: snap(p,'giver-signed')
            ok(f'{who} signed', 'Signed' in p.inner_text('h1'), p.inner_text('h1')); pieces.append((c,p,p.url.split('#')[0]))
            if i==0:
                p.goto(link,wait_until='networkidle'); p.wait_for_timeout(900); ok('signer opens link again: what they signed', p.url.split('#')[0]==pieces[0][2], p.url)
        c,p=person(state); p.goto(mine,wait_until='networkidle'); p.wait_for_timeout(1200); snap(p,'asker-back')
        ok('asker sees both', 'you have 2' in p.inner_text('h1'), p.inner_text('h1'))
        p.get_by_role('button',name='Copy',exact=True).first.click(); p.wait_for_timeout(300); ok('link to send still on top', clip(p)==link and p.locator('.copy').bounding_box()['y']<p.locator('.answer').first.bounding_box()['y'], clip(p))
        ok('what they wrote to the first is not sent to the next', 'words of my own' not in p.inner_text('main')+' '.join(t.input_value() for t in p.locator('main textarea').all()))
        c.close()
        for name,a in (('private link',private),('private link made before today',old)):
            c,p=person(); p.goto(a,wait_until='networkidle'); p.wait_for_timeout(1200); ok(f'{name} on a new device: own page', 'you have 2' in p.inner_text('h1') and p.url==mine, p.url); c.close()
    finally:
        for c,p,a in pieces:
            p.goto(a,wait_until='networkidle'); p.get_by_role('button',name='Delete',exact=True).click(); p.get_by_role('button',name='Yes, delete it').click(); p.wait_for_timeout(1000)
            ok('test piece deleted', c.request.get(f"{base}/api/claims/{a.split('/')[-1]}").status==404)
    b.close()
print(view,dev,'BAD: '+'; '.join(bad) if bad else 'ALL GOOD')
sys.exit(1 if bad else 0)
