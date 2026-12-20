import * as T from 'three'
const {sin,cos,PI}=Math,tau=2*PI,V=T.Vector3
const scene=new T.Scene,c=new T.PerspectiveCamera(33,1,.05,80),r=new T.WebGLRenderer({alpha:true,antialias:true})
document.body.prepend(r.domElement);r.setPixelRatio(Math.min(devicePixelRatio,1.6))
scene.add(new T.HemisphereLight(0xfff6ea,0xffcebb,1.65))
for(let [x,y,z,p] of [[5,8,4,2],[-4,4,-5,2.6]]){let l=new T.DirectionalLight(0xfff7e3,p);l.position.set(x,y,z);scene.add(l)}
function put(p,o,x,y,z){o.position.set(x,y,z);p.add(o);return o}
function group(p,x=0,y=0,z=0){return put(p,new T.Group,x,y,z)}
function mesh(p,g,col,x=0,y=0,z=0){return put(p,new T.Mesh(g,new T.MeshStandardMaterial({color:col,flatShading:true,roughness:.72,side:T.DoubleSide})),x,y,z)}
function oval(p,col,x,y,z,a,b,d){let o=mesh(p,new T.SphereGeometry(1,18,12),col,x,y,z);o.scale.set(a,b,d);return o}
function line(p,col,pts){let path=new T.CatmullRomCurve3(pts.map(v=>new V(...v))),arr=[],idx=[],N=pts.length*4,F=path.computeFrenetFrames(N,false)
for(let j=0;j<=N;j++){let u=j/N*(pts.length-1),i=Math.min(pts.length-2,Math.floor(u)),a=T.MathUtils.lerp(pts[i][3],pts[i+1][3],u-i)
for(let k=0;k<12;k++){let b=tau*k/12;arr.push(...path.getPointAt(j/N).addScaledVector(F.normals[j],a*cos(b)).addScaledVector(F.binormals[j],a*sin(b)).toArray());let m=j*12+k,n=j*12+(k+1)%12;if(j)idx.push(m-12,n-12,m,n-12,n,m)}}
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,col)}
let red=0xb8381b,light=0xd74b22,dark=0x78201a,black=0x301822,cream=0xffcf91,gold=0xffb32b
let bull=group(scene),body=group(bull,0,1.65),head=group(body,1.34,.49),tail=group(body,-1.25,.37),bell=group(body,1.29,-.51),legs=[],ears=[],eyes=[]
oval(body,red,0,0,0,1.46,.79,.72)
oval(body,light,.59,.58,0,.49,.54,.47)
oval(body,red,.94,.19,0,.62,.78,.62).rotation.z=-.48
oval(body,0xb43817,.89,-.3,0,.4,.52,.35)
let collar=mesh(body,new T.TorusGeometry(.737,.075,8,36),0x007e79,1.06,.17);collar.rotation.y=PI/2;collar.rotateX(.35)
mesh(bell,new T.CylinderGeometry(.08,.16,.21,12),gold,0,-.11)
oval(bell,0xb56c19,0,-.225,0,.075,.064,.075)
oval(head,red,.12,.04,0,.64,.68,.63)
oval(head,light,.41,-.12,0,.46,.46,.53)
oval(head,cream,.54,-.36,0,.44,.32,.55)
oval(head,0xf49677,.836,-.31,0,.19,.199,.408)
for(let s of [-1,1]){
 oval(head,0x592030,1,-.31,s*.197,.041,.074,.084)
 line(head,0x48161b,[[.92,-.506,0,.012],[.86,-.52,.24*s,.019],[.68,-.46,.47*s,.021],[.61,-.39,.519*s,.004]])
 let eye=group(head,.586,.068,.34*s);eye.rotation.y=-s*.53;eyes.push(eye)
 oval(eye,0xfff9ec,0,0,0,.107,.208,.157)
 oval(eye,0x81330c,.074,0,-.025*s,.068,.15,.112)
 oval(eye,0x210f18,.11,.008,-.025*s,.05,.119,.083)
 oval(eye,0xffffff,.15,.072,-.052*s,.022,.038,.033)
 line(head,0x451621,[[.676,.217,.186*s,.021],[.571,.325,.337*s,.063],[.394,.33,.52*s,.012]])
 let ear=group(head,-.109,.214,.47*s);ears.push(ear)
 oval(ear,red,0,-.1,.32*s,.113,.19,.46).rotation.x=.39*s
 oval(ear,0xf28570,.057,-.12,.36*s,.066,.128,.359).rotation.x=.39*s
 line(head,cream,[[-.11,.418,.347*s,.169],[-.118,.54,.575*s,.123],[-.109,.751,.68*s,.074],[-.04,.914,.64*s,.003]])
 line(head,black,[[-.109,.751,.68*s,.075],[-.08,.84,.68*s,.044],[-.04,.916,.64*s,.001]])
 for(let a of [-1,1]){
 let x=.835*a,z=.39*s
 oval(body,red,x,-.039,z,.484,.715,.356)
 let leg=group(body,x,-.23,z),lower=group(leg,0,-.67),foot=group(lower,0,-.56)
 legs.push({leg,lower,foot,a,s})
 line(leg,red,[[0,.19,0,.28],[.035*a,-.28,0,.23],[0,-.67,0,.132]])
 oval(lower,red,0,0,0,.145,.15,.145)
 line(lower,light,[[0,0,0,.13],[-.041,-.23,0,.105],[0,-.46,0,.112]])
 line(lower,cream,[[0,-.4,0,.116],[0,-.55,0,.129]])
 for(let t of [-1,1])oval(foot,black,.036,-.066,t*.073,.189,.128,.078)
 }}
