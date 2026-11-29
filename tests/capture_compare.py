# Capture repeatable camera views for visual comparison between builds.
import asyncio, sys
from playwright.async_api import async_playwright
out=sys.argv[1]; port=sys.argv[2] if len(sys.argv)>2 else "3000"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width":1280,"height":720})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{port}/?campaign=1&debug#relief", wait_until="load")
        await pg.wait_for_timeout(7000)
        R=lambda s: pg.evaluate(s)
        await pg.screenshot(path=f"{out}/1_garage.png")
        await R("__flood.deploy()")
        await R("__flood.goto(1)")                       # truck driven to the ramp (replay places it at the ramp)
        await R("__flood.tp(0.4,19)"); await R("__flood.setHeading(0)"); await R("__flood.setSpeed(2)"); await pg.wait_for_timeout(9000)
        await pg.screenshot(path=f"{out}/2_ferry_ramp.png")
        await R("__flood.goto(3)"); await R("__flood.tp(89,-71)"); await pg.wait_for_timeout(2500)
        await R("__flood.press('KeyE')"); await pg.wait_for_timeout(26000)
        await pg.screenshot(path=f"{out}/3_crane_hanging_boat.png"); await R("__flood.release('KeyE')")
        print("crane", await R("JSON.stringify([__flood.get().liftStep])"))
        await R("__flood.goto(6,['patient','family'])"); await R("__flood.tp(430,-250)"); await R("__flood.setHeading(-2.2)"); await R("__flood.setSpeed(8)"); await R("__flood.press('KeyW')")
        await pg.wait_for_timeout(9000); await pg.screenshot(path=f"{out}/4_boat_passengers_moving.png"); await R("__flood.release('KeyW')")
        print("errors",errs); await b.close()
asyncio.run(main())
