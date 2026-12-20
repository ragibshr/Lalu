import * as T from 'three'
import {group,mesh,box,blob,oval,compact} from './util.js'
const {PI}=Math
const cream=0xffcf91
// Market person. i=0 is the owner (mustache, red gamchha, rope).
// opts: cap (white tupi), stick (selfie stick + phone), mic, camera, phone
export function makePerson(parent,i,opts={}){
 const root=group(parent),torso=group(root),limbs=[]
 const skin=[0xc97745,0xdb945a,0x975532][i%3],hair=0x271924,shirt=opts.shirt??[0xffe4ad,0x008f90,0xed5830,0x354ca2,0xfaa52a,0xbd3963,0x6ab04c,0xffffff][i%8]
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
 if(opts.cap)mesh(torso,new T.CylinderGeometry(.36,.4,.2,10),0xffffff,0,2.36,-.03)
 if(!i){box(torso,0xe6251e,-.25,1.47,.265,.16,.74,.123);for(let y of [1.18,1.25,1.74])box(torso,cream,-.25,y,.331,.16,.035,.02)}
 compact(torso)
 let sh=blob(root,0x885a31,0,.03,0,.58,.028,.43)
 root.scale.setScalar(i?1:1.14)
 const right=limbs.find(l=>l.s===1).arm,left=limbs.find(l=>l.s===-1).arm
 if(opts.stick){mesh(right,new T.CylinderGeometry(.02,.02,1.3,5),0x222222,0,-.55,.95).rotation.x=PI/2;box(right,0x111111,0,-.55,1.62,.32,.18,.03);box(right,0xffffff,0,-.55,1.6,.28,.14,.01)}
 if(opts.phone)box(right,0x111111,0,-.6,.45,.16,.28,.03)
 if(opts.mic){mesh(right,new T.CylinderGeometry(.04,.05,.35,8),0x222222,0,-.55,.5).rotation.x=PI/2;oval(right,0x333333,0,-.55,.7,.08,.08,.08);box(right,0xd8342c,0,-.55,.58,.12,.12,.12)}
 if(opts.sack)blob(torso,0xc9a66b,0,2.55,0,.45,.22,.35)
 if(opts.tin){box(torso,0xb8bcc2,0,1.25,.42,.55,.32,.3);for(let k=-1;k<=1;k++)mesh(torso,new T.ConeGeometry(.06,.22,6),0xf3e3b0,k*.15,1.52,.42).rotation.x=Math.PI}
 if(opts.book)box(right,0xf5f0e0,0,-.6,.42,.2,.04,.28)
 if(opts.drum){mesh(torso,new T.CylinderGeometry(.32,.32,.35,12),0xd8342c,0,1.15,.45).rotation.x=Math.PI/2;mesh(torso,new T.CylinderGeometry(.33,.33,.04,12),0xffd23c,0,1.15,.63).rotation.x=Math.PI/2}
 if(opts.horn){mesh(right,new T.ConeGeometry(.16,.55,10,1,true),0xffc82c,0,-.5,.75).rotation.x=-Math.PI/2}
 if(opts.band){box(torso,0xffd23c,0,1.55,.33,.5,.06,.02);mesh(torso,new T.CylinderGeometry(.3,.33,.35,10),0xc21f2e,0,2.45,0);box(torso,0x111111,0,2.3,.3,.5,.05,.12)}
 if(opts.camera){box(torso,0x1a1a1a,.42,2.05,.15,.36,.4,.8);mesh(torso,new T.CylinderGeometry(.12,.14,.25,10),0x333333,.42,2.05,.62).rotation.x=PI/2;mesh(torso,new T.CylinderGeometry(.1,.1,.02,10),0x6fb7ff,.42,2.05,.75).rotation.x=PI/2}
 let phase=0
 // swing>0 runs; arms up when grabbing
 function animate(stride,grab=false){
 phase+=stride
 let swing=sin(phase)*(stride?.86:0)
 torso.position.y=Math.abs(swing)*.117
 for(let {leg,arm,s} of limbs){leg.rotation.x=s*swing;arm.rotation.x=grab?-1.3:-s*swing-.31}
 }
 return {root,torso,limbs,animate}
}
const {sin}=Math