for(let i=-2;i<=2;i++){let z=.14*i;line(head,i%2?0xa92b10:0xd44c13,[[.056,.59,z,.099],[.296,.70,z,.137],[.5,.56,z-.063,.101],[.58,.42,z-.15,.006]])}
line(tail,red,[[0,0,0,.079],[-.35,-.13,0,.053],[-.54,.079,0,.042],[-.65,.39,0,.035]])
line(tail,dark,[[-.65,.39,0,.038],[-.769,.512,0,.114],[-.999,.488,0,.07],[-1.13,.6,0,.001]])
let shadow=oval(scene,0x924b27,0,-.04,0,1.88,.028,.788);shadow.material.transparent=true;shadow.material.opacity=.17
bull.name="Lalu"
let mode=1,time=0,frozen=false
function pose(t,m){
 let run=m===2,q=t*tau,b=m?sin(2*q)*.047:sin(q)*.016
 body.position.y=1.65+b+(run?.125*(1-cos(q)):0)
 body.rotation.z=run?.085*sin(q):0
 head.rotation.z=(m?.058*cos(2*q):.036*sin(q))-(run?.27:.07)
 head.rotation.y=m?0:.18*sin(q)
 tail.rotation.y=.52*sin(q);bell.rotation.z=.34*sin(2*q)
 ears.forEach((o,i)=>{o.rotation.x=.145*sin(2*q+i)})
 eyes.forEach(o=>o.scale.y=Math.max(.055,1-Math.pow(Math.max(0,cos(q)),84)))
 for(let {leg,lower,foot,a,s} of legs){
 let phase=q+(run?(s*.61+a*1.28):((s<0?PI:0)+(a>0?PI/2:0)))
 let u=m?(run?.84:.46)*sin(phase):0
 let flex=m?(a>0?-1:1)*(run?1.1:.62)*Math.max(0,cos(phase)):0
 if(!run){
let dx=m?.464*sin(phase):0,dy=body.position.y-.23-.19-(m?.245*Math.max(0,cos(phase)):0)
let reach=Math.min(1.23,Math.hypot(dx,dy))
flex=-a*Math.acos(Math.max(-1,Math.min(1,(reach*reach-.67**2-.56**2)/(2*.67*.56))))
u=Math.atan2(dx,dy)-Math.atan2(.56*sin(flex),.67+.56*cos(flex))+.42*flex
}
leg.rotation.z=u-flex*.42;lower.rotation.z=flex;foot.rotation.z=-u-flex*.58
 }
 if(run){
 let pitch=body.rotation.z
 let gap=Math.min(...legs.map(({leg,lower})=>body.position.y+leg.position.x*sin(pitch)-.23*cos(pitch)-.67*cos(pitch+leg.rotation.z)-.56*cos(pitch+leg.rotation.z+lower.rotation.z)-.19))
 body.position.y+=.105*Math.max(0,-cos(q))**3-gap
 }
}
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id),clamp=T.MathUtils.clamp
scene.background=new T.Color(0x81d6fa);scene.fog=new T.FogExp2(0xfff9d8,.013)
function size(){c.aspect=innerWidth/innerHeight;c.fov=c.aspect<1?65:49;c.updateProjectionMatrix();r.setSize(innerWidth,innerHeight)}
size();onresize=size
let world=group(scene),seed=73
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function box(p,color,x,y,z,a,b,d){return mesh(p,new T.BoxGeometry(a,b,d),color,x,y,z)}
function blob(p,color,x,y,z,a,b,d){let o=mesh(p,new T.DodecahedronGeometry(1),color,x,y,z);o.scale.set(a,b,d);return o}
box(world,0x81b54c,0,-.23,0,170,.4,170)
function lane(x,z,w,d,h){
 box(world,0xdba560,x,h-.05,z,w,.1,d)
}
lane(0,0,50,10,-.009)
for(let x of [-20,0,20]){
 lane(x,x?0:15,10,x?61:30,-.006)
 for(let s of [-1,1])for(let z=-29;z<=29;z+=2){
 if(Math.abs(z)<5||(!x&&z<0))continue
 box(world,z%4===1?0xffedb2:0xb96b36,x+s*4.92,.045,z,.18,.12,1.99)
 }
}
for(let x=-14;x<=14;x+=2)for(let z of [-4.92,4.92])if(z<0||Math.abs(x)>4)box(world,0xffefb6,x,.035,z,1.94,.1,.17)
for(let i=0;i<430;i++){
 let x=rand()*60-30,z=rand()*60-30
 if(Math.abs(z)<5||Math.abs(Math.abs(x)-20)<5||Math.abs(x)<5&&z>0)blob(world,0xcf9554,x,-.02,z,.13+rand()*.4,.031,.1)
 else blob(world,0x719f38,x,0,z,.66,.07,.53)
}
for(let j=0;j<4;j++){
 let edge=group(world);edge.rotation.y=j*PI/2
 for(let i=-32;i<=32;i+=4){
 box(edge,0xaf6232,i,.76,-32,.22,1.56,.22)
 if(i<32)for(let h of [.5,1.19])box(edge,0xf2bb66,i+2,h,-32,4,.15,.14)
 let tree=group(edge,i+rand()*3,0,-39-rand()*9)
 box(tree,0x784123,0,2,0,.6,4,.6)
 for(let k=-1;k<=1;k++)blob(tree,[0x298657,0x519d37,0x74b736][k+1],k*1.4,4+rand()*3,0,2.6,2.6,2.6)
 blob(edge,0x6da58b,i,-1,-59,12,5+rand()*9,11)
 if(i%12===0){
 let hut=group(edge,i,0,-36)
 box(hut,i?0xffca74:0x66bcaf,0,1.6,0,6,3.2,4)
 for(let s of [-1,1]){
 box(hut,0xc84e31,0,3.67,s*1.21,7,.2,2.95).rotation.x=s*.45
 box(hut,0x285451,s*1.85,1.77,2.03,1.1,1,.1)}
 box(hut,0x703920,0,1.15,2.03,1.25,2.3,.1)
 }
 }
 for(let i=0;i<7;i++)blob(edge,0xffffff,rand()*82-41,9+rand()*6,-50,6,1.6,3)
}
for(let z of [-27]){
 for(let s of [-1,1])box(world,0x804534,s*14,3,z,.16,6,.16)
 box(world,0x935029,0,5.72,z,28,.045,.045)
 for(let i=-13;i<=13;i++)mesh(world,new T.ConeGeometry(.49,1,3),[0xf54044,0xffbd03,0x009b99][(i+15)%3],i,5.24,z).rotation.x=PI
}
const shops=[],heads=[],signs=new Map(),wood=0x834221,bamboo=0xd59441
function sign(parent,text,color,x,y,z,width,height){
 let key=text+color
 if(!signs.has(key)){
 let cv=document.createElement('canvas');cv.width=512;cv.height=128
 let ctx=cv.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,512,128)
 ctx.strokeStyle='#ffdf92';ctx.lineWidth=7;ctx.strokeRect(7,7,498,114)
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 78px sans-serif';ctx.fillStyle='#fff9da';ctx.fillText(text,256,69,459)
 let tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
 signs.set(key,new T.MeshBasicMaterial({map:tx}))
 }
 put(parent,new T.Mesh(new T.PlaneGeometry(width,height),signs.get(key)),x,y,z)
}
function compact(root){
 root.updateMatrixWorld(true)
 let inv=root.matrixWorld.clone().invert(),pieces=[]
 root.traverse(o=>{if(!o.isMesh)return
 let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 let colors=new Float32Array(g.attributes.position.count*3)
 for(let i=0;i<colors.length;i+=3)o.material.color.toArray(colors,i)
 g.setAttribute('color',new T.BufferAttribute(colors,3));pieces.push(g)})
 root.clear();root.add(new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide})))
}
function cow(p,x,z,coat,scale){
 blob(p,0x925a30,x,.05,z,.8,.024,1.48);let cow=group(p,x,0,z);cow.scale.setScalar(scale)
 cow.rotation.y=x<0?.2:-.28
 blob(cow,coat,0,1.42,0,.65,.74,1.24)
 blob(cow,coat,0,1.96,.49,.46,.61,.53)
 for(let a of [-1,1])for(let b of [-1,1]){
 box(cow,coat,a*.34,.67,b*.66,.22,1.17,.28)
 box(cow,0x3c2522,a*.34,.13,b*.66,.24,.25,.31)}
 let h=group(cow,0,1.83,.84)
 blob(h,coat,0,.07,.3,.55,.63,.53)
 blob(h,0xeeb891,0,-.19,.69,.4,.28,.27)
 box(h,0xc53316,0,-.31,.12,.92,.13,.32)
 for(let a of [-1,1]){
 blob(h,0x301921,a*.236,.16,.715,.085,.11,.06)
 blob(h,0x43232a,a*.16,-.18,.913,.065,.052,.035)
 blob(h,coat,a*.54,.23,.22,.36,.135,.16).rotation.z=-a*.39
 mesh(h,new T.ConeGeometry(.119,.49,7),cream,a*.35,.68,.21).rotation.z=-a*.42}
 compact(h);cow.remove(h);compact(cow);cow.add(h);heads.push(h)
}
function shop(x,z,yaw,k){
 let root=group(scene,x,0,z),p=group(root);root.rotation.y=yaw
 let tone=[0xe64026,0x008f85,0xeb8825,0x4073aa,0xa83632][k]
 let title=['তাজা সবজি','ফলের দোকান','চায়ের আড্ডা','মাছ বাজার','গরুর হাট'][k]
 let side=Math.abs(sin(yaw))>.5
 shops.push({root,x,z,w:side?1.98:3.12,d:side?3.12:1.98})
 box(p,0xb28549,0,.014,0,6.55,.032,4.18)
 for(let a of [-1,1]){
 for(let b of [-1,1])box(p,bamboo,2.9*a,1.95,b*1.57,.13,3.9,.13)
 box(p,wood,0,3.64,1.6*a,6.25,.14,.14)
 }
 for(let a of [-1,1])for(let j=0;j<4;j++)box(p,0x9d652e,a*2.9,.66+j*.85,1.57,.16,.058,.16)
 for(let j=0;j<12;j++){
 let col=j%2?tone:0xffedbe
 box(p,col,(j-5.5)*.54,4,0,.545,.095,4.28).rotation.x=.16
 box(p,col,(j-5.5)*.54,3.46,2.08,.545,.46,.085)
 }
 box(p,wood,0,3.91,2.2,3.83,1,.09)
 if(k===4){
 for(let y of [.55,1.12])for(let a of [-1,1]){
 box(p,bamboo,0,y,1.62*a,6,.105,.105)
 box(p,bamboo,2.9*a,y,0,.11,.105,3.23)}
 for(let j=-1;j<=1;j++)box(p,wood,2.6*j,.79,1.62,.13,1.58,.14)
 }else{
 box(p,0x885537,0,1.65,-1.65,5.87,3.32,.1)
 box(p,wood,0,.57,1.04,5.67,1.14,1.21)
 box(p,bamboo,0,1.15,1.04,5.9,.14,1.46)
 for(let i=-6;i<=6;i++)box(p,i%2?tone:0xe19a54,i*.43,.59,1.665,.425,1,.032)
 for(let i=-2;i<=2;i++){
 if(k===2){
 box(p,bamboo,0,1.94,-1.44,5.5,.1,.43)
 mesh(p,new T.CylinderGeometry(.12,.13,.49,8),[0xc42e1b,0xffbf31,0x007d76][(i+2)%3],i,2.22,-1.38)
 mesh(p,new T.CylinderGeometry(.14,.098,.24,8),0xfaf1da,i*.83,1.34,1.42)
 }else{
 mesh(p,new T.CylinderGeometry(.59,.43,.31,9),0xbc7530,i*1.11,1.35,1.05)
 for(let j=0;j<7;j++){
 let a=j*tau/6,X=i*1.11+(j===6?0:.31)*cos(a),Z=1.05+(j===6?0:.31)*sin(a)
 let col=k===3?0x94ced9:(k===0?[0x76ac28,0xcf3320,0x652252,0xff7823,0x32893c]:[0xe74924,0xffb11c,0x789725,0xfbd130,0x428846])[i+2]
 blob(p,col,X,1.53+(j===6?.21:0),Z,.184,.18,k===3?.38:.2)
 }}
 }
 if(k===2){blob(p,0x485d68,0,1.58,.82,.43,.43,.44);box(p,0x485d68,.4,1.7,.82,.5,.15,.15).rotation.z=.68}
 }
 compact(p)
 sign(root,title,k===4?'#a22a22':'#07534a',0,3.91,2.26,3.75,.94)
 if(k===4){cow(root,-1.36,0,x<0?0x6f3422:0xe6c58f,.99);cow(root,1.32,0,x>0?0x533126:0xffefd7,.86)}
}
for(let s of [-1,1]){
 shop(7.4*s,18,-s*PI/2,s<0?4:0)
 shop(7.4*s,9,-s*PI/2,s<0?2:1)
 shop(10*s,-7.6,0,s<0?3:4)
 shop(27.5*s,-14,-s*PI/2,s<0?4:2)
 shop(27.5*s,13,-s*PI/2,s<0?1:3)
 shop(12*s,-19,s*PI/2,s<0?0:1)
 shop(12*s,24,s*PI/2,s<0?2:4)
}
let arches=[];for(let z of [10]){
 const arch=group(scene,0,0,z);arches.push(arch)
 for(let a of [-1,1])box(arch,bamboo,4.65*a,2.99,0,.115,6,.115)
 box(arch,wood,0,5.88,0,9.5,.105,.13)
 for(let i=-7;i<=7;i++)mesh(arch,new T.ConeGeometry(.34,.74,3),[0xb81926,0xffb300,0x007b64][(i+9)%3],i*.6,5.48,0).rotation.x=PI
}
sign(arches[0],'লালুর হাট','#07534a',0,6.69,0,5.65,1.46)
for(let x of [-10,10])for(let z of [-26,26]){
 box(world,wood,x,4,z,.19,8,.19)
 for(let j=0;j<8;j++){let leaf=group(world,x,8,z);leaf.rotation.y=j*PI/4
 blob(leaf,j%2?0x226d37:0x499435,1.39,0,0,1.83,.25,.57).rotation.z=-.29}}
