# Drive the test rig through the quay and inspect parking state.
import asyncio, sys, json, time, math
from playwright.async_api import async_playwright
lvl=sys.argv[1] if len(sys.argv)>1 else "1"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width":640,"height":360})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:3000/?campaign={lvl}&debug#relief", wait_until="load")
        await pg.wait_for_timeout(5000)
        R=lambda s: pg.evaluate(s)
        await R("__flood.toGarage()"); await pg.wait_for_timeout(300); await R("__flood.deploy()"); await pg.wait_for_timeout(1500)
        await R("__flood.goto(3)")
        async def wait(cond,maxs=60):
            t0=time.time()
            while time.time()-t0<maxs:
                g=await R("__flood.get()")
                if cond(g): return g
                await pg.wait_for_timeout(250)
            return await R("__flood.get()")
        g=await R("__flood.get()"); print("docked: stage",g['stage'],g['ctl'],"truck",round(g['truck']['x'],1),round(g['truck']['z'],1))
        # walk to the truck and climb in (real hold)
        await R(f"__flood.tp({g['truck']['x']},{g['truck']['z']+2.4})"); await R("__flood.press('KeyE')")
        g=await wait(lambda g:g['dockPhase']==1,90); await R("__flood.release('KeyE')"); print("boarded: ctl",g['ctl'],"phase",g['dockPhase'],"heading",round(g['heading'],2))
        await R("__flood.freeze(true)")
        # closed-loop drive to the bay
        for _ in range(400):
            g=await R("__flood.get()"); x,z,h,v=g['x'],g['z'],g['heading'],g['speed']
            if x<79 and h<-1.4: k={"throttle":1 if v<5 else 0}
            elif h<-0.04 and z>-66 and x>=79: k={"throttle":1 if v<4 else 0,"turn":1}
            else:
                hd=max(-.3,min(.3,0.3*(x-87))); turn=max(-1,min(1,4*(hd-h)))
                k={"throttle":1 if v<4 else 0,"turn":turn}
                if z<-84: k={"space":True}
            await R(f"__flood.sim(0.1,{json.dumps(k)})")
            if z<-84 and abs(v)<.2: break
        g=await R("__flood.get()"); print("parked at",round(g['x'],2),round(g['z'],2),"heading",round(g['heading'],3),"speed",round(g['speed'],2),"failMsg?")
        await R("__flood.freeze(false)"); await R("__flood.press('KeyE')")
        g=await wait(lambda g:g['stage']>=4,90); await R("__flood.release('KeyE')")
        print("after E in bay -> stage",g['stage'],g['ctl'])
        print("errors",errs[:5]); await b.close()
asyncio.run(main())
