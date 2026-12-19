from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
 p.on('pageerror',lambda e:print(e))
 p.goto(pathlib.Path('Lalu-Chase.html').resolve().as_uri())
 p.set_default_timeout(7000)
 p.wait_for_timeout(400)
 p.screenshot(path='/tmp/m.png')
 session=p.context.new_cdp_session(p)
 def press(els):
  pts=[]
  for j,el in enumerate(els):
   a=p.locator('#'+el).bounding_box()
   pts.append(dict(x=a['x']+a['width']/2,y=a['y']+a['height']*(.14 if j==0 else .5),id=j))
  session.send('Input.dispatchTouchEvent',dict(type='touchStart' if pts else 'touchEnd',touchPoints=pts))
 press(['run'])
 p.wait_for_function('document.querySelector("#total").textContent==="১"')
 print('crate ok')
 p.wait_for_function('document.querySelector("#note").textContent.includes("খড়ের গাদা")')
 print('hay blocked')
 press(['run','jump'])
 p.wait_for_function('document.querySelector("#pace").textContent==="লাফ"')
 p.wait_for_timeout(1400)
 press([])
 p.screenshot(path='/tmp/jumped.png')
 p.tap('#reset')
 assert p.inner_text('#total')=='০'
 print('reset ok')