function marketStep(){
 for(let h of heads){h.rotation.x=.12+.16*sin(time*1.8+h.id);h.rotation.y=.16*cos(time+h.id)}
 for(let q of shops){
 let dx=pos.x-q.x,dz=pos.z-q.z
 let px=q.w+1.01-Math.abs(dx),pz=q.d+1.01-Math.abs(dz)
 if(px>0&&pz>0){if(px<pz)pos.x+=Math.sign(dx||1)*px;else pos.z+=Math.sign(dz||1)*pz}
 }
}
function sight(){
 for(let a of arches){
 let dz=a.position.z-pos.z,t=dz/(c.position.z-pos.z||.00001)
 a.visible=!(t>.1&&t<1.15&&Math.abs(pos.x+t*(c.position.x-pos.x))<6)
 }
 for(let q of shops){
 q.root.visible=true
 for(let i=1;i<=12;i++){
 let t=i/12
 if(Math.abs(pos.x+(c.position.x-pos.x)*t-q.x)<q.w+.72&&Math.abs(pos.z+(c.position.z-pos.z)*t-q.z)<q.d+.72){q.root.visible=false;break}
 }
 }
}

compact(world)
shadow.position.y=.019;shadow.material.opacity=.38;shadow.material.color.set(0x374927)
let gates=[[0,17],[0,6],[0,0],[0,0],[0,0]].map(([x,z])=>{
 let o=group(scene,x,2,z)
 let ring=mesh(o,new T.TorusGeometry(2.45,.135,8,48),gold);ring.material.emissive.set(0x9b4a00)
 for(let s of [-1,1])box(o,0xfff1b4,s*2.45,0,0,.31,.43,.31)
 return o})
