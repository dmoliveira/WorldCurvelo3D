import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Batch,pi,sign,Walls,type Materials} from './kit'
import {archiveCentre,archiveName,basilicaFrame,cinemaFrame,cinemaScale,gymCentre,matrizFrame,stationFrame,stationEnds,neighbours,lotFront,coretoCentre,fountainCentre,stadiums} from './placement'
import {fountain} from './fountain'
import {gymYaw} from './sports'
import type {Streets} from './places'

const cream=0xffefc8,green=0x577868,white=0xfff8db,brown=0x78412a,iron=0x272e2c,gold=0xf3b852
const dark=0x202c30
const sides=[-1,1]
export type Ground=(x:number,z:number)=>number

function cross(b:Batch,x:number,y:number,z:number,h=1.6) {
  b.add('brass',0xd3a252,x,y,z,.09,h,.09)
  b.add('brass',0xd3a252,x,y+h*.19,z,h*.61,.09,.09)
}
function rose(b:Batch,y:number,z:number,r:number,trim=green) {
  b.add('disk',dark,0,y,z,r*2,r*2,1)
  for(const [size,color] of [[2.24,trim],[1.99,cream],[1.86,trim],[.52,gold]])
    b.add('ring',color,0,y,z+.08,size*r,size*r,1)
  for(let i=0;i<12;i++){
    const a=i*pi/6
    b.add('ring',0xb99460,Math.sin(a)*r*.55,y+Math.cos(a)*r*.55,z+.1,r*.29,r*.65,.65,0,-a)
    b.box(trim,0,y,z+.11,.047,1.83*r,.06,0,a)
  }
  b.add('disk',0xcb783e,0,y,z+.13,.41*r,.41*r,1)
}
function portal(b:Batch,x:number,y:number,z:number,w:number,h:number,trim:number,isDoor=false) {
  const r=w/2
  b.add('disk',dark,x,y+h,z+.02,w,w,1)
  b.add('arch',trim,x,y+h,z+.12,w*1.2,w*1.2,1.3)
  b.add('arch',cream,x,y+h,z+.14,w*.99,w*.99,.6)
  for(const a of [-1,-.5,0,.5,1])b.box(trim,x+Math.sin(a)*r*.44,y+h+Math.cos(a)*r*.44,z+.08,.042,.89*r,.05,0,-a)
  b.box(trim,x,y+h,z+.1,w,.13,.23)
  for(const s of sides) {
    b.box(trim,x+s*r*1.1,y+h/2,z+.12,w*.1,h,.24)
    b.box(white,x+s*r*1.1,y+h-.05,z+.17,w*.16,.12,.32)
    if(isDoor) {
      b.box(brown,x+s*w*.25,y+h*.5,z+.036,w*.49,h,.1)
      for(let row=0;row<3;row++) {
        b.box(0x553021,x+s*w*.25,y+h*(row+.5)/3,z+.098,w*.37,h*.27,.05)
        b.box(0x884a2a,x+s*w*.25,y+h*(row+.5)/3,z+.13,w*.32,h*.23,.05)
      }
      b.add('brass',gold,x+s*.13,y+1.07,z+.18,.055,.38,.075)
    } else {
      b.box(cream,x+s*w*.17,y+h/2,z+.08,.048,h,.07)
    }
  }
  if(!isDoor){
    b.add('glass',0x395362,x,y+h/2,z+.025,w,h,.06)
    b.box(trim,x,y,z+.07,w+.31,.15,.24)
  }
}
function gable(b:Batch,x:number,y:number,z:number,w:number,h:number,d:number,trim:number) {
  b.add('gable',cream,x,y+h/2,z,w,h,d)
  for(const s of sides)b.box(trim,x+s*w/4,y+h/2,z,Math.hypot(w/2,h)+.38,.22,d+.25,0,-s*Math.atan2(h,w/2))
}
function tower(b:Batch,x:number,z:number,y:number,r:number,trim:number) {
  b.add('post',trim,x,y,z,r*2.3,.28,r*2.3)
  for(let i=0;i<8;i++){
    const a=i*pi/4
    const c=b.at(x+Math.sin(a)*r,y,z+Math.cos(a)*r,a)
    c.box(cream,-r*.38,1.54,0,r*.2,3,.24)
    c.box(trim,-r*.38,.37,0,r*.28,.58,.33)
    c.add('arch',cream,0,2.5,0,.78*r,.87*r,2.4)
    c.box(cream,0,2.99,0,.87*r,.37,.22)
  }
  b.add('post',iron,x,y+1.65,z,.11,2.6,.11)
  b.add('trunk',0x66522f,x,y+1.1,z,r,.8,r)
  b.add('post',trim,x,y+3.22,z,r*2.46,.29,r*2.46)
  b.add('spire',white,x,y+5.91,z,r*2.43,5.26,r*2.43)
  b.add('ball',gold,x,y+8.54,z,.32,.32,.32)
  cross(b,x,y+9.1,z,1.12)
}
function basilica(b:Batch) {
  b.add('wall',0xffffed,0,7,0,11,14,42)
  gable(b,0,14,0,11.2,3.4,42.3,green)
  cross(b,0,18.04,21)
  rose(b,11.1,21.24,2.08)
  b.add('arch',green,0,11.04,21.32,6.24,6.24,1.6)
  for(let j=-8;j<=8;j++){
    const h=17.15-Math.abs(j)*.306
    b.box(green,j*.5,h-.28,21.16,.48,.57,.24)
  }
  for(const s of sides) {
    const x=s*8.48
    b.add('wall',0xfffdeb,x,4,0,6,8,42)
    b.add('roof',0x99a49a,x,8.88,0,6.75,.25,42.35,0,-s*.3)
    const tx=s*4.55
    b.box(cream,tx,8.07,20.1,2.25,16.15,2.46)
    for(const k of sides)b.box(green,tx+k*1.06,8.05,21.39,.18,16.1,.21)
    for(const k of sides)for(let i=0;i<7;i++){
      b.box(green,tx+k*.94,1.78+i*.86,21.46,.39,.41,.18)
    }
    for(const y of [1.53,7.7,12.5,15.7,16.1])b.box(green,tx,y,20.1,2.58,.23,2.93)
    for(const y of [4,9.15,13.52])portal(b,tx,y,21.35,.49,1.26,green)
    tower(b,tx,20.1,16.18,1.19,green)
    for(let i=0;i<7;i++) {
      const side=b.at(s*11.49,0,18-i*6,s*pi/2)
      const high=b.at(s*5.51,0,18-i*6,s*pi/2)
      for(const [row,h] of [[side,2.48],[high,10.12]] as const) {
        for(const k of sides)portal(row,.76*k,h,0,1,h>4?1.86:2.65,green)
        row.add('arch',green,0,h+2.8,.02,4,2.7,1.4)
        row.box(green,2.6,h+1.3,0,.32,h>4?4.9:8,.58)
        for(let n=0;n<8;n++){
          const top=h>4?13.62:7.56
          row.box(green,n*.75-2.7,top,0,.28,.38,.28)
          row.add('blade',green,n*.75-2.7,top-.21,.06,.28,.45,.24)
        }
      }
      if(i===1||i===4){
        const porch=side.at(0,0,.28)
        portal(porch,0,.22,0,2.3,3.68,green,true)
        gable(porch,0,5.19,0,3.35,1.67,.52,green)
        porch.box(green,0,4.15,.65,3.16,.16,1.61)
        for(const k of sides)porch.box(green,1.42*k,2.61,.15,.2,5.16,.41)
      }
    }
    for(const y of [1.22,7.73,8])b.box(green,x,y,0,6.25,.18,42.29)
    b.box(green,s*11.48,4,21,.34,8,.48)
    b.box(green,s*11.48,7.55,0,.34,.24,42)
    b.box(green,s*5.55,13.81,0,.28,.21,42)
  }
  for(const x of [-8.42,0,8.42]){
    b.box(0x98ab92,x,4.27,21.13,5.71,6.41,.19)
    gable(b,x,6.66,21.3,5.95,2.44,.62,green)
    portal(b,x,1.1,21.34,2.69,3.62,green,true)
    for(const s of sides){
      b.box(green,x+s*2.68,3.98,21.46,.32,5.81,.41)
      b.box(green,x+s*2.05,1.34,21.46,1,.54,.49)
      b.add('post',green,x+s*1.63,2.98,21.56,.26,3.83,.26)
      b.add('post',cream,x+s*1.63,4.76,21.56,.39,.22,.39)
      b.box(white,x+s*1.08,7.12,21.64,.58,.91,.13)
      b.add('disk',white,x+s*1.08,7.58,21.72,.58,.58,1)
    }
    b.add('arch',white,x,4.71,21.58,3.54,3.54,1.19)
    portal(b,x,6.7,21.63,.46,.86,green)
  }
  b.box(cream,0,18,-9,5.2,8.1,5.2)
  for(const k of [0,1,2,3]){
    const a=k*pi/2
    const side=b.at(Math.sin(a)*2.6,0,-9+Math.cos(a)*2.6,a)
    for(const x of [-1.38,0,1.38])portal(side,x,17.87,0,.86,2.6,green)
    gable(side,0,22,0,5.6,2.1,.28,green)
    side.add('ring',green,0,22.86,.18,.77,.77,.8)
  }
  b.add('spire',white,0,25,-9,7.28,6.4,7.28,pi/8)
  cross(b,0,28.93,-9)
  for(let i=0;i<7;i++) {
    b.box(0xa1896e,0,.08*(i+1),23.8-.35*i,23.6,.16*(i+1),.39)
    b.box(0xd8c19c,0,.16*(i+1),23.8-.35*i,23.6,.044,.42)
  }
}

