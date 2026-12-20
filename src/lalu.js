import * as T from 'three'
import {group,mesh,oval,line} from './util.js'
const {sin,cos,PI}=Math,tau=2*PI
// Lalu the red bull. Built facing +x; pose(t,mode) animates idle(0), walk(1), run(2).
export function makeLalu(parent){
let red=0xb8381b,light=0xd74b22,dark=0x78201a,black=0x301822,cream=0xffcf91,gold=0xffb32b
let bull=group(parent),body=group(bull,0,1.65),head=group(body,1.34,.49),tail=group(body,-1.25,.37),bell=group(body,1.29,-.51),legs=[],ears=[],eyes=[]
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
return {bull,body,head,tail,legs,ears,eyes,pose}
}
