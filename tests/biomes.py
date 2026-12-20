import os, pathlib
from playwright.sync_api import sync_playwright
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
os.makedirs('shots',exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 for name,vp in [('port',dict(width=390,height=844)),('land',dict(width=1280,height=720))]:
  p=b.new_page(viewport=vp,has_touch=True)
  errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  p.goto(pathlib.Path('index.html').resolve().as_uri()+'#test');p.wait_for_timeout(300)
  st=lambda n:p.evaluate(f'()=>{{for(let i=0;i<{n};i++)lalu.frame(1/30)}}')
  p.evaluate('lalu.start()');st(15);p.evaluate('lalu.skip()');st(10)
  for d in [560,760,1350,1720,1950]:
   p.evaluate(f'lalu.cheat({{d:{d},gap:13}})');st(int(os.environ.get('ST','50')))
   p.evaluate('lalu.cheat({gap:13})');p.evaluate('lalu.render()');p.screenshot(path=f'shots/b_{name}_{d}.png')
  p.evaluate('lalu.cheat({gap:0.3})');st(80);p.evaluate('lalu.render()');p.screenshot(path=f'shots/b_{name}_over.png')
  print(name,errs[:3])
 b.close()