function station(b:Batch) {
  const red=0x953f2f
  for(const end of stationEnds){
    const k=Math.sign(end),length=Math.abs(end)-3
    const wing=b.at(k*(3+length/2),0,0)
    const bays=Math.round(length/3.4),gap=length/bays
    wing.add('wall',0xf2a157,0,2.58,0,length,5.16,14.8)
    wing.add('brick',0xc56c58,0,.45,0,length+.16,.9,14.94)
    wing.box(cream,0,4.81,0,length+.3,.24,15)
    for(const s of sides){
      wing.add('roof',0xffffff,0,6.02,s*4.82,length+1.05,.2,10.1,0,0,s*.245)
      const facade=wing.at(0,0,s*7.43,s<0?pi:0)
      facade.box(cream,0,4.72,2.19,length+1,.19,.13)
      for(let i=0;i<bays;i++) {
        const x=(i+.5)*gap-length/2
        portal(facade,x,1.14,0,1.41,2.12,cream)
        for(const j of sides)facade.box(brown,x+j*.795,2.15,.13,.18,2.3,.25)
        for(const y of [1.84,2.57])facade.box(cream,x,y,.12,1.42,.05,.054)
        const pillar=x-gap/2
        facade.box(red,pillar,2.56,0,.29,5.16,.43)
        facade.box(cream,pillar,4.65,0,.52,.28,.6)
        facade.box(brown,pillar,4.19,.99,.13,.14,2.37,0,0,-.55)
        facade.box(brown,pillar,4.97,1.09,.14,.15,2.45,0,0,.245)
        for(let j=0;j<9;j++)facade.add('blade',cream,pillar+j*gap/9,4.56,2.2,gap/9,.33,.12)
      }
    }
    const g=b.at(end,0,0,k*pi/2)
    g.box(0xb84f32,0,2.58,.05,14.78,5.18,.18)
    gable(g,0,5.06,.11,17.49,2.17,.23,white)
    g.box(0xdf9450,0,4.95,.19,15.16,.21,.33)
    portal(g,0,.04,.21,2.24,3.12,0xf2bb63,true)
    for(const s of sides){
      g.box(0xf3bc67,s*6.94,2.7,.18,.95,5.28,.22)
      g.box(cream,s*3.26,3.43,.18,1.26,.46,.13)
    }
    b.add('wall',0xffcc87,k*2.26,2.6,0,1.68,5.2,14.8)
    b.box(red,k*1.56,2.08,7.43,.28,4.15,.32)
    b.box(red,k*2.79,2.54,8.34,.38,5.07,.38)
    b.box(cream,k*2.79,4.69,8.34,.64,.24,.64)
    b.box(cream,k*2.79,.26,8.34,.58,.52,.58)
    b.add('roof',0xffffff,k*1.8,6.36,.3,4,.21,19.6,0,-k*.46)
    for(let i=0;i<13;i++)b.add('blade',cream,k*.27*i,6.91-.135*i,10.14,.28,.44,.15)
  }
  // The centre bay is a public room, with a clear passage to the platform.
  b.box(0xf1c880,0,4.5,7.34,3,1.42,.24)
  b.add('arch',cream,0,3.57,7.53,3.04,2.6,1.45)
  b.box(brown,0,4.91,0,6.35,.18,14.8)
  for(const x of [-2.95,2.95])b.box(brown,x,2.45,0,.12,4.9,13.55)
  gable(b,0,5.2,.25,6.3,1.97,19.53,red)
  for(const z of [-4,0,4])b.add('light',0xffeab2,0,4.78,z,.72,.11,.72)
}

