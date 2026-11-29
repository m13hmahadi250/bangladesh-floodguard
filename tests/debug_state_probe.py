import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg=await b.new_page(viewport={"width":640,"height":360}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:3000/?campaign=4&debug#relief", wait_until="load"); await pg.wait_for_timeout(5000)
        R=pg.evaluate
        await R("__flood.toGarage()"); await pg.wait_for_timeout(300); await R("__flood.deploy()"); await pg.wait_for_timeout(1500)
        await R("__flood.freeze(true)"); await R("__flood.goto(1)"); await R("__flood.placeTruck(0.45,60,0)")
        g=await R("__flood.get()"); print("keys",sorted(g.keys())); print("tr",g.get('tr'),"stage",g['stage'],"x,z",g['x'],g['z'])
        print(errs[:3]); await b.close()
asyncio.run(main())
