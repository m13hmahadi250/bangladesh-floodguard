# Check the road-to-helipad handoff in the final mission.
import asyncio, time
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg=await b.new_page(viewport={"width":480,"height":270}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:3000/?campaign=6&debug#relief", wait_until="load"); await pg.wait_for_timeout(5000)
        R=pg.evaluate
        await R("__flood.toGarage()"); await pg.wait_for_timeout(300); await R("__flood.deploy()"); await R("__flood.goto(3)"); await R("__flood.boardTruck()")
        g=await R("__flood.get()"); print("L6 dock: stage",g['stage'],"phase",g['dockPhase'],"medkit",[i for i in g['items'] if i['id'].startswith('medkit')])
        await R("__flood.placeTruck(117,-46,Math.PI/2)"); await R("__flood.setSpeed(0)"); await R("__flood.press('KeyE')")
        t0=time.time()
        while time.time()-t0<70:
            g=await R("__flood.get()")
            if g['dockPhase']>=2: break
            await pg.wait_for_timeout(300)
        await R("__flood.release('KeyE')"); print("after E at the helipad: dockPhase",g['dockPhase'],"medkit",[i for i in g['items'] if i['id'].startswith('medkit')])
        print("errors",errs[:3]); await b.close()
asyncio.run(main())