let stick=$('stick'),run=$('run'),keys={},sx=0,sy=0,sid=null,drag=null,yaw=0,vy=0,speed=0,angle=0,boost=false,prev=0,timeout=5,won=false
let stamina=100,timer=0,zoom=0,manual=0,anchor=null,lastX=0,tired=false
const bn=n=>String(n).replace(/\d/g,x=>'০১২৩৪৫৬৭৮৯'[x])
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('পুরো স্ক্রিন চালু হয়নি')}}
function note(s,t=2){$('note').textContent=s;timeout=t}
let obstacles=[],pieces=[],ground=0,impact=0,broken=0,blocked=false
function obstacle(x,z,hay){
 const o=group(scene,x,0,z),w=hay?1.75:.85,h=hay?1.02:1.28,d=hay?.58:.7
 const base=blob(o,0x668b35,0,.018,0,w*1.25,.041,d*1.41)
 if(hay){
 for(let i=0;i<5;i++) box(o,[0xdb8d20,0xffbe36,0xf8ac25,0xe6a02b,0xffce53][i],0,.11+i*.2,0,3.5-i*.045,.205,1.13)
 for(let s of [-1,1])box(o,0x84552a,s*.97,.52,0,.105,1.04,1.18)
 }else{
 for(let s of [-1,1]){
 for(let i=0;i<3;i++)box(o,i===1?0xb2612c:0xe6974d,0,.22+i*.37,s*.65,1.7,.32,.1)
 box(o,0x914620,s*.77,.57,0,.14,1.14,1.29)
 box(o,0xffca76,0,.59,s*.715,1.78,.14,.067).rotation.z=.54*s
 }
 for(let k=-1;k<=1;k++)for(let t of [-1,1])blob(o,(k+t)%2?0xf94319:0x67af22,k*.485,1.09,t*.26,.27,.27,.27)
 }
 obstacles.push({o,x,z,w,h,d,hay,base})
}
for(let [x,z] of [[0,12],[-11,0],[11,0],[-20,-16],[20,-16],[-20,16],[20,16],[3.7,23]])obstacle(x,z,false)
for(let [x,z] of [[-3.4,5],[3.5,18],[-20,-7],[20,-7],[20,7],[-20,7]])obstacle(x,z,true)
function restore(){
 for(let q of pieces){q.node.position.copy(q.start);q.node.rotation.copy(q.rot);q.node.visible=true}
 pieces=[];ground=impact=broken=0;blocked=false
 for(let a of obstacles){a.o.visible=true;a.base.visible=true;a.down=false}
 $('total').textContent='০'
}
function smash(a){
 a.down=true;impact=.15;if(!a.hay)broken++;charge(25);$('total').textContent=bn(broken)
 note(a.hay?'খড় ছিটকে গেল!':'বাক্স ভাঙল!  +১',.7)
 for(let node of a.o.children)if(node!==a.base){
 let push=3+rand()*6
 pieces.push({node,start:node.position.clone(),rot:node.rotation.clone(),v:new V(push*sin(angle)+rand()*6-3,2+rand()*6,-push*cos(angle)+rand()*6-3),spin:rand()*12-6,life:2.7})
 }
 a.base.visible=false
}
function collisions(dt){
 impact=Math.max(0,impact-dt)
 for(let q of pieces)if(q.life>0){
 q.life-=dt;let n=q.node;n.position.addScaledVector(q.v,dt);q.v.y-=18*dt
 n.rotation.z+=dt*q.spin;n.rotation.x+=dt*q.spin*.6
 if(n.position.y<.23){n.position.y=.23;q.v.y=Math.abs(q.v.y)*.32;q.v.x*=.77;q.v.z*=.77;q.spin*=.72}
 if(q.life<=0)n.visible=false
 }
 let last=pos.y,stop=false
 ground=0;vy-=21*dt;pos.y+=vy*dt
 for(let a of obstacles){
 if(a.down)continue
 let dx=pos.x-a.x,dz=pos.z-a.z
 let nx=dx-clamp(dx,-a.w,a.w),nz=dz-clamp(dz,-a.d,a.d),dist=Math.hypot(nx,nz)
 if(dist>=1.09)continue
 if(last>=a.h-.001||pos.y>=a.h){ground=a.h;continue}
 smash(a)
 }
 if(pos.y<=ground){pos.y=ground;vy=0}
}

