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
 press(['stick'])
 for i,s in enumerate(['হাঁটা','দৌড়','লাফ']):
  if i:press(['stick','run','jump'][:i+1])
  p.wait_for_function('s=>document.querySelector("#pace").textContent===s',arg=s)
  print(s)
 p.wait_for_function('document.querySelector("#count").textContent.includes("১")')
 press([])
 p.tap('#reset')
 p.set_viewport_size(dict(width=390,height=798))
 p.wait_for_timeout(500)
 p.screenshot(path='/tmp/port.png')
 print(p.inner_text('body'))
 for x,y in [(320,568),(360,800),(412,915),(844,390),(1366,768)]:
  p.set_viewport_size(dict(width=x,height=y))
  assert p.evaluate("""()=>{let boxes=['stick','jump','run','stats','hud','reset','pause','full'].map(id=>document.getElementById(id).getBoundingClientRect());return boxes.every(a=>a.x>=0&&a.right<=innerWidth&&a.bottom<=innerHeight)&&boxes[0].right<boxes[2].left}""")
 p.set_viewport_size(dict(width=360,height=800))
 p.keyboard.down('ArrowRight')
 p.wait_for_timeout(1400)
 p.keyboard.up('ArrowRight')
 p.mouse.move(110,310);p.mouse.down();p.mouse.move(340,310,steps=4);p.mouse.up()
 p.wait_for_timeout(100)
 print(p.locator('#pointer').inner_text())
 p.tap('#pause');assert p.inner_text('#pause')=='▶'
 p.tap('#pause');p.tap('#reset')
