import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Batch,pi,sign,Walls,type Materials} from './kit'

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
      b.add('glass',0x263f49,x,y+h/2,z+.025,w,h,.06)
      b.box(cream,x+s*w*.17,y+h/2,z+.08,.048,h,.07)
    }
  }
  if(!isDoor) b.box(trim,x,y,z+.07,w+.31,.15,.24)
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
  for(const s of sides) {
    const x=s*8.48
    b.add('wall',0xfffdeb,x,4,0,6,8,42)
    b.add('roof',0x99a49a,x,8.88,0,6.75,.25,42.35,0,-s*.3)
    const tx=s*4.55
    b.box(cream,tx,8.07,20.1,2.25,16.15,2.46)
    for(const k of sides)b.box(green,tx+k*1.06,8.05,21.39,.18,16.1,.21)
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
      }
    }
    for(const y of [1.22,7.73,8])b.box(green,x,y,0,6.25,.18,42.29)
    b.box(green,s*11.48,4,21,.34,8,.48)
    b.box(green,s*11.48,7.55,0,.34,.24,42)
    b.box(green,s*5.55,13.81,0,.28,.21,42)
  }
  for(const x of [-8.42,0,8.42]){
    b.box(cream,x,4.27,21.13,5.71,6.41,.19)
    gable(b,x,6.66,21.3,5.95,2.44,.62,green)
    portal(b,x,1.1,21.34,2.69,3.62,green,true)
    for(const s of sides){
      b.box(green,x+s*2.68,3.98,21.46,.32,5.81,.41)
      b.box(green,x+s*2.05,1.34,21.46,1,.54,.49)
    }
    portal(b,x,6.7,21.63,.46,.86,green)
  }
  b.box(cream,0,17,-9,5.2,6.1,5.2)
  for(const k of [0,1,2,3]){
    const a=k*pi/2
    const side=b.at(Math.sin(a)*2.6,0,-9+Math.cos(a)*2.6,a)
    for(const x of [-1.38,0,1.38])portal(side,x,15.87,0,.86,2.6,green)
    gable(side,0,20,0,5.6,2.1,.28,green)
  }
  b.add('spire',green,0,21,-9,7.5,4.52,7.5)
  cross(b,0,24,-9)
  for(let i=0;i<7;i++) {
    b.box(0xa1896e,0,.08*(i+1),23.8-.35*i,23.6,.16*(i+1),.39)
    b.box(0xd8c19c,0,.16*(i+1),23.8-.35*i,23.6,.044,.42)
  }
}

function station(b:Batch) {
  const red=0x953f2f
  for(const k of sides){
    const wing=b.at(k*21.22,0,0)
    wing.add('wall',0xffbf72,0,2.58,0,36.5,5.16,13.6)
    wing.box(red,0,.51,0,36.72,1.02,13.75)
    wing.box(cream,0,4.81,0,36.85,.24,13.8)
    for(const s of sides){
      wing.add('roof',0xffffff,0,6.1,s*3.79,37.35,.2,8.2,0,0,s*.27)
      const facade=wing.at(0,0,s*6.83,s<0?pi:0)
      for(let i=-5;i<=5;i++) {
        portal(facade,i*3.23,1.14,0,1.41,2.12,cream)
        for(let j=0;j<2;j++)facade.box(brown,i*3.23+(j-.5)*1.59,2.15,.13,.18,2.3,.25)
      }
      for(let i=-3;i<=3;i++){
        facade.box(red,5.97*i,2.56,0,.36,5.16,.43)
        facade.box(cream,5.97*i,4.65,0,.52,.28,.6)
      }
    }
    const annex=b.at(k*44.7,0,.1)
    annex.add('wall',0xfffdec,0,2.32,0,10,4.63,12)
    gable(annex,0,4.62,0,10.5,2.1,12.96,red)
    for(const x of [-3,0,3]) portal(annex,x,x?1:0,6.03,1.44,x?2:3,red,!x)
    b.add('wall',0xffcc87,k*2.26,2.6,0,1.68,5.2,13.6)
    b.box(red,k*1.56,2.08,6.83,.28,4.15,.32)
    b.box(red,k*2.79,2.54,8.34,.38,5.07,.38)
    b.box(cream,k*2.79,4.69,8.34,.64,.24,.64)
    b.box(cream,k*2.79,.26,8.34,.58,.52,.58)
    b.add('roof',0xffffff,k*1.8,5.96,.3,4,.21,17.6,0,-k*.46)
    for(let i=0;i<13;i++)b.add('ball',cream,k*.27*i,6.53-.135*i,9.1,.22,.32,.15)
  }
  // The centre bay is a public room, with a clear passage to the platform.
  b.box(0xf1c880,0,4.5,6.7,3,1.42,.24)
  b.add('arch',cream,0,3.57,6.83,3.04,2.6,1.45)
  b.box(brown,0,4.91,0,6.35,.18,13.6)
  for(const x of [-2.95,2.95])b.box(brown,x,2.45,0,.12,4.9,13.55)
  gable(b,0,5.07,.25,6.3,1.75,17.4,red)
  for(const z of [-4,0,4])b.add('light',0xffeab2,0,4.78,z,.72,.11,.72)
}

