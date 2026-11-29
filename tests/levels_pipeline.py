# Inspect campaign stage transitions and rescue objectives across the mission set.
import asyncio, sys, json, time
from playwright.async_api import async_playwright
lvl=sys.argv[1]
H={'boat':2.3,'kit0':.95,'stretcher0':.3,'stretcher10':.3,'trauma0':.6,'medkit0':.6}
def height(i):
    for k,v in [('lifejackets',.8),('food',.8),('generator',1.15),('fuel',1.05),('sacks',.95),('trauma',.6),('stretcher',.3),('kit',.95),('lights',1.5),('medkit',.6),('boat',2.3)]:
        if i.startswith(k): return v
    return 1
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
        await R("__flood.goto(4)"); await R("__flood.freeze(true)"); await R("__flood.S.released=true; __flood.enterCrane()")
        g=await R("__flood.get()"); print("items:",[(i['id'],i['loc']) for i in g['items']])
        async def lift(iid,dest):
            p=await R(f"__flood.itemPos('{iid}')"); h=height(iid)
            await R(f"__flood.craneSet({p[2]},{p[1]+h+.45})"); await R("__flood.craneTick(1.3,['KeyE'])")
            g=await R("__flood.get()")
            if g['cr']['lift']!=iid: return "not hooked: "+g['cr']['note']
            floor_y=5.9 if iid=='boat' else 4.2
            for _ in range(40):
                if (await R(f"__flood.itemPos('{iid}')"))[1]>floor_y: break
                await R("__flood.craneTick(0.5,['KeyW'])")
            tz=-107.6 if (iid=='boat' or dest=='boat') else -96.5
            if dest=='boat':
                bp=await R("__flood.itemPos('boat')"); tz=bp[2]
            for _ in range(80):
                g=await R("__flood.get()"); 
                if abs(g['cr']['tz']-tz)<.25: break
                await R("__flood.craneTick(0.4,['%s'])"%('KeyD' if g['cr']['tz']>tz else 'KeyA'))
            await R("__flood.craneTick(3.5,[])")
            tgt=0.25 if iid=='boat' else (0.8 if dest=='boat' else 1.3)
            for _ in range(80):
                if (await R(f"__flood.itemPos('{iid}')"))[1]<=tgt+.02: break
                await R("__flood.craneTick(0.4,['KeyS'])")
            await R("__flood.craneTick(1.3,['KeyE'])"); g=await R("__flood.get()")
            loc=[i['loc'] for i in g['items'] if i['id']==iid][0]
            return f"{iid}->{dest}: loc={loc} block='{g['cr']['block']}'"
        print(await lift('boat','water'))
        g=await R("__flood.get()"); print("afloat",g['afloat'])
        plan={'2':[('lifejackets0','boat'),('lifejackets1','boat'),('food10','apron'),('food11','apron')],
              '3':[('stretcher10','boat'),('trauma0','boat')],'5':[('generator0','boat'),('fuel10','boat'),('sacks11','boat')],
              '1':[('kit0','boat')],'4':[('kit0','boat')],'6':[('kit10','boat'),('medkit1','boat')]}[lvl]
        ids=[i['id'] for i in g['items']]
        for iid,dest in plan:
            if iid not in ids: print("(missing",iid,")"); continue
            print(await lift(iid,dest))
        g=await R("__flood.get()"); print("S after crane: aboard slots",g['S']['seat'],"onBoat",g['S']['onBoat'],"stock",g['S']['stock'],"stretcher",g['S']['stretcherAboard'])
        await R("__flood.freeze(false)")
        t0=time.time()
        while time.time()-t0<30:
            g=await R("__flood.get()")
            if g['stage']>=5: break
            await pg.wait_for_timeout(300)
        print("-> stage",g['stage'],g['ctl'])
        await R("__flood.freeze(true)")
        # objectives
        order={'1':['famA','school'],'2':['lj','famA','quay','food','school'],'3':['patient','clinic'],'4':['famA','famB','school'],'5':['pallets','famA','school'],'6':['famA','famB','school']}[lvl]
        for o in order:
            await R(f"__flood.act('{o}')"); g=await R("__flood.get()")
            print("act",o,"->",[(x['id'],x['done']) for x in g['objs']],"seat",g['S']['seat'],"delivered",g['S']['delivered'],"done",g['done'])
        await pg.wait_for_timeout(800)
        print("end card:",(await R("document.querySelector('#end')?.innerText||''")).replace("\n"," | ")[:260])
        print("errors",errs[:5]); await b.close()
asyncio.run(main())
