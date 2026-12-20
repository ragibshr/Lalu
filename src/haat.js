import * as T from 'three'
import {group,mesh,box,blob,compact,sign} from './util.js'
const {sin,cos,PI}=Math,tau=2*PI
const cream=0xffcf91
export const heads=[],wood=0x834221,bamboo=0xd59441
export function cow(p,x,z,coat,scale){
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
export function shop(parent,x,z,yaw,k){
 let root=group(parent,x,0,z),p=group(root);root.rotation.y=yaw
 let tone=[0xe64026,0x008f85,0xeb8825,0x4073aa,0xa83632][k]
 let title=['তাজা সবজি','ফলের দোকান','চায়ের আড্ডা','মাছ বাজার','গরুর হাট'][k]
 let side=Math.abs(sin(yaw))>.5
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
