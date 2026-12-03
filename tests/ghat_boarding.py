"""Exercise the game's fixed-step truck physics on the bundled build, using Chromium."""
import functools
import http.server
import math
import os
import threading
from playwright.sync_api import sync_playwright

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0),
    functools.partial(http.server.SimpleHTTPRequestHandler, directory='dist'))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),
        args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':640,'height':360})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.add_init_script('window.frames=[];window.requestAnimationFrame=f=>frames.push(f)')
    for mission in [1,2,3,4,5,6]:
        page.goto(f'http://127.0.0.1:{server.server_port}/?campaign={mission}&debug#relief')
        page.wait_for_function('!!window.__flood',polling=100)
        run=page.evaluate
        run('__flood.toGarage();__flood.deploy();__flood.goto(1)')
        drive=run("""()=>{
          const f=__flood;
          f.placeTruck(-660,130,0);f.setSpeed(0);
          let q=f.get();
          for(let i=0;i<1300 && q.z>12;i++){
            const targetZ=q.z-7;
            const bend=targetZ>32 && targetZ<126 ? 15*Math.sin(Math.PI*(targetZ-32)/94)**2 : 0;
            const target=Math.atan2(q.x-(-659.55+bend),7);
            const error=Math.atan2(Math.sin(target-q.heading),Math.cos(target-q.heading));
            q=f.sim(.1,{throttle:.3,turn:Math.max(-1,Math.min(1,error*1.9))});
          }
          return q;
        }""")
        assert drive['z']<=12,drive
        for offset in [-.85,.45,1.25]:
            state=run('''offset=>{
              const f=__flood;f.placeTruck(-660+offset,32,0);f.setSpeed(7);
              return f.sim(2.8,{throttle:.3});
            }''',offset)
            assert state['z']<19 and math.isclose(state['x'],-660+offset,abs_tol=.05),state
        run('__flood.placeTruck(-661,98,Math.PI/2);__flood.setSpeed(19)')
        for _ in range(160):
            run('__flood.sim(.025,{throttle:.75})')
            if run('__flood.get().immersion')>0: break
        start=run('__flood.get()')
        assert start['immersion']>0,start
        run('__flood.sim(.35,{})')
        falling=run('__flood.get()')
        assert falling['x']<start['x']-1 and falling['y']<start['y'],falling
        run('__flood.sim(.65,{})')
        assert run('__flood.get().splashContact')
        run('__flood.sim(2.5,{})')
        assert run('__flood.get().immersion===0 && Math.abs(__flood.get().speed)<.05')
        run('__flood.goto(3);__flood.boardTruck();__flood.setSpeed(4)')
        exited=run('__flood.sim(5,{throttle:.4})')
        assert exited['x']>73,exited
        print('Mission',mission,'offset boarding, momentum, water impact and recovery passed',flush=True)
    browser.close()
    assert not errors,errors
