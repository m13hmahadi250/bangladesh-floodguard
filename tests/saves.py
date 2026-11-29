# Exercise checkpoint persistence and reload behaviour using browser storage.
import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        ctx=await b.new_context(viewport={"width":640,"height":360}); pg=await ctx.new_page()
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        R=lambda s: pg.evaluate(s)
        URL="http://127.0.0.1:3000/?campaign=1&debug#relief"
        async def open_garage():
            await pg.reload(wait_until="load"); await pg.wait_for_timeout(4500); await R("__flood.toGarage()"); await pg.wait_for_timeout(300)
        # 1. v4 save migration
        await pg.goto(URL, wait_until="load")
        await R("localStorage.clear(); localStorage.setItem('flood_ckpt_m1', JSON.stringify({stage:5,elapsed:120,truck:1,boat:2,hull:80,picked:['family'],inspection:0,pose:{x:1,z:2,heading:0}}))")
        await open_garage(); txt=await R("document.getElementById('resumeRow').innerText"); print("v4 save offered:",repr(txt))
        await R("document.getElementById('resume').click()"); await pg.wait_for_timeout(2500); g=await R("__flood.get()")
        print("  restored from v4 -> stage",g['stage'],g['ctl'],"elapsed",round(g['elapsed']),"| truck/boat pick",await R("[document.getElementById('truckPick')?.selectedIndex]"))
        # 2. invalid saves are ignored
        await pg.goto(URL, wait_until="load")
        for bad in ["{not json","{\"stage\":99,\"elapsed\":-5,\"truck\":9,\"boat\":9}","{\"v\":5,\"level\":1,\"stage\":2,\"elapsed\":1e9,\"truck\":0,\"boat\":0}"]:
            await R(f"localStorage.clear(); localStorage.setItem('flood_ckpt_m1', {json.dumps(bad)})"); await open_garage()
            print("bad save",bad[:30],"-> resume offered:",bool(await R("!!document.getElementById('resume')")))
        # 3. v5 checkpoint in the boat stage
        await pg.goto(URL, wait_until="load"); await R("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(4500)
        await R("__flood.toGarage()"); await R("__flood.deploy()"); await pg.wait_for_timeout(1000)
        await R("__flood.goto(5)"); await R("__flood.act('famA')"); await R("__flood.save()"); sv=await R("JSON.parse(localStorage.getItem('flood_v5_ckpt_l1'))"); print("v5 save written: stage",sv['stage'],"aboard",sv['S']['aboard'],"seat",sv['S']['seat'])
        await open_garage(); print("v5 resume offered:",await R("document.getElementById('resumeRow').innerText"))
        await R("document.getElementById('resume').click()"); await pg.wait_for_timeout(2500); g=await R("__flood.get()")
        print("  after resume: stage",g['stage'],g['ctl'],"aboard",g['S']['aboard'],"seat",g['S']['seat'],"sheltered",g['S']['sheltered'])
        await R("__flood.act('famA')") if False else None
        # double counting: finishing must not count anybody twice
        await R("__flood.act('school')"); g=await R("__flood.get()"); print("  after school: sheltered",g['S']['sheltered'],"done",g['done'])
        print("errors",errs[:5]); await b.close()
asyncio.run(main())
