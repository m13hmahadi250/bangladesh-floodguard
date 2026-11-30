"""Record real rendered mission frames at a fixed simulation cadence. Requires Playwright and ffmpeg.
Run from the project root after npm run build. CHROMIUM_PATH selects the browser binary."""
import asyncio,base64,functools,http.server,json,os,pathlib,subprocess,tempfile,threading
from playwright.async_api import async_playwright
class FileHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
async def main():
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(FileHandler,directory='dist'))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    out=pathlib.Path(os.getenv('CAPTURE_DIR','captures'));out.mkdir(exist_ok=True,parents=True)
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for mission,label,quality in [(5,'ship','Low'),(1,'launch','High')]:
            pg=await browser.new_page(viewport={'width':640,'height':360})
            pg.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
            pg.on('console',lambda m:print('WEBGL',m.text[:750],flush=True) if m.type=='error' else None)
            # Control the browser's animation clock for reproducible, frame-by-frame capture.
            await pg.add_init_script("""window.framesPending=[];window.requestAnimationFrame=fn=>(framesPending.push(fn),framesPending.length);
            window.frameAt=()=>{window.at=(window.at??performance.now())+100;framesPending.splice(0).forEach(fn=>fn(at))};""")
            await pg.goto(f'http://127.0.0.1:{server.server_port}/?campaign={mission}&debug#relief')
            await pg.wait_for_function('!!window.__flood',polling=100,timeout=120000)
            await pg.evaluate('q=>{__flood.toGarage();__flood.deploy();__flood.goto(5);if(!document.querySelector("#quality").textContent.includes(q))document.querySelector("#quality").click()}',quality)
            await pg.evaluate('m=>{__flood.tp(...(m===5?[-245,-440]:[325,-345]));__flood.setHeading(m===5?0:.94);__flood.setSpeed(m===5?8:8.5)}',mission)
            await pg.keyboard.down('w')
            counts=[]
            with tempfile.TemporaryDirectory() as tmp:
                for i in range(86):
                    if mission==5:
                        if i==18:await pg.keyboard.down('d')
                        if i==37:
                            await pg.keyboard.up('d');await pg.keyboard.up('w');await pg.keyboard.down('Space')
                    elif i in [28,56]:
                        await pg.evaluate('h=>{__flood.tp(325,-345);__flood.setHeading(h);__flood.setSpeed(8.5)}',.94+(1.571 if i==28 else -1.571))
                    data=await pg.evaluate("""()=>{frameAt();return document.querySelector('#viewport canvas').toDataURL('image/jpeg',.83).split(',')[1]}""")
                    pathlib.Path(tmp,f'{i:03d}.jpg').write_bytes(base64.b64decode(data))
                    if i in [17,27,36,55,85]:
                        counts.append(await pg.evaluate('()=>{let g=__flood.get();return [g.speed,g.heading,g.slapCount]}'))
                subprocess.run(['ffmpeg','-v','error','-y','-framerate','10','-i',tmp+'/%03d.jpg','-vf','scale=640:360','-pix_fmt','yuv420p','-c:v','libx264','-movflags','+faststart',str(out/f'{label}-{quality}.mp4')],check=True)
            print(label,quality,counts,flush=True);await pg.close()
        await browser.close()
asyncio.run(main())