function civic(b:Batch,church:boolean) {
  const w=church?18:29
  const trim=church?0xe8bc75:0x755842
  b.add('wall',0xfcf3da,0,5,0,w,10,church?42:24)
  const face=b.at(0,0,church?21:12)
  if(church) {
    gable(b,0,10,0,w+.32,2.36,42.6,0x99492f)
    face.box(0xfffaef,0,5,.03,11,10,.05)
    b.box(cream,0,10.06,21.26,12,2.56,.51)
    b.add('disk',cream,0,11.1,21.57,6.1,5.37,1)
    b.add('arch',trim,0,11.1,21.64,6.1,5.37,.9)
    cross(b,0,14.34,21.47)
    for(const s of sides) {
      b.box(0xfffaef,s*7,7.8,19,3.9,15.6,5.24)
      for(let j=0;j<6;j++)b.box(0xe6c594,s*7,j*.3+.15,21.71,4.21-j*.05,.276,.48-j*.046)
      for(const y of [1,9.9,11,15.6])b.box(trim,s*7,y,19,4.32,.4,5.63)
      portal(b,s*7,11.71,21.63,1.44,2.28,trim)
      gable(b,s*7,14.52,21.81,2.18,.47,.35,trim)
      if(s===1)for(let j=0;j<12;j++)b.box(0xf8ead4,s*7,11.77+.178*j,21.82,1.4,.16,.14,0,0,.21)
      for(const k of sides) {
        b.box(trim,s*7+k*1.75,7.9,21.65,.32,15.6,.31)
        b.add('spire',cream,s*7+k*1.75,16.41,21.65,.58,1.45,.58)
        b.add('ball',gold,s*7+k*1.75,16.99,21.65,.29,.42,.29)
      }
      for(const [x,z] of [[s*7,21.65],[s*3.59,21.1]]){
        portal(b,x,5.26,z,1.14,1.78,trim)
        gable(b,x,7.63,z+.2,1.85,.39,.32,trim)
        b.box(trim,x,5.18,z+.22,1.68,.16,.44)
        b.box(0xfff7df,x,5.49,z+.15,1.12,.61,.14)
        b.add('blade',trim,x,4.85,z+.19,.41,.54,.25)
      }
      b.add('spire',white,s*7,17.82,19,5.24,4.6,5.24,pi/8)
      for(const k of sides){
        b.box(trim,s*7+k*.96,17.45,20.34,.11,4.06,.12,0,k*.42,-.38)
        b.add('ball',trim,s*7+k*.94,17.63,20.31,.22,.37,.24)
      }
      b.add('ball',gold,s*7,20,19,.74,.83,.74)
      b.add('ring',gold,s*7,20.95,19,1.03,1.03,.68)
      cross(b,s*7,20.72,19)
      b.add('roof',0xffdfbd,s*4.5,11.27,0,9.47,.22,42,0,-s*.26)
      face.add('ring',trim,s*1.56,11.46,.74,1.11,1.27,1.2)
      face.add('ring',trim,s*2.21,10.67,.72,.79,.92,1.1)
      for(let j=0;j<6;j++)face.add('ball',trim,s*(1.06+j*.25),10.38-.37*Math.sin(j*pi/5),.74,.29,.29,.25)
      face.add('arch',trim,s*3.72,8.85,.57,4.75,3.31,1)
      face.box(trim,s*3.06,8.76,.4,5.05,.15,.48)
      face.add('blade',trim,s*1.25,10.88,.69,1.57,1,.2,0,-s*.44)
      face.add('post',cream,s*1.71,2.28,.39,.41,4.45,.41)
      for(const y of [.29,3.98,4.35])face.add('post',trim,s*1.71,y,.39,.63,.29,.63)
      for(let i=0;i<7;i++) portal(b.at(9*s,0,i*5.55-18,s*pi/2),0,3,0,1.9,3.25,trim)
    }
    face.add('disk',white,0,11.48,.82,2.15,2.15,1)
    face.add('ring',trim,0,11.48,.85,2.22,2.22,1.45)
    gable(face,0,4.46,.5,4.43,1.25,1,trim)
    rose(face,6.14,1.06,1.01,trim)
    portal(face,0,0,.11,2.73,3.06,trim,true)
  } else {
    for(let i=-4;i<=4;i++) {
      portal(face,i*3,6,0,1.48,2.33,trim)
      portal(face,i*3,i?1:0,0,1.76,i?2:3,trim,!i)
    }
    for(const y of [4.3,5,10])b.box(trim,0,y,0,30,.23,24.68)
    for(const x of [-6,-3,3,6])face.add('post',white,x,2.11,2,.48,4.22,.48)
    face.box(white,0,4.22,1.2,15,.31,3.1)
  }
}

