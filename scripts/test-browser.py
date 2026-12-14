"""Full-site browser smoke test for developer machines and CI (requires playwright)."""
import os, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
port=18765
url=f'http://127.0.0.1:{port}/'
server=subprocess.Popen(['node','scripts/serve-local.cjs'],cwd=root,env={**os.environ,'PORT':str(port)})
try:
    for _ in range(50):
        try:
            with urllib.request.urlopen(url,timeout=1) as response:
                if response.status==200: break
        except OSError: time.sleep(.2)
    else: raise RuntimeError('Local server did not start')
    with sync_playwright() as p:
        browser=p.chromium.launch(channel=os.environ.get("ZARI_BROWSER_CHANNEL") or None)
        for viewport in [{'width':1366,'height':768},{'width':390,'height':844}]:
            page=browser.new_page(viewport=viewport)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url,wait_until='domcontentloaded')
            page.wait_for_function('window.ZariJourney && document.querySelector("#filmWatch")')
            for fraction in [0,.07,.25,.5,.9,1,.25,0]:
                page.evaluate('''p=>{const s=document.querySelector('#odyssey'),v=document.querySelector('#filmStage');window.scrollTo({top:scrollY+s.getBoundingClientRect().top-(parseFloat(getComputedStyle(v).top)||0)+(s.offsetHeight-v.offsetHeight)*p,behavior:'instant'}); }''',fraction)
                page.wait_for_function('p=>{const d=ZariJourney.diagnostics(),v=document.querySelector("#filmVideo");return d.ready&&!d.failed&&!v.seeking&&Math.abs(d.presented-p*(v.duration-1/30))<.18}',arg=fraction,timeout=30000)
            assert not errors, errors
            page.close()
        browser.close()
    print('PASS: full-site desktop and mobile continuous film, forward and reverse.')
finally:
    server.terminate();server.wait(timeout=5)
