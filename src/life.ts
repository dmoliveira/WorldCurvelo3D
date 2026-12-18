import * as T from 'three'
import {Batch,pi,random,type Materials,type Part} from './kit'
import {prefs,distance,type Pair} from './places'
import type {City} from './city'
import {car} from './motor'
import {parkingSpots} from './placement'

const ink=0x211e1b,chrome=0xc8ccc1,ivory=0xffedcf
const clothes=[0xc9894b,0x76a8ac,0xebe3c4,0xad4b3c,0x62785d,0x456579,0xf2cb72]
const skins=[0xbf754c,0x84472c,0xedac7a,0x6a3f2b,0xd49768]
const vehicles=[0x7baeb4,0xe6ca94,0x5f7e63,0x944335,0x467581,0xd9d1c2]
const modern=[0xf4f3ec,0x3e5f82,0x495058,0xb12820,0x263134,0xbfc2c5]
const sides=[-1,1]
const vector=new T.Vector3()
const transform=new T.Matrix4()
const matrix=new T.Matrix4()
const joint=new T.Matrix4()
const temp=new T.Color()

// A single instance stream per shape, even when parts belong to different walkers.
class Stream {
  meshes=new Map<Part,T.InstancedMesh>()
  constructor(public root:T.Group, public m:Materials){}
  reset(){
    for(const mesh of this.meshes.values()) mesh.count=0
  }
  write(batch:Batch,pose:T.Matrix4){
    for(const [name,items] of batch.parts) {
      let mesh=this.meshes.get(name)
      if(!mesh) {
        const [geo,mat]=this.m.types[name]
        mesh=new T.InstancedMesh(geo,mat,2048)
        mesh.count=0;mesh.frustumCulled=false
        mesh.castShadow=true
        mesh.receiveShadow=true
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        this.meshes.set(name,mesh);this.root.add(mesh)
      }
      for(const {matrix:local,color} of items) {
        if(mesh.count>=mesh.instanceMatrix.count)break
        mesh.setMatrixAt(mesh.count,matrix.multiplyMatrices(pose,local))
        mesh.setColorAt(mesh.count++,temp.set(color))
      }
    }
  }
  finish(){
    for(const mesh of this.meshes.values()) {
      mesh.visible=!!mesh.count
      if(!mesh.count)continue
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor!]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true
      }
    }
  }
}
function person(id:number,period:boolean) {
  const b=new Batch(),limbs:Batch[]=[]
  const shirt=clothes[id%7],skin=skins[id%5],hair=id%4?0x39241b:0x594233
  const skirt=period&&id%2===0
  const trousers=skirt?shirt:[0x503c31,0x2c3b4f,0x68604d][id%3]
  b.add('ball',shirt,0,1.19,0,.43,.67,.279)
  b.add('trunk',shirt,0,1.12,0,.35,.41,.245,0,0,pi)
  b.add('ball',trousers,0,.907,0,.36,.29,.252)
  if(skirt)b.add('trunk',shirt,0,.71,0,.56,.57,.47)
  b.add('post',skirt?ivory:ink,0,.994,0,.347,.046,.258)
  b.add('post',skin,0,1.49,0,.145,.21,.144)
  b.add('ball',skin,0,1.63,.014,.235,.303,.236)
  b.add('ball',hair,0,1.716,-.018,.25,.18,.25)
  b.add('ball',hair,0,1.646,-.075,.23,.214,.141)
  b.add('ball',skin,0,1.605,.131,.034,.054,.045)
  if(!(id%2))b.add('ball',hair,0,1.604,-.144,.17,.208,.163)
  if(period&&id%3!==1) {
    b.add('post',0xd4b77b,0,1.757,0,.433,.027,.41)
    b.add('trunk',0xedd19a,0,1.813,0,.278,.15,.268)
    b.add('post',0x704832,0,1.79,0,.258,.037,.254)
  }
  for(const s of sides) {
    b.add('ball',ink,s*.049,1.645,.123,.019,.015,.019)
    b.add('ball',skin,s*.115,1.62,0,.033,.067,.04)
    b.add('ball',ivory,s*.074,1.433,.09,.143,.047,.11,0,s*.41)
    const leg=new Batch()
    leg.add('trunk',skirt?skin:trousers,s*.092,-.411,0,.119,.819,.139,0,0,pi)
    leg.add('ball',0x35271e,s*.092,-.84,.053,.136,.119,.252)
    const arm=new Batch()
    arm.add('ball',shirt,s*.213,-.109,0,.137,.34,.159,0,s*.12)
    arm.add('trunk',skin,s*.237,-.375,.027,.099,.327,.098,0,s*.056,-.12)
    arm.add('ball',skin,s*.245,-.571,.059,.089,.165,.104)
    limbs.push(leg,arm)
  }
  return {b,limbs}
}
function dog() {
  const b=new Batch(),limbs:Batch[]=[]
  b.add('ball',ivory,0,.39,0,.25,.29,.72)
  b.add('ball',0xaf632c,0,.437,-.135,.253,.24,.42)
  b.add('ball',0xca7838,0,.563,.309,.245,.267,.283)
  b.add('ball',ivory,0,.521,.432,.177,.154,.209)
  b.add('ball',ink,0,.55,.518,.091,.064,.074)
  b.add('post',0xc63323,0,.468,.239,.248,.04,.246)
  b.add('trunk',ivory,0,.51,-.411,.07,.351,.073,0,0,-.82)
  for(const s of sides) {
    b.add('ball',ink,s*.061,.603,.423,.034,.033,.03)
    b.add('ball',0x5b321b,s*.117,.563,.28,.113,.239,.136,0,s*.25)
    for(const k of sides) {
      const leg=new Batch()
      leg.add('trunk',ivory,s*.082,-.159,k*.202,.089,.33,.094,0,0,pi)
      leg.add('ball',ivory,s*.082,-.312,k*.202+.02,.093,.076,.136)
      limbs.push(leg)
    }
  }
  return {b,limbs}
}
function pigeon() {
  const b=new Batch(),limbs:Batch[]=[]
  b.add('ball',0x69717a,0,.175,0,.144,.167,.32)
  b.add('ball',0x2c534d,0,.245,.111,.115,.18,.132)
  b.add('ball',0x323b48,0,.301,.13,.113,.116,.135)
  b.box(0xef9e4a,0,.299,.201,.028,.018,.079)
  b.box(0x414854,0,.178,-.154,.115,.04,.172,0,0,.24)
  for(const s of sides) {
    b.box(0xac543f,s*.029,.064,0,.014,.12,.018)
    const wing=new Batch()
    wing.add('ball',0x495264,s*.154,0,0,.329,.029,.174)
    limbs.push(wing)
  }
  return {b,limbs}
}
function vehicle(id:number,period:boolean) {
  const b=new Batch(),length=4.6,color=(period?vehicles:modern)[id%6]
  if(id%6!==1) {
    car(b,color,period)
    return {b,limbs:[]}
  }
  b.box(ink,0,.313,0,1.49,.209,length-.71)
  b.add('body',color,0,.712,0,1.81,.814,length-.132)
  b.add('body',period?ivory:color,0,1.411,0,1.713,1.195,4.37)
  b.add('body',period?ivory:color,0,2.017,0,1.8,.145,4.438)
  b.add('body',ink,0,.674,2.244,.88,.23,.071)
  for(const s of sides){
    b.box(color,s*.708,.699,0,.21,.636,2.07)
    b.add('brass',chrome,s*.838,.406,0,.121,.089,2.03)
    b.add('brass',chrome,s*.823,.873,0,.052,.044,2.778)
    b.add('brass',chrome,s*.839,1.034,.176,.035,.042,.215)
    b.add('brass',chrome,0,.4,s*(length/2-.012),1.67,.14,.148)
    b.add('glass',0x435860,0,1.507,s*2.189,1.49,.612,.027)
    for(const k of sides) {
      const u=s*.763,z=k*1.425
      for(const [r,dx,mat] of [[.664,.065,ink],[.493,.172,period?ivory:0x28292c],[.398,.18,period?ink:0x9da1a5],[.314,.19,chrome]]) {
        b.add('post',mat,u+s*dx,.343,z,r,dx<.1?.219:.033,r,0,pi/2)
      }
      b.add('ball',chrome,u+s*.208,.343,z,.086,.287,.287)
      b.add(k===1?'light':'ball',k===1?0xffefba:0xaa2118,s*.632,.794,k*2.222,.36,.172,.145)
    }
    for(let i=0;i<4;i++)b.add('glass',0x506978,s*.866,1.5,i-1.5,.031,.6,.88)
  }
  b.box(0x333437,0,.597,-length/2+.011,.465,.155,.074)
  for(let i=0;i<6;i++)b.box(chrome,i*.054-.143,.6,-length/2-.033,.029,.071,.014)
  return {b,limbs:[]}
}

