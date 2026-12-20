import os
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')  # path to Chrome/Chromium
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 for name,vp in [('port',dict(width=390,height=844)),('land',dict(width=1280,height=720))]:
  p=b.new_page(viewport=vp,has_touch=True,is_mobile=name=='port')
  errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  p.goto(pathlib.Path('index.html').resolve().as_uri()+'#test');p.wait_for_timeout(300)
  st=lambda n:p.evaluate(f'()=>{{for(let i=0;i<{n};i++)lalu.frame(1/30)}}')
  def shot(t):p.evaluate('lalu.render()');p.screenshot(path=f'shots/m_{name}_{t}.png')
  st(5);shot('title')
  p.evaluate('lalu.start()');st(15);shot('intro_a');st(45);shot('intro_b');st(25);shot('intro_c')
  p.evaluate('lalu.skip()');st(30);shot('start')
  p.evaluate('lalu.cheat({gap:4})');st(4);shot('owner')
  p.evaluate('lalu.cheat({gap:13,pagla:5})');st(30);shot('pagla')
  p.evaluate('lalu.cheat({pagla:0})');p.evaluate('lalu.cheat({d:1300})');st(60);shot('late')
  p.evaluate('lalu.cheat({gap:0.5})');st(70);shot('over')
  print(name,errs)
 b.close()
