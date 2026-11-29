# Inspect ship loading, channel navigation and the transfer to the smaller launch.
import asyncio, sys, json, time, math
from playwright.async_api import async_playwright
H={'boat':2.3,'generator0':1.15,'fuel10':1.05,'sacks11':.95}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg=await b.new_page(viewport={"width":480,"height":270}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:3000/?campaign=5&debug#relief", wait_until="load"); await pg.wait_for_timeout(5000)
        R=pg.evaluate
        await R("__flood.toGarage()"); await pg.wait_for_timeout(300); await R("__flood.deploy()"); await R("__flood.goto(4)"); await R("__flood.freeze(true)"); await R("__flood.S.released=true; __flood.enterCrane()")
        async def lift(iid,tz_goal,y_goal,up):
            p=await R(f"__flood.itemPos('{iid}')"); h=H[iid]
            await R(f"__flood.craneSet({p[2]},{p[1]+h+.45})"); await R("__flood.craneTick(1.3,['KeyE'])")
            g=await R("__flood.get()")
            if g['cr']['lift']!=iid: return "not hooked: "+g['cr']['note']
            for _ in range(40):
                if (await R(f"__flood.itemPos('{iid}')"))[1]>up: break
                await R("__flood.craneTick(0.5,['KeyW'])")
            for _ in range(120):
                g=await R("__flood.get()")
                if abs(g['cr']['tz']-tz_goal)<.2: break
                await R("__flood.craneTick(0.3,['%s'])"%('KeyD' if g['cr']['tz']>tz_goal else 'KeyA'))
            await R("__flood.craneTick(4,[])")
            for _ in range(80):
                if (await R(f"__flood.itemPos('{iid}')"))[1]<=y_goal+.03: break
                await R("__flood.craneTick(0.3,['KeyS'])")
            await R("__flood.craneTick(1.3,['KeyE'])"); g=await R("__flood.get()")
            return f"{iid}: loc={[i['loc'] for i in g['items'] if i['id']==iid][0]} block='{g['cr']['block']}' slots={g['S']['shipSlots']} onShip={g['S']['boatOnShip']}"
        print(await lift('boat',-121+2.5,3.65,6.2))
        # slots (world z): idx0 -106, idx1 -110, idx2 -114
        print(await lift('generator0',-110,3.4,5.6))
        print(await lift('fuel10',-114,3.4,5.6))
        print(await lift('sacks11',-106,3.4,5.6))
        sg=await R("__flood.shipGet()"); print("ship trim",round(sg['trim'],2),"slots",sg['slots'])
        # bad arrangement check (editing the slot table directly): generator at the bow
        await R("(()=>{const o=__flood.S.shipSlots;__flood.__keep=JSON.stringify(o);o.generator0=2;o.fuel10=1;o.sacks11=0;})()"); sg=await R("__flood.shipGet()"); print("bad arrangement trim",round(sg['trim'],2),"(limit 1.5)")
        await R("(()=>{const o=__flood.S.shipSlots;const k=JSON.parse(__flood.__keep);Object.assign(o,k);})()")
        await R("__flood.freeze(false)")
        t0=time.time()
        while time.time()-t0<30:
            g=await R("__flood.get()")
            if g['stage']>=5: break
            await pg.wait_for_timeout(300)
        print("-> stage",g['stage'],g['ctl'],"ship",await R("__flood.shipGet()"))
        await R("__flood.freeze(true)")
        wp=[(87,-230),(150,-330),(168,-383),(210,-409),(248,-399),(287,-419),(307,-462),(320,-492),(343,-501),(358,-526),(355,-549),(343,-566),(317,-588),(274,-591),(240,-615)]; i=0; maxoff=0
        for _ in range(1400):
            g=await R("__flood.get()"); x,z,h,v=g['x'],g['z'],g['heading'],g['speed']
            wx,wz=wp[i]
            if math.hypot(wx-x,wz-z)<22 and i<len(wp)-1: i+=1; wx,wz=wp[i]
            hd=math.atan2(-(wx-x),-(wz-z)); e=(hd-h+math.pi)%(2*math.pi)-math.pi
            near=math.hypot(240-x,-615-z)<9
            k={"throttle":1 if (v<7 and not near) else 0,"turn":max(-1,min(1,3*e)),"space":near and v>0.3}
            await R("__flood.sim(0.2,%s)"%json.dumps(k))
            sg=await R("__flood.shipGet()"); maxoff=max(maxoff,sg['ch'])
            if near and abs(v)<.3: break
        g=await R("__flood.get()"); sg=await R("__flood.shipGet()"); print("sailed: ship at",round(g['x']),round(g['z']),"speed",round(g['speed'],2),"max off-axis",round(maxoff,1),"m (limit 15) aground:",sg['aground'])
        await R("__flood.freeze(false)"); await R("__flood.press('KeyE')")
        t0=time.time()
        while time.time()-t0<80:
            sg=await R("__flood.shipGet()")
            if sg['phase']>=1: break
            await pg.wait_for_timeout(300)
        await R("__flood.release('KeyE')"); print("anchor: ship phase",sg['phase'])
        await R("__flood.press('KeyE')")
        t0=time.time()
        while time.time()-t0<120:
            g=await R("__flood.get()")
            if g['ctl']=='boat': break
            await pg.wait_for_timeout(300)
        await R("__flood.release('KeyE')"); print("launch: ctl",g['ctl'],"afloat",g['afloat'],"onBoat",g['S']['onBoat'],"delivered",g['S']['delivered'])
        await R("__flood.freeze(true)")
        for o in ['pallets','famB','school']:
            await R(f"__flood.act('{o}')"); g=await R("__flood.get()"); print("act",o,[(x['id'],x['done']) for x in g['objs']],"done",g['done'])
        print("errors",errs[:5]); await b.close()
asyncio.run(main())