// 2025 inventory CP 05: a cantilever of folded concrete rising from a
// narrow western foot, and a separate, upright folded pier beside the apron.
function leque(root:T.Group,atlas:Streets,m:Materials,walls:Walls){
  const ring=atlas.sites.find(([id])=>id==='w550181652')![2]
  const outline=ring.slice(0,-1).map(([x,z])=>new T.Vector2(x/100-53,-z/100-21))
  const concrete=m.types.wall[1].clone()
  concrete.color.set(0xe3dbcb)
  const deck=new T.ExtrudeGeometry(new T.Shape(outline),{depth:.66,bevelEnabled:false})
  const platform=new T.Mesh(deck.rotateX(-pi/2),concrete)
  platform.castShadow=platform.receiveShadow=true
  root.add(platform)
  for(let j=1;j<ring.length;j++){
    const [x,z]=ring[j-1],[u,v]=ring[j]
    walls.add((x+u)/200,(z+v)/200,Math.hypot(x-u,z-v)/100,.12,Math.atan2(z-v,u-x))
  }
  const vertices:number[]=[]
  const folds=18
  for(let j=0;j<=folds;j++){
    const t=j/folds
    const ridge=j%2?.45:0
    const depth=2.99-Math.abs(t-.5)*1.94
    const high=5.94+Math.sin(t*pi)*.69+ridge+(t>.5?.82:0)
    vertices.push(-7.41,.65,-1.25+1.65*t,depth,high,-4.38+9.46*t,
                  -7.44,.68,-1.25+1.65*t,depth-.06,high+.16,-4.38+9.46*t)
  }
  const indices:number[]=[]
  for(let j=0;j<folds;j++){
    const p=4*j
    indices.push(p,p+1,p+4,p+4,p+1,p+5,p+2,p+6,p+3,p+6,p+7,p+3,
                 p+1,p+3,p+5,p+5,p+3,p+7)
  }
  for(const p of [0,4*folds])indices.push(p,p+1,p+2,p+1,p+3,p+2)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(indices)
  const facets=geometry.toNonIndexed()
  const colors=[]
  for(let j=0;j<facets.getAttribute('position').count;j++){
    const shade=Math.floor(j/18)%2?.9:.64
    colors.push(shade,shade,shade)
  }
  facets.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const canopy=new T.Mesh(facets,new T.MeshStandardMaterial({color:0xdcd7ce,roughness:.9,side:T.DoubleSide,flatShading:true,vertexColors:true}))
  canopy.castShadow=canopy.receiveShadow=true
  root.add(canopy)
  const b=new Batch()
  for(let j=1;j<ring.length;j++){
    const [x,z]=ring[j-1],[u,v]=ring[j]
    b.box(0xd8c9b5,(x+u)/200-53,.63,(z+v)/200+21,Math.hypot(x-u,z-v)/100+.07,.13,.27,Math.atan2(z-v,u-x))
  }
  b.box(0x998d7e,-7.41,.72,-.38,1.12,.45,2.39)
  b.box(0x988b7d,4.75,.78,-3.3,1.1,.25,1.7)
  for(let i=0;i<4;i++)b.add('wall',i%2?0xc8bfae:0xfff5e9,4.75,3.89,-3.8+i*.33,.19,6.72,.48,i%2?-.69:.69)
  for(let i=0;i<3;i++)b.box(0xd7c8b4,6.6-i*.35,.1*(i+1),.27,.4,.2*(i+1),2.69,.08)
  root.add(b.build(m))
}

function coreto(b:Batch){
  const ochre=0xcf9554
  b.add('post',ochre,0,.92,0,7.4,1.84,7.4)
  b.add('post',cream,0,1.93,0,7.74,.22,7.74)
  for(let i=0;i<8;i++){
    const a=i*pi/4,side=b.at(0,0,0,a)
    side.box(ochre,0,.98,3.4,2.9,1.96,.28)
    side.box(0xfff7dd,0,1.19,3.55,2.39,1.36,.13)
    side.box(iron,0,1.11,3.64,.64,.53,.05)
    side.box(white,0,2.46,3.55,2.78,1.05,.28)
    side.box(cream,0,3.01,3.57,2.9,.16,.4)
    side.box(ochre,1.41,3.53,3.49,.39,3.14,.44)
    side.box(cream,1.41,4.99,3.49,.57,.27,.58)
    side.box(white,0,5.12,3.57,3.13,.34,.68)
  }
  b.add('spire',0x9e6446,0,5.76,0,9.34,1.15,9.34,pi/8)
  b.add('ball',gold,0,6.49,0,.37,.55,.37)
}

