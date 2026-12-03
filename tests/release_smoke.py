"""Run against a served dist. CHROME_BIN optionally selects a local Chromium executable."""
import os, statistics, sys, time
from playwright.sync_api import sync_playwright
import functools, http.server, threading
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=os.getenv('GAME_DIST','dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':640,'height':360})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script("window.frames=[];window.requestAnimationFrame=f=>frames.push(f);window.t=performance.now();window.tick=()=>{t+=34;frames.splice(0).forEach(f=>f(t));let c=document.querySelector('#viewport canvas');if(c){let gl=c.getContext('webgl2');gl.finish()}}")
    page.goto(f'http://127.0.0.1:{server.server_port}/?campaign=1&debug#relief')
    page.wait_for_function('!!window.__flood',polling=100,timeout=90000)
    run=page.evaluate
    run('__flood.toGarage();__flood.deploy();tick()')
    for mode in ['truck','ferry','boat']:
        if mode!='truck':run('__flood.goto('+('2' if mode=='ferry' else '5')+');tick()')
        samples=[]
        for _ in range(8):
            a=time.perf_counter();run('tick()');samples.append((time.perf_counter()-a)*1000)
        print(mode,round(statistics.median(samples[2:]),2),'ms',flush=True)
    if '--crane' in sys.argv:
        page.reload();page.wait_for_function('!!window.__flood',polling=100,timeout=90000)
        run('__flood.toGarage();__flood.deploy();__flood.goto(4);__flood.freeze(true);__flood.S.released=true;__flood.enterCrane()')
        run("let p=__flood.itemPos('boat');__flood.craneSet(p[2],p[1]+2.75);__flood.craneTick(1.3,['KeyE'])")
        assert run('__flood.get().cr.lift')=='boat',run('__flood.get().cr')
        run("__flood.craneTick(4,['KeyW']);__flood.craneTick(6,['KeyS','KeyA']);__flood.craneTick(6,['KeyS']);__flood.craneTick(1,[])")
        low=run("__flood.itemPos('boat')[1]")
        run("__flood.craneTick(4,['KeyW'])")
        assert run("__flood.itemPos('boat')[1]")>low+.2
        print('Carrier lowering and re-hoist passed',flush=True)
    browser.close()
    assert not errors,errors
