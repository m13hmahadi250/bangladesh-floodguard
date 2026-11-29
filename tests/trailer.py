# Inspect articulated trailer parking and its relation to the ferry deck.
import asyncio, sys, json, time, math
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width":1280,"height":720})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:3000/?campaign=4&debug#relief", wait_until="load")
        await pg.wait_for_timeout(5000)
        R=lambda s: pg.evaluate(s)
        await R("__flood.toGarage()"); await pg.wait_for_timeout(300); await R("__flood.deploy()"); await pg.wait_for_timeout(1500)
        await R("__flood.freeze(true)")
        # --- A: board the ferry with the whole rig
        await R("__flood.goto(1)"); await R("__flood.placeTruck(0.45,60,0)")
        for _ in range(300):
            g=await R("__flood.get()"); v=g['speed']
            tz=None
            await R("__flood.sim(0.1,{throttle:%d,turn:%.2f})"%(1 if v<4 else 0, max(-1,min(1,-1.5*(g['x']-0.45)))))
            g=await R("__flood.get()")
            if g['z']<=-12: break
        # find the deck stop line then brake
        for _ in range(100):
            await R("__flood.sim(0.1,{space:true})"); g=await R("__flood.get()")
            if abs(g['speed'])<.05: break
        g=await R("__flood.get()"); print("A: rig on deck: truck z",round(g['z'],2),"x",round(g['x'],2),"fold",round(g['tr']['fold'],3),"trailer axle z",round(g['tr']['az'],2))
        # --- B: trailer reverse into the bay
        await R("__flood.goto(3)"); await R("__flood.boardTruck()"); await R("__flood.placeTruck(86.2,-52,Math.PI)")
        # cascaded reverse controller (found offline against the same trailer kinematics)
        for i in range(700):
            g=await R("__flood.get()"); tr=g['tr']
            ux=0; 
            # trailer axis angle from +z (south): recompute from fold and truck heading
            h=g['heading']; psi=h+tr['fold']       # trailer heading
            trAng=math.atan2(-math.sin(psi)*-1, -math.cos(psi)*-1) if False else math.atan2(-math.sin(psi),-math.cos(psi))
            err=tr['ax']-87
            angDes=max(-.35,min(.35,.05*err)); foldDes=max(-.6,min(.6,1*(angDes-trAng))); cmd=max(-1,min(1,1*(foldDes-tr['fold'])))
            deep = tr["az"]<-81.0
            k={"throttle":-1 if (g['speed']>-2.2 and not deep) else 0,"turn":cmd,"space":deep}
            await R("__flood.sim(0.1,%s)"%json.dumps(k))
            if deep and abs(g['speed'])<.1: break
        g=await R("__flood.get()"); print("B: parked: trailer axle",round(g['tr']['ax'],2),round(g['tr']['az'],2),"fold",round(g['tr']['fold'],3),"truck",round(g['truck']['x'],2),round(g['truck']['z'],2),"speed",round(g['speed'],2))
        await R("__flood.freeze(false)"); await R("__flood.press('KeyE')")
        t0=time.time()
        while time.time()-t0<80:
            g=await R("__flood.get()")
            if g['stage']>=4: break
            await pg.wait_for_timeout(300)
        await R("__flood.release('KeyE')"); print("B: after E -> stage",g['stage'])
        await pg.screenshot(path="/tmp/v5/L4_bay.png")
        # --- C: jack-knife: reverse hard with full lock must not break the simulation
        await R("__flood.freeze(true)"); await R("__flood.goto(3)"); await R("__flood.boardTruck()"); await R("__flood.placeTruck(100,-52,Math.PI)")
        r=await R("__flood.sim(10,{throttle:-1,turn:1})"); g=await R("__flood.get()"); print("C: full-lock reverse -> fold",round(g['tr']['fold'],2),"(limit 1.30) finite:",all(math.isfinite(v) for v in [g['tr']['ax'],g['tr']['az'],g['x'],g['z']]))
        print("errors",errs[:5]); await b.close()
asyncio.run(main())
