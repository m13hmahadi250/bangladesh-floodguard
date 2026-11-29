# Exercise rotor start, flight and rescue phases through the browser debug interface.
import asyncio, sys, json, time
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width":480,"height":270})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:3000/?campaign=6&debug#relief", wait_until="load"); await pg.wait_for_timeout(5000)
        R=lambda s: pg.evaluate(s)
        await R("__flood.toGarage()"); await pg.wait_for_timeout(300); await R("__flood.deploy()"); await pg.wait_for_timeout(1200)
        async def wait(cond,maxs=120):
            t0=time.time()
            while time.time()-t0<maxs:
                g=await R("__flood.heliGet()"); gg=await R("__flood.get()")
                if cond(g,gg): return g,gg
                await pg.wait_for_timeout(250)
            return await R("__flood.heliGet()"),await R("__flood.get()")
        await R("__flood.goto(5)"); g,gg=(await R("__flood.heliGet()")),await R("__flood.get()"); print("stage",gg['stage'],gg['ctl'],"heli phase",g['phase'],"pad y",round(g['y'],2))
        # 1. walk to the helicopter and climb in (real hold)
        await R("__flood.tp(118.5,-48)"); await R("__flood.press('KeyE')")
        g,gg=await wait(lambda g,gg:gg['ctl']=='heli',90); await R("__flood.release('KeyE')"); print("boarded:",gg['ctl'],"phase",g['phase'])
        # 2. engine start (real hold); on the ground with the engine off nothing lifts
        r=await R("__flood.heliSim(3,{climb:1})"); print("engine off + climb -> y",round(r['y'],2))
        await R("__flood.press('KeyE')"); g,gg=await wait(lambda g,gg:g['phase']>=2,60); await R("__flood.release('KeyE')"); print("engine start -> phase",g['phase'])
        await R("__flood.heliSim(9,{})"); g,gg=await wait(lambda g,gg:g['phase']>=3,30); print("rotor",round(g['rpm'],2),"-> phase",g['phase'])
        await R("__flood.heliSim(4.5,{climb:1})"); g,gg=await wait(lambda g,gg:g['phase']>=4,30); print("climbed agl",round(g['agl'],1),"-> phase",g['phase'])
        # 3. flying fast over the roof must not start the winch
        roof=[-60,-560,8.6]
        await R(f"__flood.heliSet({roof[0]+25},{roof[2]+16},{roof[1]},0)"); 
        await R("__flood.heliSim(4,{fwd:1})"); await pg.wait_for_timeout(2500); g=await R("__flood.heliGet()"); print("flying over at",round(g['sp']),"m/s: winch",round(g['winch'],2),"note:",g['note'])
        # 4. hover on the spot and let the winch run
        await R(f"__flood.heliSet({roof[0]+.5},{roof[2]+15},{roof[1]},0)"); await R("__flood.heliEngine()")
        g,gg=await wait(lambda g,gg:g['phase']>=5,200); print("winch done -> phase",g['phase'],"winch",round(g['winch'],2),"aboard",gg['S']['aboard'])
        # 5. fly to the field clinic pad and land: first a hard descent damages the aircraft, then a gentle one lands
        await R("__flood.heliSet(285,16,-640,0)"); await R("__flood.heliEngine()")
        for _ in range(40):
            r=await R("__flood.heliSim(0.5,{climb:-1})"); g=await R("__flood.heliGet()")
            if g['onGround']: break
        print("landed on the pad: agl",round(g['agl'],2),"vy",round(g['vy'],2),"health",g['health'])
        await R("__flood.press('KeyE')"); g,gg=await wait(lambda g,gg:gg['ctl']=='boat',90); await R("__flood.release('KeyE')")
        print("handover -> ctl",gg['ctl'],"phase",g['phase'],"sheltered",gg['S']['sheltered'],"boat objs",[(o['id'],o['done']) for o in gg['objs']])
        print("errors",errs[:5]); await b.close()
asyncio.run(main())
