import asyncio, json, math, sys
from playwright.async_api import async_playwright
CURV={1:(30,150,9,64),2:(38,130,12,68),3:(52,118,16,55),4:(34,175,7,82),5:(24,210,5,95),6:(56,108,18,50)}
HALF={1:9,2:11,3:12,4:16,5:18,6:13}
def rx(l,z):
    a1,w1,a2,w2=CURV[l]
    return 0 if z<120 else a1*(1-math.cos((z-120)/w1))+a2*(1-math.cos((z-120)/w2))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for lvl in (1,3,6):
            pg=await b.new_page(viewport={"width":480,"height":270}); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(f"http://127.0.0.1:3000/?campaign={lvl}&debug#relief", wait_until="load"); await pg.wait_for_timeout(4500)
            R=pg.evaluate
            await R("__flood.toGarage()"); await pg.wait_for_timeout(300); await R("__flood.deploy()"); await R("__flood.freeze(true)")
            z0=1990; await R(f"__flood.placeTruck({rx(lvl,z0)},{z0},0)")
            maxoff=0; minsp=99; steps=0
            for _ in range(500):
                g=await R("__flood.get()"); x,z,h,v=g['x'],g['z'],g['heading'],g['speed']
                look=max(8,v*1.1+6); tz=z-look; tx=rx(lvl,tz)
                hd=math.atan2(-(tx-x),-(tz-z)); e=(hd-h+math.pi)%(2*math.pi)-math.pi
                k={"throttle":1 if v<14 else 0,"turn":max(-1,min(1,3.2*e))}
                await R("__flood.sim(0.1,%s)"%json.dumps(k))
                off=abs(x-rx(lvl,z)); maxoff=max(maxoff,off); 
                if g['z']<1900: minsp=min(minsp,v)
                if g['z']<1500: break
            g=await R("__flood.get()")
            print(f"L{lvl} road half {HALF[lvl]} m: drove z 1990->{g['z']:.0f}, max offset from centre {maxoff:.1f} m, min speed after warm-up {minsp:.1f} m/s, errors {errs[:2]}")
            await pg.close()
        await b.close()
ROAD=''
asyncio.run(main())