// EAU 17 and the Circuito Guimarães Rosa photograph show a small railway
// house with a tiled veranda and a separate, much plainer archive wing.
function archive(root:T.Group,m:Materials,walls:Walls){
  const b=new Batch(),ochre=0xd39a49,red=0x9b4832
  b.add('wall',0xfffbee,0,2.43,0,9.2,4.96,7.4)
  b.add('brick',red,0,.26,.55,9.38,.64,8.73)
  b.box(ochre,0,.7,0,9.36,.24,7.6)
  gable(b.at(0,0,0,pi/2),0,4.9,0,7.5,1.84,9.22,red)
  for(const k of sides){
    b.add('roof',0xf1dbca,0,5.76,k*2.04,9.97,.19,4.68,0,0,k*.45)
    b.box(ochre,k*4.5,2.74,0,.32,4.2,7.57)
    const end=b.at(k*4.63,0,0,k*pi/2)
    gable(end,0,4.83,0,7.43,1.81,.17,ochre)
    end.box(red,0,4.76,0,7.68,.19,.43)
    for(const x of [-2.04,0,2.04]){
      end.box(white,x,2.64,.06,1.95,3.8,.12)
      end.box(x?dark:brown,x,2.69,.14,1.15,2.44,.11)
      end.box(ochre,x,3.99,.18,1.3,.18,.24)
      end.box(red,x,1.43,.17,1.34,.14,.26)
      for(let n=-1;n<=1;n++)end.box(0xeaba78,x+.22*n,4.23,.17,.13,.52,.14,0,n*.22)
    }
    b.box(brown,k*2.12,2.1,3.79,1.36,3.1,.2)
    b.box(0x653824,k*2.12,2,3.91,1.15,2.81,.08)
    for(let j=0;j<3;j++)b.add('post',ochre,k*(.94+1.79*j),2.12,5.05,.098,3.27,.098)
    for(let n=0;n<20;n++)b.box(iron,k*(1.02+.18*n),1.04,5.04,.028,.97,.034)
    b.box(ochre,k*2.78,1.54,5.04,3.64,.079,.1)
  }
  b.add('roof',0xffe5cd,0,3.97,4.64,10,.16,2.21,0,0,.33)
  b.box(cream,0,.58,4.46,9.61,.14,1.53)
  for(let n=0;n<4;n++)b.box(red,0,.076*(n+1),6.31-n*.33,1.91,.152*(n+1),.34)
  root.add(b.build(m))
  sign(root,'E.F.C.B.',-4.84,5.52,0,1.83,.54,-pi/2,'#39332c','#f9eacb')
  walls.add(...archiveCentre,9.25,7.55)
  walls.add(archiveCentre[0],archiveCentre[1]+4.35,9.48,1.59)
  const wing=new Batch()
  for(const [x,z,w,d,h,c] of [[14.85,470.33,7.8,17.68,4.8,0xf5f4ee],[15.73,484.6,8.41,9.17,4,0xfffaf4],[8,474,6.3,8,3.45,0xe3ddd1]]){
    const block=wing.at(x-archiveCentre[0],0,z-archiveCentre[1])
    block.add('wall',c,0,h/2-.12,0,w,h+.24,d)
    block.box(white,0,h,0,w+.27,.16,d+.24)
    block.box(0x8d4536,0,.22,0,w+.15,.47,d+.15)
    walls.add(x,z,w,d)
  }
  wing.box(0xc56854,10.76,2.59,2.55,1.73,5.19,4.57)
  for(const x of [5.53,8.36])wing.add('glass',0x8c9ea2,x,1.65,4.25,1.27,1.69,.14)
  for(const h of [1,2,3])wing.box(0xafa99a,11.1,h,10.78,.045,.036,9.21)
  root.add(wing.build(m))
  return sign(root,archiveName,11.08,2.63,10.78,7.78,.69,-pi/2,'#695640','#edeae0')
}

// Use the named polygon instead of randomly decorating a machine-detected
// rectangle on the same parcel. Heights and window rhythms are estimates.
function neighbour(root:T.Group,atlas:Streets,m:Materials,walls:Walls,lot:typeof neighbours[number]){
  const [cx,cz]=lot.bounds
  const {name,ring:outline}=lotFront(atlas,lot)
  const points=outline.slice(0,-1).map(([x,z])=>new T.Vector2(x/100-cx,cz-z/100))
  const h=5.5+3.06*(lot.floors-1)
  const geo=new T.ExtrudeGeometry(new T.Shape(points),{depth:h+.3,bevelEnabled:false})
  const shell=new T.Mesh(geo.rotateX(-pi/2).translate(0,-.3,0),m.types.wall[1].clone())
  shell.material.color.set(0xddcfb7)
  shell.castShadow=shell.receiveShadow=true
  root.add(shell)
  const b=new Batch(),modern=new T.Group()
  root.add(modern)
  for(let i=0;i<points.length;i++){
    const a=points[i],d=points[(i+1)%points.length]
    const x=(a.x+d.x)/2,z=-(a.y+d.y)/2
    const angle=Math.atan2(a.y-d.y,a.x-d.x)
    const width=a.distanceTo(d),side=b.at(x,0,z,angle)
    walls.add(x+cx,z+cz,width,.21,angle)
    side.box(lot.trim,0,h-.36,0,width+.24,.72,.55)
    side.box(white,0,h,.02,width+.4,.18,.82)
    side.add('brick',0xd7c6b8,0,.35,0,width,.78,.23)
    const bays=Math.max(1,Math.floor(width/3.6))
    const interval=width/bays
    if(width<3)continue
    for(let k=0;k<bays;k++){
      const u=(k+.5)*interval-width/2
      side.add('glass',0x547686,u,1.88,.13,interval-.32,3.36,.14)
      side.box(0xd9d8c7,u,1.9,.23,.069,3.43,.08)
      side.box(0xd9d8c7,u,2.53,.23,interval-.28,.083,.08)
      for(let j=1;j<lot.floors;j++){
        const y=3.1+j*3.06
        side.box(white,u,y,.05,2.44,1.93,.31)
        side.add('glass',0x638593,u,y,.23,2.14,1.68,.12)
        side.box(lot.trim,u,y,.31,.12,1.74,.11)
        side.box(cream,u,y-1,.26,2.64,.18,.73)
      }
    }
    if(i===lot.front){
      const hotel=lot.id==='w1535960597',terminal=lot.id==='w491352729'
      side.box(lot.trim,0,4.03,.74,width,1.04,1.74)
      side.box(white,0,3.54,.77,width+.18,.12,1.92)
      // Recessed double doors with a transom under the awning.
      side.box(0x354542,0,1.68,.34,4.32,3.35,.24)
      for(const k of sides){
        side.add('glass',0x86a4a6,k*.91,1.44,.5,1.74,2.81,.09)
        side.add('brass',0xc8b293,k*.157,1.23,.64,.052,.71,.073)
        side.box(0xefdcb4,k*2.19,1.73,.47,.34,3.47,.71)
        side.add('light',0xffefc9,k*2.21,2.97,.88,.22,.37,.16)
      }
      side.box(cream,0,.045,.71,4.85,.14,1.42)
      if(hotel){
        for(const k of sides){
          side.box(lot.trim,k*3.32,9.1,.45,.4,9.33,.8)
          for(let j=0;j<3;j++){
            const y=5.16+j*3.06
            side.box(cream,k*1.68,y,.94,3.32,.18,1.66)
            side.box(lot.trim,k*1.68,y+.99,1.69,3.32,.065,.084)
            for(let q=0;q<12;q++)side.box(lot.trim,k*(.1+q*.28),y+.53,1.69,.034,.96,.039)
          }
        }
        side.box(0xe0d8ce,0,3.33,2.17,7.23,.19,4.35)
      }else if(terminal){
        for(const k of sides)for(let j=0;j<5;j++){
          side.box(lot.trim,k*(4.1+j*1.17),1.71,.26,.17,3.38,.51)
        }
        side.box(0xffefdb,0,5.54,.77,width,.2,2.18)
      }else{
        side.box(0xe5a847,0,4.66,.82,width,.17,1.85)
        for(let j=-5;j<=5;j++){
          const wing=side.at(j*2.28,0,0)
          wing.box(j%2?lot.trim:0x327398,0,3.23,2.01,2.28,.12,2.26,0,0,.22)
          wing.box(j%2?lot.trim:0x327398,0,2.87,3.1,2.28,.34,.13)
          if(Math.abs(j)<2)continue
          wing.box(0xd1ad6f,0,.54,.32,2.23,.35,.14)
          wing.box(0xf0dca9,0,2.21,.33,2.23,.13,.12)
        }
      }
      sign(modern,name.replace(' Ltda','').toLocaleUpperCase('pt-BR'),x+Math.sin(angle)*1.63,4.06,z+Math.cos(angle)*1.63,
           Math.min(width*.94,hotel?9:15),.92,angle,'#fff4df',hotel||terminal?'#1a4140':'#16497a')
    }
  }
  root.add(b.build(m))
  return modern
}