function jump(){if(!choosing&&!frozen&&bull.position.y===ground&&vy===0)vy=8.7}
function clear(){sx=sy=0;keys={};sid=drag=null;boost=false;run.className='';$('knob').style.transform=''}
function pause(){if(finished||choosing)return;frozen=!frozen;clear();$('pause').textContent=frozen?'▶':'❚❚';note(frozen?'বিরতি • ▶ চাপো':'',0)}
$('pause').onclick=pause
function score(){let n=passed;$('count').textContent='◎ '+n.toLocaleString('bn')+'/৫';if(n===5&&!won){won=true;note('পাঁচটি গেট পার! আবার খেলতে ↻ চাপো',6)}}
$('reset').onclick=()=>{resetCrowd();restore();clear();if(frozen)pause();resetRoad();bull.position.set(0,0,26);stamina=100;timer=manual=zoom=0;anchor=null;tired=false;speed=angle=yaw=vy=0;won=false;score();note('',0)}
let caught=0,finished=false
const spawns=[[-2,29],[3,29],[-9,2],[9,2],[18,-12],[-18,12]]
const crowd=spawns.map(([x,z],i)=>{
 const root=group(scene,x,0,z),torso=group(root),limbs=[]
 const skin=[0xc97745,0xdb945a,0x975532][i%3],hair=0x271924,shirt=[0xffe4ad,0x008f90,0xed5830,0x354ca2,0xfaa52a,0xbd3963][i]
 const cloth=i%2?0x333850:0x00705c
 blob(torso,shirt,0,1.34,0,.45,.62,.32)
 mesh(torso,new T.CylinderGeometry(.31,.39,.44,10),cloth,0,.91,0)
 for(let y of [.78,.86])mesh(torso,new T.CylinderGeometry(.399,.399,.033,10),0xeee4bc,0,y,0)
 blob(torso,skin,0,2,0,.425,.455,.395)
 blob(torso,hair,0,2.23,-.05,.46,.31,.42)
 blob(torso,skin,0,1.98,.38,.073,.066,.08)
 blob(torso,0x641321,0,1.84,.344,.105,.08,.032)
 for(let s of [-1,1]){
 blob(torso,skin,s*.38,2,0,.088,.114,.075)
 blob(torso,0xfff9de,s*.145,2.06,.338,.095,.11,.052)
 blob(torso,hair,s*.142,2.06,.383,.045,.068,.026)
 box(torso,hair,s*.145,2.16,.363,.2,.043,.053).rotation.z=.37*s
 if(!i)blob(torso,hair,.091*s,1.91,.376,.129,.055,.05).rotation.z=-s*.31
 const arm=group(root,s*.39,1.61,0),leg=group(root,s*.179,.84,0)
 box(arm,shirt,0,-.178,0,.204,.41,.24)
 box(arm,skin,0,-.45,.13,.15,.18,.4).rotation.x=.57
 blob(arm,skin,0,-.33,.36,.12,.128,.13)
 if(!i&&s===1)for(let j=0;j<3;j++)mesh(arm,new T.TorusGeometry(.31,.028,5,16),0xd78a30,0,-.56,.43+j*.046)
 box(leg,skin,0,-.41,0,.184,.69,.2)
 box(leg,hair,0,-.733,.067,.23,.142,.37)
 compact(leg);compact(arm);limbs.push({leg,arm,s})
 }
 if(!i){box(torso,0xe6251e,-.25,1.47,.265,.16,.74,.123);for(let y of [1.18,1.25,1.74])box(torso,cream,-.25,y,.331,.16,.035,.02)}
 compact(torso)
 let sh=blob(root,0x885a31,0,.03,0,.58,.028,.43)
 root.scale.setScalar(i?1:1.14)
 return {root,torso,limbs,phase:i,pace:[3.55,3.05,3.25,3.02,3.35,3.25][i]}
})
// Shared shortest-path field around stalls, intact boxes and bales.
const N=121,nav=new Int16Array(N*N),queue=new Int32Array(N*N)
const walls=[...shops,...obstacles],cell=(x,z)=>Math.round(x*2+60)+N*Math.round(z*2+60)
const free=(x,z)=>Math.abs(x)<=30&&Math.abs(z)<=30&&!walls.some(o=>!o.down&&Math.abs(x-o.x)<o.w+.48&&Math.abs(z-o.z)<o.d+.48)
let last=-1,lastBroken=-1
function routes(){
 let start=cell(pos.x,pos.z)
 if(start===last&&lastBroken===broken)return
 last=start;lastBroken=broken
 nav.fill(30000)
 for(let o of walls)if(!o.down){
 for(let row=Math.ceil(60+2*(o.z-o.d-.5));row<=60+2*(o.z+o.d+.5);row++)
 for(let col=Math.ceil(60+2*(o.x-o.w-.5));col<=60+2*(o.x+o.w+.5);col++)
 nav[row*N+col]=-1
 }
 let end=0
 if(nav[start]===-1){
 for(let j=0;j<nav.length;j++)if(nav[j]>0&&Math.hypot(j%N-60-pos.x*2,Math.floor(j/N)-60-pos.z*2)<4){queue[end++]=j;nav[j]=0}
 }
 if(!end){queue[end++]=start;nav[start]=0}
 for(let h=0;h<end;h++){
 let j=queue[h]
 for(let k of [j-1,j+1,j-N,j+N])if(nav[k]===30000&&Math.abs(k%N-j%N)<=1){nav[k]=nav[j]+1;queue[end++]=k}
 }
}
const skills=['ram','kick','moo'],labels=['গুঁতা','লাথি','হাম্বা'],waits=[3,5,10]
let cooldown=[0,0,0],fury=0,wild=0,attack=-1,life=0,ac
const wave=mesh(scene,new T.RingGeometry(.95,1,64),gold)
wave.rotation.x=-PI/2;wave.material.transparent=true;wave.visible=false
const aura=mesh(bull,new T.TorusGeometry(1.66,.056,6,48),0xff6a00,0,.14,0)
aura.rotation.x=PI/2;aura.visible=false;aura.material.emissive.set(0xff4400)
function sound(k){
 try{
 ac??=new AudioContext();ac.resume()
 const now=ac.currentTime
 for(let j=1;j<=3;j++){
 let osc=ac.createOscillator(),gain=ac.createGain(),dur=[.24,.19,1.12,.66][k]
 osc.type=k===2?'sawtooth':'triangle'
 osc.frequency.setValueAtTime([190,285,92,125][k]*j,now)
 osc.frequency.exponentialRampToValueAtTime((k===2?153:k===3?300:85)*j,now+dur*.29)
 osc.frequency.exponentialRampToValueAtTime((k===2?82:k===3?500:40)*j,now+dur)
 gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.085/j,now+.03)
 gain.gain.exponentialRampToValueAtTime(.001,now+dur)
 let low=ac.createBiquadFilter();low.frequency.value=650
 osc.connect(low).connect(gain).connect(ac.destination);osc.start();osc.stop(now+dur)
 }
 }catch{}
}
function charge(n){if(!wild)fury=Math.min(100,fury+n)}
function resetPowers(){
 cooldown.fill(0);wild=life=fury=0;attack=-1
 for(let o of crowd){o.stun=0;o.root.rotation.x=0;o.root.position.y=0}
 wave.visible=aura.visible=false
}
function repel(o,k){
 let dx=o.root.position.x-pos.x,dz=o.root.position.z-pos.z,d=Math.hypot(dx,dz)||.001
 let front=(dx*sin(angle)-dz*cos(angle))/d
 if(d>[3.95,3.55,7,2.45][k]||(k===0&&front<.16)||(k===1&&front>-.16))return false
 if(k!==2)for(let j=1;j<6;j++)if(shops.some(a=>Math.abs(pos.x+dx*j/6-a.x)<a.w&&Math.abs(pos.z+dz*j/6-a.z)<a.d))return false
 o.stun=k===2?2.5:1.45;o.span=o.stun;o.scared=k===2
 o.px=dx/d;o.pz=dz/d
 charge(12);return true
}
function activate(k){
 if(choosing||turnTime||frozen||finished||wild&&k===3)return
 if(k===3){
 if(fury<100){note('বাক্স ভাঙো, গেট পার হও বা ধাওয়া ঠেকাও',1.5);return}
 wild=8;fury=caught=0;stamina=100;cooldown.fill(0);sound(3);note('পাগলা মোড! ৮ সেকেন্ড',1.4);return
 }
 if(cooldown[k]||life>.25)return
 timer=timer||.001;attack=k;life=.59;cooldown[k]=waits[k];sound(k)
 let hits=0
 for(let o of crowd)if(repel(o,k))hits++
 if(k!==2){
 for(let a of obstacles)if(!a.down&&!a.hay){
 let x=a.x-pos.x,z=a.z-pos.z
 if(Math.hypot(x,z)<3.9&&(x*sin(angle)-z*cos(angle))*(k?-1:1)>1)smash(a)
 }
 impact=.17
 }
 if(hits)caught=0
 note(labels[k]+(hits?' • '+bn(hits)+' জন সরে গেল!':'!'),.83)
 wave.position.set(pos.x,pos.y+.22,pos.z)
}
;[...skills,'rage'].forEach((id,i)=>$(id).onclick=()=>activate(i))
addEventListener('keydown',e=>{let k=['KeyF','KeyK','KeyH','KeyR'].indexOf(e.code);if(!e.repeat&&k>=0)activate(k)})
function powers(dt){
 wild=Math.max(0,wild-dt);life=Math.max(0,life-dt)
 for(let k=0;k<3;k++){
 cooldown[k]=Math.max(0,cooldown[k]-dt)
 let el=$(skills[k]),t=cooldown[k],s=t?labels[k]+' '+bn(Math.ceil(t)):labels[k]
 if(el.textContent!==s)el.textContent=s
 el.classList.toggle('waiting',t>0)
 }
 let bar=$('rage')
 bar.textContent=wild?'🔥 '+bn(Math.ceil(wild))+' সে':'পাগলা '+bn(fury)+'%'
 bar.style.setProperty('--power',(wild?wild*12.5:fury)+'%')
 bar.classList.toggle('ready',fury===100||wild>0)
 aura.visible=wild>0
 for(let eye of eyes)eye.children[1].material.emissive.set(wild?0xff1700:0)
 if(wild)for(let o of crowd)if(!o.stun)repel(o,3)
 let t=1-life/.59,bend=sin(PI*t)
 wave.visible=life>0&&attack===2
 if(wave.visible){wave.scale.setScalar(1+6*t);wave.material.opacity=1-t}
 if(life&&attack===0){head.rotation.z-=.87*bend;body.rotation.z-=.12*bend}
 if(life&&attack===1){
 body.rotation.z-=.22*bend;body.position.y+=.18*bend
 for(let {a,leg,lower,foot} of legs)if(a<0){leg.rotation.z=-1.68*bend;lower.rotation.z=-.24*bend;foot.rotation.z=.37*bend}
 }
 if(life&&attack===2)head.rotation.z+=.45*bend
}