function civic(b:Batch,church:boolean) {
  const w=church?18:29
  const trim=church?0xe8bc75:0x755842
  b.add('wall',0xfcf3da,0,5,0,w,10,church?42:24)
  const face=b.at(0,0,church?21:12)
  if(church) {
    gable(b,0,10,0,w+.32,2.36,42.6,0x99492f)
    b.box(cream,0,10.06,21.26,12,2.56,.51)
    b.add('disk',cream,0,11.1,21.57,6.1,5.37,1)
    b.add('arch',trim,0,11.1,21.64,6.1,5.37,.9)
    cross(b,0,14.34,21.47)
    for(const s of sides) {
      b.box(cream,s*7,7.8,19,3.9,15.6,5.24)
      for(const y of [1,9.9,11,15.6])b.box(trim,s*7,y,19,4.32,.4,5.63)
      portal(b,s*7,11.71,21.63,1.44,1.98,trim)
      for(const k of sides) {
        b.box(trim,s*7+k*1.75,7.9,21.65,.32,15.6,.31)
        b.add('spire',cream,s*7+k*1.75,16.41,21.65,.58,1.45,.58)
      }
      portal(b,s*7,6.15,21.65,1.14,1.78,trim)
      portal(b,s*3.59,6.15,21,1.14,1.78,trim)
      b.add('spire',white,s*7,17.82,19,5.24,4.6,5.24)
      cross(b,s*7,20.72,19)
      for(let i=0;i<7;i++) portal(b.at(9*s,0,i*5.55-18,s*pi/2),0,3,0,1.9,3.25,trim)
    }
    rose(face,11.26,.78,1.25,trim)
    gable(face,0,4.96,.5,5.24,1.32,1,trim)
    portal(face,0,0,.05,2.73,3.64,trim,true)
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

export async function landmarks(scene:T.Scene,m:Materials,ground:Ground,walls:Walls) {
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
  build(117,-745,.2,basilica);walls.add(117,-745,23.2,43.5,.2)
  const depot=build(-24.2,397,pi/2,station)
  sign(depot,'CURVELO',0,5.75,9.1,3.25,.67)
  const today=new T.Group(),old=new T.Group()
  depot.add(today,old)
  sign(old,'1905',0,4.42,6.86,1.2,.47)
  sign(today,'CENTRO CULTURAL',0,4.45,6.89,3.97,.57,0,'#f7eacc','#345747')
  sign(today,'MUSEU DA CIDADE',-6.46,4.54,7.03,4,.56)
  sign(today,'BIBLIOTECA INFANTIL',28.7,4.54,7.03,4.4,.56)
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
  for(const k of sides)walls.add(-24.2,397+k*25.55,48.3,13.6,pi/2)
  build(172,-287,0,b=>civic(b,true));walls.add(172,-287,18,43)
  // Occupy the rectangular northern portion of the triangular lot; the south
  // edge follows the diagonal alignment of R. Prefeito Irineu Moreira Gonzaga.
  const hall=build(132,-273,pi/2,b=>civic(b,false));walls.add(132,-273,29,24,pi/2)
  sign(hall,'PREFEITURA MUNICIPAL',0,4.37,14.81,10,.82)
  const streetSigns:T.Group[]=[]
  for(const [x,z,angle,label] of [
    [106,-714,-.26,'PRAÇA SÃO GERALDO'],
    [132,-705,-.96,'AV. JUSCELINO KUBITSCHEK'],
    [-5,393,1.03,'PRAÇA CENTRAL DO BRASIL'],
    [10,333,.1,'R. VISCONDE DE OURO PRETO'],
    [100,-22,-1.02,'PRAÇA BENEDITO VALADARES'],
    [158,-267,.5,'PRAÇA TIRADENTES'],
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
  for(const [x,z] of [[53,-21],[196,-236]]) {
    build(x,z,0,b=>{
      b.add('post',cream,0,.6,0,8,1.2,8)
      for(let i=0;i<10;i++){
        const a=i*pi/5
        b.add('post',green,3.55*Math.sin(a),2.92,3.55*Math.cos(a),.21,3.6,.21)
      }
      if(x===53) {
        for(let j=-7;j<=7;j++) b.box(j%2?0xd88c4b:cream,Math.sin(j*.18)*3.1,1.2+Math.cos(j*.18)*3.1,-2.31,1.02,6,.38,0,-j*.18)
      } else {
        b.add('spire',green,0,5.8,0,10.26,2.4,10.26)
        b.add('ball',gold,0,7,0,.45,.45,.45)
      }
    })
    walls.add(x,z,7.6,7.6)
  }
  const cinema=site(112,-8,-pi/2)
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
    walls.add(112,-8+k*6.92,12,.3,-pi/2)
    walls.add(136,-8+k*13,48,.45)
    walls.add(114,-8+k*7,1.4,2.15)
  }
  walls.add(159,-8,5,26)
  for(const [z,w] of [[-8,6.8],[-.15,6.6],[-15.85,6.6]])walls.add(133,-8+z+8,25.5,w)
  walls.add(148,-8,7.4,14)
  cinema.add(b.build(m))
  const historic=sign(cinema,'CINE TEATRO VIRGÍNIA',0,3.65,3.32,10.21,.89,0,'#ffd889','#6a352a')
  const modern=sign(cinema,'V I R G Í N I A',0,3.65,3.32,10.21,.89,0,'#ffefd9','#593932')
  const coaches=new Walls()
  for(const k of sides)coaches.add(-35.2,397+k*15,3.3,18.5)
  function era(present:boolean) {
    for(const sign of streetSigns)sign.visible=present
    modern.visible=today.visible=present
    historic.visible=old.visible=!present
    for(const name of ['Parapet','Upper','Mullions']){
      const part=outside.getObjectByName(name) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
      part.material.color.set(present?0xb27357:0xffffff)
    }
    for(const name of ['StallsSeats','StallsBacks','GallerySeats','GalleryBacks']){
      const part=inside.getObjectByName(name) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
      const colors=part.geometry.getAttribute('color')
      const c=new T.Color(present?0xc1c679:0x82261d)
      for(let i=0;i<colors.count;i++)colors.setXYZ(i,c.r,c.g,c.b)
      colors.needsUpdate=true
    }
  }
  return {models,era,coaches}
}