function towerClock(parent:T.Group,m:Materials) {
  const dial=new T.Group()
  dial.position.set(-7,13.54,21.92)
  parent.add(dial)
  const face=new Batch()
  face.add('disk',white,0,0,0,1.46,1.46,1)
  face.add('ring',gold,0,0,.02,1.53,1.53,1)
  for(let j=0;j<12;j++){
    const a=j*pi/6
    face.box(iron,.57*Math.sin(a),.57*Math.cos(a),.045,.045,j%3?.116:.192,.017,0,-a)
  }
  dial.add(face.build(m))
  const hands=[.39,.57].map(len=>{
    const hand=new T.Mesh(new T.BoxGeometry(.063,len,.04).translate(0,len*.34,.085),new T.MeshStandardMaterial({color:iron}))
    dial.add(hand)
    return hand
  })
  return (time:string)=>{
    const [hour,minutes]=time.split(':').map(Number)
    hands[0].rotation.z=-(hour+minutes/60)*pi/6
    hands[1].rotation.z=-minutes*pi/30
  }
}

// Nine ground-floor bays and six rows of recessed glazing, from the front
// elevation in the 2025 heritage council minutes (pp. 17 and 31).
function cinemaFront(root:T.Group,m:Materials){
  const facade=new Batch(),clay=0xad7156,stone=0xbdb299
  facade.add('brick',0xc1b59d,0,10.62,1.44,26.41,1.11,.31)
  facade.add('brick',0xb0a492,0,4.18,.91,26.29,.87,.47)
  facade.add('brick',0xb28b73,0,3.59,3.34,26.85,.61,.14)
  facade.add('brick',0xb69480,-12.81,7.4,1.33,.89,7.63,1.18)
  for(let j=0;j<=6;j++){
    const y=4.43+.953*j
    facade.box(j%3===0?0xb28970:stone,.38,y,1.16,25.86,.127,1.5)
    facade.box(0xa58d72,.38,y-.048,1.92,25.91,.12,.05)
  }
  for(let i=-4;i<=4;i++){
    const x=.39+2.815*i
    facade.box(0xbaa78a,x-1.4,7.24,.79,.187,5.67,.51)
    for(let j=0;j<6;j++){
      const y=4.91+.953*j
      facade.add('glass',(i+j)%4===0?0x809191:0x5f787d,x,y,.69,2.63,.824,.14)
      for(const k of [-1,0,1])facade.box(0x847a68,x+k*.668,y,.78,.035,.83,.042)
    }
    const u=i*2.866
    facade.add('brick',0xae8775,u-1.4,1.68,.21,.28,3.42,.38)
    if(i<-2){
      facade.box(0x463833,u,1.69,.18,2.61,3.37,.12)
      for(let j=1;j<=18;j++)facade.box(0x958872,u,.177*j,.27,2.58,.032,.037)
      for(let j=-2;j<=2;j++)facade.box(0x84705a,u+j*.51,1.73,.27,.038,3.34,.05)
      continue
    }
    if(i===0)continue
    facade.add('glass',i>1?0x849da6:0x5f706d,u,1.66,.15,2.58,3.25,.13)
    for(const k of [-1,0,1])facade.box(0xc2b89f,u+k*.638,1.65,.26,.048,3.24,.052)
    for(const y of [.48,1.12,2.68])facade.box(0xb5af9f,u,y,.27,2.62,.056,.06)
    if(i===-2)facade.box(clay,u,.48,.27,2.64,.97,.22)
  }
  for(const s of sides){
    facade.box(0xb5af9f,s*1.02,1.6,.34,.072,3.24,.076)
    facade.box(0x867969,s*.99,1.57,-.47,.056,3.14,1.54)
    facade.add('light',0xffe6ae,s*3.37,3.36,1.78,1,.058,.43)
  }
  facade.box(0xb5af9f,0,2.68,.34,2.63,.057,.06)
  root.add(facade.build(m))
  for(const [i,letter] of [...'VIRGÍNIA'].entries())sign(root,letter,-12.81,9.96-i*.695,1.94,.59,.696,0,'#553e32','#cbc0a2')
  sign(root,'CINE TEATRO VIRGÍNIA',0,3.59,3.45,7.1,.57,0,'#f4dcb6','#684432')
}