function resetCrowd(){
 resetPowers()
 last=-1;finished=false;caught=0
 $('finish').hidden=true;$('near').textContent='দৌড় চেপে রাখো • মোড়ে পথ বাছো'
 crowd.forEach(({root},i)=>{let [x,z]=spawns[i];root.position.set(x,0,z);root.rotation.y=Math.atan2(-x,26-z)})
}
function endGame(success){
 finished=frozen=true;clear()
 $('outcome').textContent=success?'লালু পালিয়েছে!':'ধরা পড়েছ!'
 $('summary').textContent='সময় '+$('clock').textContent+' • গেট '+bn(passed)+'/৫ • বাক্স '+bn(broken)
 $('finish').hidden=false
}
function chase(dt){
 if(won){endGame(true);return}
 if(!timer)return
 if(timer<3){$("near").textContent="ধাওয়া শুরু হবে "+bn(Math.ceil(3-timer))+" সেকেন্ডে";return}
 routes()
 let closest=99,who=0
 crowd.forEach(({root,limbs,torso,pace},i)=>{
 let p=root.position,x=p.x,z=p.z,j=cell(x,z),dist=Math.hypot(x-pos.x,z-pos.z)
 let o=crowd[i]
 if(o.stun>0){
 o.stun=Math.max(0,o.stun-dt)
 let t=o.span-o.stun,hop=o.scared?0:Math.max(0,Math.sin(Math.min(1,t/.52)*PI))
 let length=(o.scared?3.3:Math.max(0,13-21*t))*dt
 if(free(x+o.px*length,z))p.x+=o.px*length
 if(free(p.x,z+o.pz*length))p.z+=o.pz*length
 p.y=hop*.71;root.rotation.x=-hop*.68;root.rotation.y=Math.atan2(o.px,o.pz)+(o.scared?0:PI)
 for(let {arm,leg,s} of limbs){arm.rotation.x=-2.36;leg.rotation.x=s*.77*sin(t*15)}
 return
 }
 let tx=pos.x,tz=pos.z,rank=Infinity
 if(dist>1.48){
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
 let k=j+a+b*N
 if(!a&&!b||k<0||k>=nav.length||nav[k]<0||Math.abs(k%N-j%N)>1)continue
 if(a*b&&(nav[j+a]<0||nav[j+b*N]<0))continue
 let u=k%N*.5-30,v=Math.floor(k/N)*.5-30
 let cost=nav[k]+.35*Math.hypot(x-u,z-v)+.025*Math.hypot(u-pos.x,v-pos.z)
 if(cost<rank){rank=cost;tx=u;tz=v}
 }
 }
 let dx=tx-x,dz=tz-z,L=Math.hypot(dx,dz)||1
 dx/=L;dz/=L
 for(let other of crowd)if(other.root!==root){
 let a=x-other.root.position.x,b=z-other.root.position.z,l=Math.hypot(a,b)
 if(l<1.1&&l>.001){dx+=a/l*(1.1-l);dz+=b/l*(1.1-l)}
 }
 let stride=dist>1.17?Math.min(L,pace*dt):0
 if(free(x+dx*stride,z))p.x+=dx*stride
 if(free(p.x,z+dz*stride))p.z+=dz*stride
 let d=Math.atan2(dx,dz)-root.rotation.y
 root.rotation.y+=Math.atan2(sin(d),cos(d))*Math.min(1,dt*12)
 crowd[i].phase+=stride*4.5
 let swing=sin(crowd[i].phase)*(stride?.86:0)
 torso.position.y=Math.abs(swing)*.117
 for(let {leg,arm,s} of limbs){leg.rotation.x=s*swing;arm.rotation.x=dist<2.3?-1.3:-s*swing-.31}
 if(dist<closest){closest=dist;who=i}
 })
 let grabbing=!wild&&closest<1.55&&pos.y<.64
 caught=clamp(caught+dt*(grabbing?.4:-1.4),0,1)
 let n=$('near'),q=crowd[who].root.position
 let bearing=Math.atan2(q.x-pos.x,pos.z-q.z)-yaw
 let arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(bearing*4/PI)%8+8)%8]
 n.style.background=caught?'#ad2925':closest<5?'#964511':'#103936e8'
 n.textContent=closest===99?'ধাওয়া থেমেছে!':caught?'পালাও! ধরা পড়ছ '+bn(Math.floor(100*caught))+'%':arrow+' '+(who?'জনতা':'মালিক')+' • '+bn(Math.round(closest))+' মি'
 if(caught>=1)endGame(false)
}
$('retry').onclick=()=>$('reset').onclick()

