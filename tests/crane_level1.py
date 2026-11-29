# Exercise the level-one crane using the browser debug controls.
import asyncio, sys, json, time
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
        await R("__flood.goto(4)")
        # bay position for a straight parked truck/trailer
        async def wait(cond,maxs=60):
            t0=time.time()
            while time.time()-t0<maxs:
                g=await R("__flood.get()")
                if cond(g): return g
                await pg.wait_for_timeout(250)
            return await R("__flood.get()")
        bp=await R("__flood.itemPos('boat')"); print("boat on carrier at",[round(v,2) for v in bp])
        await R(f"__flood.tp({bp[0]+4},{bp[2]})"); await R("__flood.press('KeyE')")
        g=await wait(lambda g:g['released'],60); await R("__flood.release('KeyE')"); print("lashings released:",g['released'])
        await R("__flood.tp(95.6,-68.4)"); await R("__flood.press('KeyE')")
        g=await wait(lambda g:g['cr']['mode'],40); await R("__flood.release('KeyE')"); print("console taken:",g['cr']['mode'])
        await R("__flood.freeze(true)")
        eye=bp[1]+2.3*1.0
        await R(f"__flood.craneSet({bp[2]},{eye+.45})")
        await R("__flood.craneTick(1.3,['KeyE'])"); g=await R("__flood.get()"); print("hooked:",g['cr']['lift'],g['cr']['note'])
        # try to move the trolley while low: must be refused
        await R("__flood.craneTick(1.0,['KeyD'])"); g=await R("__flood.get()"); print("move low ->",round(g['cr']['tz'],2),g['cr']['block'])
        for i in range(30):
            g=await R("__flood.get()"); 
            if (await R("__flood.itemPos('boat')"))[1]>5.6: break
            await R("__flood.craneTick(0.5,['KeyW'])")
        bp2=await R("__flood.itemPos('boat')"); print("raised boat y",round(bp2[1],2),"hook",round((await R("__flood.get()"))['cr']['hy'],2))
        blocked=None
        for i in range(60):
            g=await R("__flood.get()")
            if g['cr']['tz']<-107: break
            await R("__flood.craneTick(0.5,['KeyD'])")
            if g['cr']['block']: blocked=g['cr']['block']
        g=await R("__flood.get()"); bp3=await R("__flood.itemPos('boat')"); print("trolley north tz",round(g['cr']['tz'],2),"boat",[round(v,2) for v in bp3],"block seen:",blocked)
        await R("__flood.craneTick(2.5,[])")   # let the swing settle
        for i in range(60):
            bp3=await R("__flood.itemPos('boat')")
            if bp3[1]<=0.25: break
            await R("__flood.craneTick(0.5,['KeyS'])")
        g=await R("__flood.get()"); bp3=await R("__flood.itemPos('boat')"); print("lowered: boat y",round(bp3[1],2),"note",g['cr']['note'],g['cr']['block'])
        await R("__flood.craneTick(1.3,['KeyE'])"); g=await R("__flood.get()"); print("unhooked: afloat",g['afloat'],"lift",g['cr']['lift'])

        # ---- the rope-and-stretcher kit goes into the launch
        kp=await R("__flood.itemPos('kit0')"); print("kit on truck at",[round(v,2) for v in kp])
        await R(f"__flood.craneSet({kp[2]},{kp[1]+1.0+.45})")
        await R("__flood.craneTick(1.3,['KeyE'])"); g=await R("__flood.get()"); print("kit hooked:",g['cr']['lift'])
        for i in range(30):
            if (await R("__flood.itemPos('kit0')"))[1]>3.9: break
            await R("__flood.craneTick(0.5,['KeyW'])")
        for i in range(60):
            g=await R("__flood.get()")
            if g['cr']['tz']<-107: break
            await R("__flood.craneTick(0.5,['KeyD'])")
        await R("__flood.craneTick(3,[])")
        for i in range(60):
            g=await R("__flood.get()"); kp=await R("__flood.itemPos('kit0')")
            if kp[1]<0.8: break
            await R("__flood.craneTick(0.4,['KeyS'])")
        g=await R("__flood.get()"); kp=await R("__flood.itemPos('kit0')"); print("kit lowered y",round(kp[1],2),g['cr']['note'],g['cr']['block'])
        await R("__flood.craneTick(1.3,['KeyE'])"); g=await R("__flood.get()"); print("kit released:",g['S']['kitAboard'],[i for i in g['items'] if i['id']=='kit0'])
        await R("__flood.freeze(false)")
        g=await wait(lambda g:g['stage']>=5,30); print("-> stage",g['stage'],g['ctl'])
        print("errors",errs[:5]); await b.close()
asyncio.run(main())