type Kind='person'|'dog'|'car'|'bird'
interface Actor {
  kind:Kind; id:number; b:Batch; limbs:Batch[]; from:Pair; to:Pair; pos:Pair
  length:number; phase:number; angle:number; speed:number; flight:number; size:number
  lane?:T.CatmullRomCurve3
}
export class Life {
  root=new T.Group()
  stream:Stream
  shadows:T.InstancedMesh
  actors:Actor[]=[]
  time=0
  follow:Actor|undefined
  near:Actor|undefined
  traffic=0
  anchor:Pair=[Infinity,Infinity]
  era=''
  constructor(public city:City){
    city.scene.add(this.root)
    this.stream=new Stream(this.root,city.m)
    const c=document.createElement('canvas');c.width=c.height=64
    const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(32,32,1,32,32,32)
    g.addColorStop(0,'#000b');g.addColorStop(.47,'#0006');g.addColorStop(1,'#0000')
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
    this.shadows=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-pi/2),new T.MeshBasicMaterial({
      map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
    }),180)
    this.shadows.frustumCulled=false
    this.root.add(this.shadows)
  }
  populate(player:Pair) {
    this.anchor=[...player]
    this.era=prefs.era
    const period=this.era==='1963',rng=random(1887)
    this.actors=[]
    this.follow=undefined
    const put=(kind:Kind,from:Pair,to:Pair,speed:number,phase=rng(),id=this.actors.length,angle=0,lane?:T.CatmullRomCurve3)=>{
      if(!lane&&distance(player,from)>150&&distance(player,to)>150)return
      const model=kind==='person'?person(id,period):kind==='dog'?dog():kind==='car'?vehicle(id,period):pigeon()
      const actor:Actor={...model,kind,id,from,to,pos:[...from],lane,length:lane?.getLength()??distance(from,to),phase,angle,speed,flight:0,size:kind==='person'?.92+(id%6)*.026:1}
      this.actors.push(actor)
      return actor
    }
    const walk=(a:Pair,b:Pair,count:number)=>{
      for(let i=0;i<count;i++) {
        const shift=(i%3)*.64
        const offset=([x,z]:Pair):Pair=>[x+shift,z+shift]
        put('person',offset(a),offset(b),.82+rng()*.58,(i/count+.08)%1/2+(i%2)*.5)
      }
    }
    walk([108,-718],[131,-720],7)
    walk([92,-690],[104,-711],3)
    walk([-15,355],[-14.8,441],13)
    walk([-1.6,379],[-1.6,429],5)
    walk([-10,452],[-10,495],3)
    walk([107,-19],[106,5],7)
    walk([48,-7],[94,-6],7)
    walk([156,-262],[180,-258],6)
    walk([155,-257],[166,-253],4)
    for(const {frame,side,w,d} of this.city.fields){
      walk(frame.world(side*(w/2+2),-22),frame.world(side*(w/2+2),22),5)
      walk(frame.world(-20,d/2+3),frame.world(20,d/2+3),3)
    }
    for(const [x,z] of [[109,-718],[-6,400],[79,-13],[52,-12],[172,-258]]){
      put('dog',[x,z],[x+6,z+2],.82,.08)
      for(let i=0;i<6;i++){
        const a=x+rng()*5-2,c=z+rng()*6-3
        put('bird',[a,c],[a+1,c-2],.27)
      }
    }
    // Cars on long circuits can enter the current block from outside it.
    for(const {curve,cars,speed,length,phase} of this.city.traffic.routes){
      for(let i=0;i<cars;i++){
        const t=(phase+i/cars+this.time*speed/length)%1
        const start=curve.getPointAt(t),at:Pair=[start.x,start.z]
        put('car',at,at,speed,t,i,0,curve)
      }
    }
    for(const {at,yaw,id} of parkingSpots)put('car',at,at,0,0,period&&id===2?1:id,yaw)
    walk([80,370],[77,431],5)
    walk([242,657],[266,658],4)
    let count=0
    for(const {x,z,u,v,w,l,localTraffic} of this.city.near) {
      if(w<5||l<24||count>32)continue
      const side=rng()>.5?1:-1
      const point=(n:number,d:number):Pair=>[x+(n*u+side*d*v)/l,z+(n*v-side*d*u)/l]
      const a=point(3,w*.5+.75),b=point(l-3,w*.5+.75)
      if(distance(a,player)>120&&distance(b,player)>120)continue
      if(!this.city.walls.blocked(...a)&&!this.city.walls.blocked(...b))walk(a,b,2)
      if(localTraffic&&l>32) {
        // Drive on the right, independent of the chosen pedestrian sidewalk.
        const lane=(n:number,k:number)=>{
          const [a,b]=point(n,-side*w*k)
          return new T.Vector3(a,0,b)
        }
        const curve=new T.CatmullRomCurve3([
          lane(4,.23),lane(l/2,.23),lane(l-4,.23),lane(l-2,0),
          lane(l-4,-.23),lane(l/2,-.23),lane(4,-.23),lane(2,0),
        ],true)
        const phase=rng(),start=curve.getPointAt(phase)
        const car=put('car',[start.x,start.z],[start.x,start.z],4.8+rng()*3,phase)
        if(car){car.lane=curve;car.length=curve.getLength()}
      }
      count++
    }
  }
  act() {
    if(this.near?.kind==='dog'){
      this.follow=this.follow?undefined:this.near
      return this.follow?'O cachorro agora acompanha você.':'O cachorro voltou a passear.'
    }
    return ['Boa tarde! O trem parava aqui antes de seguir viagem.','A praça enche quando os sinos tocam.','Já viu as luzes do Cine Virgínia?','Um café depois da caminhada cai bem, né?'][this.near!.id%4]
  }
  update(dt:number,player:Pair){
    if(this.era!==prefs.era||distance(this.anchor,player)>81)this.populate(player)
    this.near=undefined
    this.time+=dt
    this.traffic=0
    this.stream.reset()
    this.shadows.count=0
    for(const actor of this.actors) {
      const {id,kind,from,to,pos,speed,length,limbs,size}=actor
      const dog=kind==='dog', car=kind==='car', bird=kind==='bird'
      const d=distance(pos,player)
      if(bird&&d<2.7&&actor.flight===0)actor.flight=6
      actor.flight=Math.max(0,actor.flight-dt)
      const flying=actor.flight>0
      const stop=d<(car?3.6:2.4)&&!bird
      if(!stop&&length)actor.phase=(actor.phase+dt*speed/((actor.lane?1:2)*length))%1
      if(this.follow===actor) {
        if(d>2) {
          pos[0]+=(player[0]-pos[0])*dt*4/d
          pos[1]+=(player[1]-pos[1])*dt*4/d
        }
      } else if(actor.lane){
        const p=actor.lane.getPointAt(actor.phase,vector)
        pos[0]=p.x;pos[1]=p.z
        const dir=actor.lane.getTangentAt(actor.phase,vector)
        actor.angle=Math.atan2(dir.x,dir.z)
      } else if(length){
        const t=1-Math.abs(2*actor.phase-1)
        pos[0]=from[0]+t*(to[0]-from[0]);pos[1]=from[1]+t*(to[1]-from[1])
        actor.angle=Math.atan2(to[0]-from[0],to[1]-from[1])+(actor.phase>.5?pi:0)
      }
      if(d>95||(!car&&this.city.walls.blocked(...pos)))continue
      if(car&&speed)this.traffic=Math.max(this.traffic,1/(1+d*.27))
      if(!bird&&!car&&(stop||this.follow===actor)){
        actor.angle=Math.atan2(player[0]-pos[0],player[1]-pos[1])
        if(d<2.6)this.near=actor
      }
      const [x,z]=pos
      const ground=this.city.ground(x,z)
      const wave=Math.sin(this.time*(dog?9:5.7)+id)*Number(!stop)
      const lift=flying?Math.sin(actor.flight*pi/6):0
      const offset=car?0:bird?lift*(5+id%4):.022*wave*wave
      const px=x+lift*(id%2?4:-4)
      const pz=z-lift*6
      transform.makeRotationY(actor.angle)
      if(car) {
        const u=Math.sin(actor.angle),v=Math.cos(actor.angle)
        const slope=(this.city.ground(x-u,z-v)-this.city.ground(x+u,z+v))*.5
        transform.multiply(joint.makeRotationX(Math.atan(slope)))
      }
      transform.scale(vector.setScalar(size)).setPosition(px,ground+.018+offset,pz)
      this.stream.write(actor.b,transform)
      for(let i=0;i<limbs.length;i++){
        const swing=(i===0||i===3?1:-1)*wave
        if(bird)joint.makeRotationZ((i?1:-1)*(flying?Math.sin(this.time*22):-.98)).setPosition(0,.22,0)
        else joint.makeRotationX(swing*(dog?.39:.43)).setPosition(0,dog?.341:i%2?1.39:.91,0)
        this.stream.write(limbs[i],joint.premultiply(transform))
      }
      const w=car?2.96:bird?.46:1.1
      if(!flying&&this.shadows.count<this.shadows.instanceMatrix.count) {
        matrix.copy(transform).scale(vector.set(w,1,car?5.8:w))
        matrix.setPosition(x,ground+.036,z)
        this.shadows.setMatrixAt(this.shadows.count++,matrix)
      }
    }
    this.shadows.instanceMatrix.needsUpdate=true
    this.stream.finish()
  }
}