let legIndex=0,distance=0,branch=0,choosing=false,passed=0,lateral=0,turnTime=0,turnDelta=0
const lengths=[26,20,24]
function resetRoad(){
 legIndex=distance=branch=passed=lateral=turnTime=0;choosing=false
 $('fork').hidden=true;gates.forEach((g,i)=>g.visible=i<2)
 $('pointer').hidden=true
}
function askTurn(){
 choosing=true;speed=0;clear();note('',0);$('fork').hidden=false
 $('where').textContent=legIndex?'শেষ মোড়':'প্রথম মোড়'
}
function selectRoad(side){
 if(!choosing)return
 $('fork').hidden=true;choosing=false;legIndex++;distance=lateral=manual=0
 if(legIndex===1){
 branch=side;gates[2].position.set(branch*11,2,0);gates[2].visible=true
 }else{
 for(let j of [3,4]){gates[j].position.set(branch*20,2,branch*side*(j===3?10:22));gates[j].visible=true}
 }
 angle+=side*PI/2;turnTime=.42;turnDelta=Math.atan2(sin(angle-yaw),cos(angle-yaw));clear()
}
$('left').onclick=()=>selectRoad(-1);$('right').onclick=()=>selectRoad(1)
addEventListener('keydown',e=>{if(!e.repeat&&choosing){if(['KeyA','ArrowLeft'].includes(e.code))selectRoad(-1);if(['KeyD','ArrowRight'].includes(e.code))selectRoad(1)}})

