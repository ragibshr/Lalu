import os
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')  # path to Chrome/Chromium
import sys,pathlib
from playwright.sync_api import sync_playwright
f=sys.argv[1]; mode=sys.argv[2]; frames=int(sys.argv[3])
BOT='''(n)=>{const L=[-2.4,0,2.4];let log=[]
for(let i=0;i<n;i++){
 const s=lalu.s; if(s.state!=='run'){lalu.frame(1/30);continue}
 if(%s){
 const ahead=(l,from,to)=>lalu.objs.filter(o=>!o.done&&['fuchka','bench','dig','hay','sacks','goat','rickshaw','cng','police','garbage','legun','bus','truck','cowx','streamer','reporter','hawker','dalal','porter','band'].includes(o.kind)&&Math.abs(o.x-L[l])<1&&s.z-o.z>from&&s.z-o.z<to)
 const mine=ahead(s.lane,0,13)
 const near=mine.sort((a,b)=>b.z-a.z)[0]
 if(near){const d=s.z-near.z
  const safe=[0,1,2].filter(l=>Math.abs(l-s.lane)===1&&!ahead(l,-2,16).length)
  const solid=['rickshaw','cng','police','garbage','legun','bus','truck','cowx','streamer','reporter','hawker','dalal','porter','band'].includes(near.kind)
  if(solid){if(safe.length&&d<16)lalu.setLane(safe[0]-s.lane)}
  if(['dig','bench','hay','goat'].includes(near.kind)&&d<3.6&&d>1.5)lalu.jump()
  if(['fuchka','sacks'].includes(near.kind)&&d<3.8&&d>1.5){lalu.ram()}
  }
 }
 const g0=s.gap; lalu.frame(1/30); const t=lalu.s; if(t.gap<g0-1)log.push('hit@'+Math.round(t.dist)+':'+(near?near.kind:'?'))
}
return log}'''
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=900,height=600))
 errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(pathlib.Path(f).resolve().as_uri()+'#test');p.wait_for_timeout(300)
 p.evaluate('lalu.start()');p.evaluate('()=>{for(let i=0;i<20;i++)lalu.frame(1/30)}');p.evaluate('lalu.skip()')
 code=BOT%('true' if mode=='bot' else 'false')
 code=code.replace("const near=mine","var near=mine").replace("if(%s){","")
 done=0;logs=[]
 while done<frames:
  logs+=p.evaluate(code,600); done+=600
  s=p.evaluate('lalu.s'); print(done//30,'s',{k:round(v,1) if isinstance(v,float) else v for k,v in s.items()})
  if s['state']!='run':break
 p.evaluate('lalu.render()');p.screenshot(path='shots/bot_end.png')
 print(logs, errs[:3])
 b.close()
