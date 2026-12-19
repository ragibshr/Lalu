from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess,tempfile
checks="""
window.check=()=>{
let check=(v,t)=>{if(!v)throw Error(t)}
let setup=()=>{
 $('reset').onclick()
 crowd.forEach(({root},i)=>root.position.set(12+i,0,8))
 crowd[0].root.position.set(0,0,2)
 crowd[1].root.position.set(0,0,6)
}
setup();activate(0);check(crowd[0].stun&&!crowd[1].stun&&cooldown[0]===3,'ram')
powers(.4);activate(0);check(cooldown[0]<3,'cooldown')
setup();activate(1);check(!crowd[0].stun&&crowd[1].stun&&cooldown[1]===5,'kick')
setup();activate(2);check(crowd[0].scared&&crowd[1].scared&&!crowd[2].stun&&cooldown[2]===10,'moo')
setup();activate(3);check(!wild,'early')
charge(100);activate(3);check(wild===8,'start')
powers(.05);check(crowd[0].stun&&crowd[1].stun,'push')
for(let i=0;i<160;i++)powers(.05)
check(!wild&&!aura.visible,'duration')
setup();check(cooldown.every(x=>!x)&&!fury,'reset')
return 'passed'
}
"""
with tempfile.TemporaryDirectory(dir='.') as directory,sync_playwright() as w:
 work=Path(directory)
 src=work/'test.js';src.write_text(Path('main.js').read_text()+checks)
 code=subprocess.check_output(['npx','--no-install','esbuild',str(src),'--bundle','--minify'])
 page=work/'index.html';page.write_bytes(Path('template').read_bytes()+code+b'</script>')
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 p=b.new_page(has_touch=True)
 p.goto(page.resolve().as_uri())
 print(p.evaluate('check()'))
 for x,y in [(320,568),(390,844),(800,390),(1366,768)]:
  p.set_viewport_size(dict(width=x,height=y))
  print(x,p.evaluate("""()=>{let controls=[...document.querySelectorAll('#actions button,#rage,#stick,#pause,#reset,#full')];return controls.flatMap((e,i)=>controls.slice(i+1).filter(f=>{let a=e.getBoundingClientRect(),b=f.getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top}).map(f=>e.id+' '+f.id))}"""))
 p.tap('#moo');p.wait_for_selector('#moo.waiting')