export async function landmarks(scene:T.Scene,m:Materials,ground:Ground,walls:Walls,atlas:Streets) {
  const models:T.Group[]=[]
  const site=(x:number,z:number,angle:number)=>{
    const group=new T.Group()
    group.position.set(x,ground(x,z),z)
    group.rotation.y=angle
    scene.add(group)
    models.push(group)
    return group
  }
  const build=(x:number,z:number,angle:number,builder:(b:Batch)=>void)=>{
    const b=new Batch(),root=site(x,z,angle)
    builder(b);root.add(b.build(m))
    return root
  }
  const basil=build(basilicaFrame.east,basilicaFrame.south,basilicaFrame.yaw,basilica)
  walls.add(basilicaFrame.east,basilicaFrame.south,23.2,43.5,basilicaFrame.yaw)
  // Warm nave and pale front lighting in the local tourism night photographs.
  const lights=[[-9,11,9,0xffae30],[-9,11,-7,0xffae30],[0,8,26,0xffedc0]].map(([x,y,z,c])=>{
    const light=new T.PointLight(c,0,24)
    light.position.set(x,y,z)
    basil.add(light)
    return light
  })
  const depot=build(stationFrame.east,stationFrame.south,stationFrame.yaw,station)
  sign(depot,'CURVELO',0,5.96,10.17,2.78,.61,0,'#fff8db','#342921')
  for(const end of stationEnds)sign(depot,'CURVELO',end+Math.sign(end)*.31,5.64,0,3.28,.71,Math.sign(end)*pi/2,'#fff8db','#342921')
  const today=new T.Group(),old=new T.Group()
  depot.add(today,old)
  sign(old,'1905',0,4.42,7.75,1.2,.47)
  sign(today,'CENTRO CULTURAL',0,4.45,7.78,3.97,.57,0,'#f7eacc','#345747')
  sign(today,'MUSEU DA CIDADE',-8.25,4.34,7.72,3.09,.48)
  sign(today,'BIBLIOTECA INFANTIL',28.57,4.34,7.72,3.27,.48)
  const exhibition=new Batch()
  for(const k of sides){
    exhibition.box(0xffead2,k*1.4,1.98,0,.1,4,12)
    for(let j=0;j<3;j++) {
      const z=(j-1)*3.62
      exhibition.box(0x563b31,k*1.29,1.7,z,.18,1.51,2.58)
      const map=new T.TextureLoader().load(`./art/${['saogeraldo','virginia','estacao'][j]}.webp`)
      map.colorSpace=T.SRGBColorSpace
      const photo=new T.Mesh(new T.PlaneGeometry(2.43,1.37),new T.MeshBasicMaterial({map}))
      photo.position.set(k*1.18,1.7,z);photo.rotation.y=-k*pi/2;today.add(photo)
    }
  }
  today.add(exhibition.build(m))
  const rails=new Batch()
  for(const k of sides)rails.add('brass',0x645448,0,.057,-11+k*.76,120,.14,.08)
  for(let i=0;i<158;i++)rails.box(brown,i*.75-59,.013,-11,.2,.07,2.54)
  for(const k of sides){
    const train=rails.at(k*15,0,-11)
    train.box(0x335644,0,1.83,0,18,2.56,3.04)
    train.box(cream,0,2.59,0,18.04,1.42,3.06)
    train.box(iron,0,3.42,0,18.51,.36,3.29)
    for(const s of sides) {
      for(let j=-5;j<=5;j++)train.add('glass',0x375168,j*1.45,2.59,s*1.54,1.07,1,.07)
      for(const x of [-7,-5.8,5.8,7])train.add('post',iron,x,.49,s*.89,.86,.28,.86,0,0,pi/2)
    }
  }
  old.add(rails.build(m))
  for(const end of stationEnds){
    const inner=Math.sign(end)*1.4
    walls.add(...stationFrame.world((end+inner)/2,0),Math.abs(end-inner),14.8,stationFrame.yaw)
  }
  const parish=build(matrizFrame.east,matrizFrame.south,matrizFrame.yaw,b=>civic(b,true))
  walls.add(matrizFrame.east,matrizFrame.south,18,43,matrizFrame.yaw)
  const updateClock=towerClock(parish,m)
  sign(parish,'IHS',0,11.48,21.92,1.22,.68,0,'#b18042','#fff6dc')
  // Occupy the rectangular northern portion of the triangular lot; the south
  // edge follows the diagonal alignment of R. Prefeito Irineu Moreira Gonzaga.
  const hall=build(132,-273,pi/2,b=>civic(b,false));walls.add(132,-273,29,24,pi/2)
  sign(hall,'PREFEITURA MUNICIPAL',0,4.37,14.81,10,.82)
  const streetSigns:T.Object3D[]=neighbours.map(lot=>neighbour(site(lot.bounds[0],lot.bounds[1],0),atlas,m,walls,lot))
  streetSigns.push(archive(site(...archiveCentre,0),m,walls))
  streetSigns.push(sign(site(...gymCentre,gymYaw),'GINÁSIO · PRAÇA DE ESPORTES',0,4.43,23.81,10.8,1,0,'#f5edd2','#245366'))
  for(const {stand,frame,side,name,trim} of stadiums(atlas)){
    const terrace=site(...stand,frame.yaw-side*pi/2)
    streetSigns.push(sign(terrace,name.toUpperCase(),0,6.35,4.76,27,1.42,0,'#fff6de',`#${trim.toString(16)}`))
  }
  for(const [x,z,angle,label] of [
    [106,-714,-.26,'PRAÇA SÃO GERALDO'],
    [132,-705,-.96,'AV. JUSCELINO KUBITSCHEK'],
    [-5,393,1.03,'PRAÇA CENTRAL DO BRASIL'],
    [10,333,.1,'R. VISCONDE DE OURO PRETO'],
    [105.4,-23.7,-1.02,'PRAÇA BENEDITO VALADARES'],
    [158,-267,.5,'PRAÇA TIRADENTES'],
    [75,409,-1.2,'AV. ANTÔNIO OLINTO'],
    [269,676,.25,'PRAÇA TANCREDO NEVES'],
    [63,648,-1.32,'PRAÇA DE ESPORTES'],
    [145,-553,1.57,'AV. DOM PEDRO II']
  ] as const) {
    const g=site(x,z,angle),pole=new Batch(),child=new T.Group()
    pole.add('post',0x949da1,0,1.45,0,.082,3,.082)
    pole.box(0x2c5356,0,2.68,0,2.3,.39,.13)
    child.add(pole.build(m))
    for(const k of sides)sign(child,label,0,2.68,k*.076,2.26,.36,k>0?0:pi,'#f5f3e8','#135178')
    g.add(child)
    streetSigns.push(child)
  }
  leque(site(53,-21,0),atlas,m,walls)
  build(...coretoCentre,0,coreto).scale.set(.84,1,.84)
  walls.add(...coretoCentre,6.35,6.35)
  const spray=fountain(site(...fountainCentre,0),atlas,m,walls)
  const cinema=site(cinemaFrame.east,cinemaFrame.south,cinemaFrame.yaw)
  cinema.scale.x=cinemaScale
  const loader=new GLTFLoader()
  const [outside,inside]=await Promise.all(['Virginia-front','Virginia-1963'].map(async file=>{
    const obj=(await loader.loadAsync(`./city/${file}.glb`)).scene
    obj.traverse(n=>{
      if(!(n instanceof T.Mesh))return
      n.material.flatShading=true;n.material.metalness=0;n.material.roughness=.73
      n.castShadow=n.receiveShadow=true
      const colors=n.geometry.getAttribute('color')
      const c=new T.Color()
      for(let i=0;i<colors.count;i++){
        c.fromBufferAttribute(colors,i).convertSRGBToLinear()
        colors.setXYZ(i,c.r,c.g,c.b)
      }
    })
    cinema.add(obj)
    return obj
  }))
  inside.position.set(0,.12,-8)
  outside.getObjectByName('Shopfront')!.visible=false
  const b=new Batch()
  const cinemaWall=(x:number,z:number,w:number,d:number)=>walls.add(...cinemaFrame.world(x*cinemaScale,z),w*cinemaScale,d,cinemaFrame.yaw)
  for(let i=-7;i<=7;i++)if(i) {
    b.add('glass',0x56625e,i*1.69,1.7,0,1.59,3.4,.13)
    b.box(iron,i*1.69,3.25,0,1.69,.19,.23)
  }
  b.box(cream,0,9.1,-24,26,2.45,48)
  b.box(cream,0,4,-48,26,8,.3)
  b.box(0x581e1a,0,4.15,-45,23.5,7.4,1)
  b.add('light',0xffebc2,0,4.41,-44.41,14.2,5,.2)
  b.box(0x371c16,0,1,-42,19,2,3)
  for(const k of sides) {
    for(let i=0;i<10;i++)b.add('light',gold,k*12.57,4,-3-i*4,.42,.58,.47)
    cinemaWall(k*6.92,0,12,.3)
    cinemaWall(k*13,-24,.45,48)
    cinemaWall(k*7,-2,2.15,1.4)
  }
  cinemaWall(0,-47,26,5)
  for(const [x,w] of [[0,6.8],[7.85,6.6],[-7.85,6.6]])cinemaWall(x,-21,w,25.5)
  cinemaWall(0,-36,14,7.4)
  cinema.add(b.build(m))
  const historic=sign(cinema,'CINE TEATRO VIRGÍNIA',0,3.65,3.32,10.21,.89,0,'#ffd889','#6a352a')
  const modern=new T.Group()
  cinema.add(modern)
  cinemaFront(modern,m)
  const coaches=new Walls()
  for(const k of sides)coaches.add(...stationFrame.world(k*15,-11),18.5,3.3,stationFrame.yaw)
  let afterDark=0
  function uplights(){
    for(const [i,lamp] of lights.entries())lamp.intensity=(i===2?225:104)*afterDark*Number(today.visible)
  }
  function setTime(time:string,night:number){
    updateClock(time);afterDark=night;uplights()
  }
  function era(present:boolean) {
    for(const sign of streetSigns)sign.visible=present
    modern.visible=today.visible=present
    uplights()
    historic.visible=old.visible=!present
    for(const name of ['Glazing','Fins','Mullions'])outside.getObjectByName(name)!.visible=!present
    for(const name of ['Parapet','Upper']){
      const part=outside.getObjectByName(name) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
      part.material.color.set(present?0xb09072:0xffffff)
    }
    for(const name of ['StallsSeats','StallsBacks','GallerySeats','GalleryBacks']){
      const part=inside.getObjectByName(name) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
      const colors=part.geometry.getAttribute('color')
      const c=new T.Color(present?0xc1c679:0x82261d)
      for(let i=0;i<colors.count;i++)colors.setXYZ(i,c.r,c.g,c.b)
      colors.needsUpdate=true
    }
  }
  return {models,era,coaches,setTime,spray}
}
