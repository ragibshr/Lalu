import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {sin,cos,PI}=Math,tau=2*PI,V=T.Vector3
export const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp
export const bn=n=>String(n).replace(/\d/g,x=>'০১২৩৪৫৬৭৮৯'[x])
let seed=73
export function rand(){seed=seed*16807%2147483647;return seed/2147483647}
export function put(p,o,x,y,z){o.position.set(x,y,z);p.add(o);return o}
export function group(p,x=0,y=0,z=0){return put(p,new T.Group,x,y,z)}
export function mesh(p,g,col,x=0,y=0,z=0){return put(p,new T.Mesh(g,new T.MeshStandardMaterial({color:col,flatShading:true,roughness:.72,side:T.DoubleSide})),x,y,z)}
export function oval(p,col,x,y,z,a,b,d){let o=mesh(p,new T.SphereGeometry(1,18,12),col,x,y,z);o.scale.set(a,b,d);return o}
export function line(p,col,pts){let path=new T.CatmullRomCurve3(pts.map(v=>new V(...v))),arr=[],idx=[],N=pts.length*4,F=path.computeFrenetFrames(N,false)
for(let j=0;j<=N;j++){let u=j/N*(pts.length-1),i=Math.min(pts.length-2,Math.floor(u)),a=T.MathUtils.lerp(pts[i][3],pts[i+1][3],u-i)
for(let k=0;k<12;k++){let b=tau*k/12;arr.push(...path.getPointAt(j/N).addScaledVector(F.normals[j],a*cos(b)).addScaledVector(F.binormals[j],a*sin(b)).toArray());let m=j*12+k,n=j*12+(k+1)%12;if(j)idx.push(m-12,n-12,m,n-12,n,m)}}
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,col)}
export function box(p,color,x,y,z,a,b,d){return mesh(p,new T.BoxGeometry(a,b,d),color,x,y,z)}
export function blob(p,color,x,y,z,a,b,d){let o=mesh(p,new T.DodecahedronGeometry(1),color,x,y,z);o.scale.set(a,b,d);return o}
// Merge every coloured mesh under root into one mesh (vertex colours) for speed.
export function compact(root){
 root.updateMatrixWorld(true)
 let inv=root.matrixWorld.clone().invert(),pieces=[]
 root.traverse(o=>{if(!o.isMesh||o.userData.keep)return
 let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
 let colors=new Float32Array(g.attributes.position.count*3)
 for(let i=0;i<colors.length;i+=3)o.material.color.toArray(colors,i)
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 for(const k of Object.keys(g.attributes))if(!['position','normal','color'].includes(k))g.deleteAttribute(k)
 g.morphAttributes={};pieces.push(g)})
 root.children.filter(o=>!o.userData.keep).forEach(o=>o.removeFromParent());if(!pieces.length)return
 root.add(new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide})))
}
const signs=new Map()
// Wooden board with Bangla text, drawn on a canvas.
export function sign(parent,text,color,x,y,z,width,height){
 let key=text+color
 if(!signs.has(key)){
 let cv=document.createElement('canvas');cv.width=512;cv.height=128
 let ctx=cv.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,512,128)
 ctx.strokeStyle='#ffdf92';ctx.lineWidth=7;ctx.strokeRect(7,7,498,114)
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 78px sans-serif';ctx.fillStyle='#fff9da';ctx.fillText(text,256,69,459)
 let tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
 signs.set(key,new T.MeshBasicMaterial({map:tx}))
 }
 let o=put(parent,new T.Mesh(new T.PlaneGeometry(width,height),signs.get(key)),x,y,z);o.userData.keep=true;return o
}
