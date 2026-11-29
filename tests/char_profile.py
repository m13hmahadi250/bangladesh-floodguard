import http.server,threading,functools,os
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=os.path.abspath("dist")))
threading.Thread(target=server.serve_forever,daemon=True).start()
import asyncio,time,statistics
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  pg=await b.new_page(viewport={'width':640,'height':360})
  pg.on('pageerror',lambda e: print('ERROR',e,flush=True))
  pg.on('console',lambda e: print('GL',e.text[:300],flush=True) if e.type=='error' else None)
  await pg.goto(f'http://127.0.0.1:{server.server_port}/?campaign=1&debug#relief')
  await pg.wait_for_function('!!window.__flood',timeout=90000)
  E=pg.evaluate
  await E('__flood.toGarage();__flood.deploy();__flood.goto(5)')
  async def restore():
   await pg.reload()
   await pg.wait_for_function('!!window.__flood',timeout=90000)
   await E("__flood.toGarage();document.querySelector('#resume').click()")
  await E('__flood.goto(3);__flood.save()')
  await restore()
  assert await E('__flood.get().stage')==3
  print('ferry checkpoint restored',flush=True)
  await E('__flood.goto(5)')
  for setting in ['Low','High']:
   await E("s=>{if(!document.querySelector('#quality').textContent.includes(s))document.querySelector('#quality').click()}",setting)
   result=await E("""async()=>{let times=[],last=0; for(let i=0;i<20;i++){__flood.tp(150+i*5,-330-i*.8);let t=await new Promise(requestAnimationFrame);if(i>3)times.push(t-last);last=t;}return times}""")
   print(setting,'n',len(result),'mean ms',statistics.mean(result),'fps',1000/statistics.mean(result),flush=True)
  await E("__flood.act('famA');__flood.save()");print('checkpoint',await E('__flood.get().S.aboard'),flush=True)
  await restore()
  assert await E('__flood.get().S.aboard')==[0,1]
  await E("__flood.act('famA')")
  assert await E('__flood.get().S.aboard')==[0,1]
  print('boarding restore and duplicate pickup guard passed',flush=True)
  await E("__flood.act('famPriority');__flood.act('school')");print('delivered',await E('__flood.get().S.sheltered'),flush=True)
  assert await E('__flood.get().S.sheltered')==[0,1,3]
  await b.close()
asyncio.run(main())