$('reset').onclick()
function move(e){if(e.pointerId!==sid)return;let b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,L=b.width*.32,d=Math.max(L,Math.hypot(x,y));sx=x/d;sy=-y/d;$('knob').style.transform='translate('+sx*L+'px,'+(-sy*L)+'px)'}
stick.onpointerdown=e=>{if(sid!==null)return;sid=e.pointerId;stick.setPointerCapture(sid);move(e)}
stick.onpointermove=move
stick.onlostpointercapture=e=>{if(e.pointerId===sid){sx=sy=0;sid=null;$('knob').style.transform=''}}
run.onpointerdown=e=>{run.setPointerCapture(e.pointerId);boost=true;run.className='on'}
run.onlostpointercapture=()=>{boost=false;run.className=''}
$('jump').onpointerdown=jump
r.domElement.onpointerdown=e=>{lastX=e.clientX;drag=e.pointerId;r.domElement.setPointerCapture(drag)}
r.domElement.onpointermove=e=>{if(e.pointerId===drag&&!frozen){yaw-=(e.clientX-lastX)*.008;lastX=e.clientX;manual=1.6}}
r.domElement.onlostpointercapture=()=>drag=null
onkeydown=e=>{keys[e.code]=1;if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump()}if(e.code==='Escape'&&!e.repeat)pause()}
onkeyup=e=>keys[e.code]=0;onblur=clear;document.onvisibilitychange=()=>{if(document.hidden&&!frozen)pause()}
let down=(a,b)=>keys[a]||keys[b]||0
let pos=bull.position
function step(dt){
 if(timeout>0&&(timeout-=dt)<=0)$('note').textContent=''
 let x=sx+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),y=sy+down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),m=Math.min(1,Math.hypot(x,y)),fast=boost||down('ShiftLeft','ShiftRight')
 if(!won&&(timer||m>.1||fast||pos.y))timer+=dt
 $('clock').textContent=bn(Math.floor(timer/60)+':'+String(Math.floor(timer)%60).padStart(2,'0'))
 if(stamina<=0)tired=true
 if(stamina>=30)tired=false
 let sprint=fast&&!tired
 stamina=clamp(stamina+dt*(wild?18:sprint?-8:12),0,100);$('energy').value=stamina
 let forward=fast||m>.12
 let wanted=forward?(wild?14:sprint?10:3.4):0
 speed+=clamp(wanted-speed,-30*dt,19*dt)
 lateral=clamp(lateral+x*dt*4,-2.45,2.45)
 if(Math.abs(x)<.1)lateral*=Math.exp(-dt*3)
 distance=Math.min(lengths[legIndex],distance+speed*dt)
 let base=legIndex===0?[0,26]:legIndex===1?[0,0]:[branch*20,0]
 pos.x=base[0]+sin(angle)*distance+cos(angle)*lateral
 pos.z=base[1]-cos(angle)*distance+sin(angle)*lateral
 marketStep();collisions(dt)
 bull.rotation.y=PI/2-angle
 shadow.position.set(pos.x,ground+.019,pos.z);shadow.rotation.y=bull.rotation.y;shadow.material.opacity=.42-(pos.y-ground)*.12
 mode=speed<.12?0:speed>4?2:1;time+=dt*(mode===0?.34:mode===1?speed/2.1:speed/5.4)
 pose(time,mode)
 if(pos.y>ground){body.rotation.z=vy*.023;for(let {leg,lower,a} of legs){leg.rotation.z=.4*a;lower.rotation.z=-a*.98}}
 $('pace').textContent=pos.y>ground?'লাফ':['স্থির','হাঁটা','দৌড়'][mode]
 powers(dt);manual-=dt
 if(drag===null&&manual<=0){
 let delta=Math.atan2(sin(angle-yaw),cos(angle-yaw))
 yaw+=clamp(delta*(1-Math.exp(-dt*4)),-3*dt,3*dt)
 }
 zoom+=(speed/10-zoom)*(1-Math.exp(-dt*3))
 let portrait=c.aspect<1
 let d=portrait?10.8+zoom*1.8:10+zoom*1.5;d=Math.min(d,(34-pos.x*Math.sign(-sin(yaw)))/(Math.abs(sin(yaw))+.001),(34-pos.z*Math.sign(cos(yaw)))/(Math.abs(cos(yaw))+.001));
 c.position.set(pos.x-d*sin(yaw),(portrait?6.85:5.25)+zoom*.65+pos.y*.47,pos.z+d*cos(yaw))
 let lead=portrait?3.4:2
 c.lookAt(pos.x+sin(yaw)*lead,1.54+pos.y*.47,pos.z-cos(yaw)*lead)
 c.position.y+=impact*.45*sin(impact*62);c.updateMatrixWorld();sight()
 for(let [i,g] of gates.entries()){
 if(!g.visible)continue
 g.rotation.y=i===2?PI/2:0
 if(i===0&&legIndex===0&&distance>=9||i===1&&legIndex===0&&distance>=20||i===2&&legIndex===1&&distance>=11||i===3&&legIndex===2&&distance>=10||i===4&&legIndex===2&&distance>=22){
 g.visible=false;passed++;charge(25);$('count').textContent='◎ '+bn(passed)+'/৫'
 if(passed===5)won=true
 }}
 if(legIndex<2&&distance>=lengths[legIndex])askTurn()
}
r.setAnimationLoop(ms=>{let dt=Math.min(.065,(ms-prev)/1000);prev=ms;if(!frozen&&!choosing){
 if(turnTime>0){
 turnTime=Math.max(0,turnTime-dt);yaw=angle-turnDelta*(.5-.5*cos(PI*turnTime/.42))
 bull.rotation.y=PI/2-yaw
 c.position.set(pos.x-10.8*sin(yaw),6.85+pos.y*.47,pos.z+10.8*cos(yaw))
 c.lookAt(pos.x+3.4*sin(yaw),1.54+pos.y*.47,pos.z-3.4*cos(yaw));sight()
 }else{step(dt);if(!choosing)chase(dt)}
}r.render(scene,c)})
