import * as T from 'three'
import {Batch,clamp,pi,random,Walls,type Materials} from './kit'
import {type Pair,type Streets,type Blocks,places,prefs} from './places'
import {busBays,coretoCentre,gymCentre,localSights,neighbours,parkingSpots,rowTrees,sportsCentre,stadiums} from './placement'
import {coach} from './motor'
import {centroTraffic} from './traffic'
import {fitness,pitch,playground,sportsHalls,stadium} from './sports'
import type {Ground} from './landmarks'

const foundations=[
  [117,-745,40,62],[-24,421,48,84],[90,-16,73,53],[157,-270,53,56],
  [116,404,36,37],[277,632,41,34],[132,630,69,61],
  [218,1318,55,63],[950,987,65,53],[-1049,333,76,70],
]
const reservedLots=[
  [116,-745,17,26],[-25,405,9,49],[136,-6,26,16],[172,-288,11,23],[132,-273,15,17],
  [...coretoCentre,5,5],[117,-703,25,15],[55,-25,33,33],[-6,397,16,47],[173,-259,11,7],
  [5,479,17,23],[...gymCentre,26,22],[...sportsCentre,40,42],...neighbours.map(n=>n.bounds)
]
export function elevation(grid:number[][]):Ground {
  const sample=(x:number,z:number)=>{
    const u=clamp((x+1680)/20,0,183.999), v=clamp((z+2200)/20,0,192.999)
    const i=Math.floor(u), j=Math.floor(v), a=u-i,b=v-j
    return ((1-b)*((1-a)*grid[j][i]+a*grid[j][i+1])+b*((1-a)*grid[j+1][i]+a*grid[j+1][i+1]))*.01
  }
  const flats=foundations.map(([x,z,w,d])=>[x,z,w,d,sample(x,z)])
  return (x,z)=>{
    let h=sample(x,z)
    for(const [u,v,w,d,target] of flats) {
      const dist=Math.max(Math.abs(x-u)-w,Math.abs(z-v)-d)
      if(dist<56)h=T.MathUtils.lerp(target,h,T.MathUtils.smoothstep(dist,0,56))
    }
    return h
  }
}
const pastel=[0xebb784,0xffedce,0xe6ebdc,0xf0d18e,0x8bb5ad,0xd9a48b,0xa4b8bd,0xfff5de]
const trims=[0x445d51,0x744437,0x354f5a,0x447886,0x926343,0x9e5639]
const sides=[-1,1]
const shops=['shop0','shop1','shop2','shop3'] as const
const homes=['house0','house1','house2','house3'] as const
function frontage(side:Batch,width:number,seed:number,commercial:boolean,ground:Ground) {
  const bays=clamp(Math.round(width/8.6),1,7)
  const w=width/bays
  const m=side.transform.elements
  for(let n=0;n<bays;n++) {
    const x=(n+.5-bays*.5)*w
    const shop=commercial&&n===0
    const variant=(seed+3*n)%4
    // Step each shop threshold down to the pavement instead of hanging the
    // entire row at the elevation of the centre of a deep, sloped lot.
    const level=ground(m[12]+x*m[0],m[14]+x*m[2])-m[13]
    const top=3.85+Math.min(0,level)
    side.add(shop?shops[variant]:homes[variant],0xffffff,x,(top+level-.11)/2,.134,w,top-level+.11,1)
    side.box(0xe7d8bb,x,top+.02,.21,w+.03,.16,.56)
    side.box(0xa19580,x-w/2,level+.89,.17,.12,2,.17)
    if(shop&&variant===0) {
      const y=level+(top-level)*.65
      side.box(0x23665b,x,y,.83,w*.82,.07,1.42,0,0,.31)
      side.box(0x356e5d,x,y-.28,1.51,w*.82,.18,.09)
    }
  }
}
function house(base:Batch,w:number,d:number,seed:number,detail:boolean,commercial:boolean,ground:Ground,depth:number) {
  const rng=random(seed*17+51)
  const trim=trims[seed%trims.length], color=pastel[seed%pastel.length]
  // Larger lots can have apartments in the modern layer. Heights are estimates.
  if(prefs.era==='Hoje'&&w*d>175&&seed%7===0) {
    const count=4+seed%5,h=3.1*count
    base.add('wall',0xeeeadd,0,(h-depth)/2,0,w,h+depth,d)
    base.box(0xece5d7,0,h+.15,0,w+.45,.3,d+.45)
    base.box(0xc0b6a2,0,h+1,0,w*.41,2,d*.56)
    for(let k=0;k<4;k++){
      const width=k%2?d:w
      const face=base.at(0,0,0,k*pi/2).at(0,0,(k%2?w:d)/2)
      if(detail&&width>4)frontage(face,width,seed+k,commercial,ground)
      for(let j=detail&&width>4?1:0;j<count;j++){
        const y=j*3.1+(detail&&width>4?.78:0)
        face.box(0xdad2bf,0,y,.19,width,.22,.58)
        face.add('glass',0x628598,0,y+1.34,.064,width*.83,1.56,.14)
        if(detail){
          for(let q=-3;q<=3;q++)face.box(0x334645,q*width*.134,y+1.34,.159,.066,1.56,.06)
          face.box(0x34494d,0,y+1.8,.167,width*.83,.055,.05)
          face.box(0xd7cfc3,0,y+.55,.22,width*.84,.125,.42)
          if(j%2===1&&width>8){
            face.box(0xe2deca,width*.31,y+.32,.34,.86,.52,.48)
            face.add('disk',0x75807b,width*.32,y+.32,.59,.38,.38,1)
          }
        }
      }
      const start=detail&&width>4?3.9:0
      for(let j=1;j<7;j++)face.box(j%3?0xe6ddc4:trim,(j-3.5)*width*.134,(h+start)/2,.16,width*.039,h-start,.17)
    }
    return
  }
  const floors=seed%12===0?3:seed%4===0?2:1
  const h=3.9+(floors-1)*3.26+rng()*.6
  base.add('wall',color,0,(h-depth)/2,0,w,h+depth,d)
  const slope=Math.min(.38,4/d)
  for(const s of sides) base.add('roof',0xffe5d1,0,h+d*slope/4,s*d*.25,w+.65,.19,Math.hypot(d/2,d*slope/2)+.7,0,0,s*slope)
  base.add('gable',color,0,h+d*slope/4,0,d,d*slope/2,w,pi/2)
  if(!detail)return
  base.box(trim,0,.2,0,w+.16,.69,d+.16)
  base.box(0xffebca,0,h-.21,0,w+.29,.22,d+.29)
  for(let j=0;j<4;j++) {
    const width=j%2?d:w
    const side=base.at(0,0,0,j*pi/2).at(0,0,(j%2?w:d)/2)
    const modern=prefs.era==='Hoje'&&width>4.2
    if(modern)frontage(side,width,seed+j*5,commercial,ground)
    const count=clamp(Math.floor(width/2.55),1,10)
    for(let i=0;i<count;i++) {
      const x=(i+.5-count*.5)*width/count
      for(let floor=modern?1:0;floor<floors;floor++) {
        const door=!floor&&i===Math.floor(count/2)
        const y=3.26*floor+(door?1.43:1.97)
        const height=door?2.95:1.82
        side.box(0xffeac3,x,y,.04,1.57,height+.27,.18)
        side.box(trim,x,y,.14,1.34,height,.12)
        side.box(0xfff1ce,x,y+height/2+.18,.16,1.78,.13,.39)
        if(!door) {
          side.add('glass',0x273e44,x,y,.22,1.13,1.59,.05)
          side.box(trim,x,y,.26,.079,1.63,.04)
          side.box(trim,x,y+.33,.26,1.14,.085,.04)
          side.box(0xf4e4c1,x,y-.94,.23,1.56,.12,.38)
        } else for(const s of sides) side.box(0x573525,x+s*.31,y,.22,.5,2.46,.055)
      }
    }
    for(const s of sides)side.box(trim,s*(width/2-.12),h/2,.04,.24,h,.16)
    if(!modern&&seed%3===0 && count>1){
      side.box(trim,0,3.22,.84,width+.21,.09,1.83,0,0,.21)
      side.box(trim,0,2.94,1.72,width+.19,.25,.12)
      for(let i=0;i<width-.38;i+=.51)side.box(0xffe4b9,i-width/2+.25,3.275,.84,.22,.035,1.83,0,0,.21)
    }
  }
}
function palm(b:Batch,h:number){
  for(let i=0;i<14;i++) {
    b.add('post',i%2?0x95816a:0x897359,0,h*(i+.5)/14,0,.36-i*.005,h/14+.01,.36-i*.005)
    b.add('post',0x5d5844,0,h*i/14,0,.392-i*.005,.037,.392-i*.005)
  }
  const top=b.at(0,h,0)
  for(let i=0;i<13;i++){
    const frond=top.at(0,0,0,i*2.4)
    const curve=i%3*.34-.24
    const green=[0x2e6634,0x7c9535,0x51843a][i%3]
    for(let j=0;j<9;j++){
      const t=j/8, a=curve+.54-t*1.78
      const x=Math.sin(t*1.35)*2.72, y=3.1*t*(curve+.62-t)
      frond.box(green,x,y,0,.52,.058,.083,0,a)
      for(const s of sides)frond.add('blade',green,x+.08,y-.11,s*(.29-.16*t),.45,.071,1.06-.51*t,0,a,s*.38)
    }
  }
}
function tree(b:Batch,h:number,flower:boolean,seed:number) {
  const rng=random(seed)
  const bark=0x5a402e
  b.add('trunk',bark,0,h*.242,0,h*.083,h*.53,h*.083)
  for(let i=0;i<9;i++) {
    const a=i*2.4, fork=b.at(0,0,0,a)
    const y=.3+rng()*.25
    fork.add('trunk',bark,h*.095,h*y,0,h*.038,h*.36,h*.038,0,-.67)
    const crown=fork.at(h*.22,h*(y+.32),0)
    for(let j=0;j<4;j++) {
      const width=h*(.53+rng()*.26)
      crown.add(flower?'ipe':'leaf',flower?0xffcf72:0xa79f72,0,rng()*.9,0,width,width,1,rng()+j*pi/4,rng()-.85,rng()-.5)
    }
  }
}
// Point-in-polygon in the atlas's centimetre coordinates.
function inside(x:number,z:number,ring:Pair[]){
  let hit=false
  for(let i=1;i<ring.length;i++){
    const [a,b]=ring[i-1],[c,d]=ring[i]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}
function lamp(b:Batch) {
  const iron=0x25332e
  b.add('post',iron,0,1.92,0,.113,3.84,.113)
  for(const [d,y,h] of [[.43,.12,.25],[.27,.5,.86],[.31,.91,.15],[.19,1.17,.24],[.23,3.57,.3],[.5,3.81,.14]])
    b.add('post',iron,0,y,0,d,h,d)
  b.add('light',0xffebac,0,4.19,0,.4,.7,.4)
  for(const s of sides) for(const k of sides)b.box(iron,s*.205,4.19,k*.205,.048,.72,.048)
  b.add('spire',iron,0,4.75,0,.92,.46,.92)
  b.add('ball',iron,0,5.01,0,.11,.18,.11)
}
function bench(b:Batch) {
  for(const s of sides){
    b.box(0x263833,s*.82,.25,0,.082,.5,.55)
    b.box(0x263833,s*.82,.68,-.29,.069,.82,.08,0,0,-.17)
  }
  for(let i=0;i<4;i++) {
    b.box(0x97633a,0,.5,i*.15-.24,2.18,.068,.138)
    b.box(0x97633a,0,.635+i*.13,-.235-i*.022,2.18,.108,.069,0,0,-.17)
  }
}

type Link={x:number,z:number,u:number,v:number,w:number,l:number,name:string|null,dirt:boolean,oneway:boolean,localTraffic:boolean,crossing?:number,parking?:boolean}
// Interpreted crossing locations projected onto the centre lines at the
// cinema, city hall, parish church and main entrance to the station.
const crossings:Record<string,Pair>={
  w123296162:[97,-9],w261098016:[151,-273],w261098611:[164,-249],w1018658463:[-12,397.4]
}
function distanceTo(link:Link,x:number,z:number) {
  const {x:a,z:b,u,v,l}=link
  const t=clamp(((x-a)*u+(z-b)*v)/(l*l),0,1)
  return Math.hypot(x-a-u*t,z-b-v*t)
}

// Short curb sections follow sloping streets. Leave gaps at intersections,
// where continuing a curb through another road would create a raised barrier.
function kerbs(b:Batch,link:Link,ground:Ground,links:Link[],x:number,z:number){
  const {x:a,z:c,u,v,w,l,crossing,parking}=link
  const yaw=Math.atan2(u,v)
  const neighbours=links.filter(r=>r!==link&&distanceTo(r,a+u/2,c+v/2)<l/2+w+8)
  const count=Math.ceil(l/2.6),step=l/count
  for(const s of sides)for(let i=0;i<count;i++){
    const at=step*(i+.5)
    if(crossing!==undefined&&Math.abs(at-crossing)<2.6)continue
    const side=s*(w/2+.07+(parking&&s>0&&Math.abs(at-crossing!)<18?2.15:0))
    const px=a+(u*step*(i+.5)+v*side)/l,pz=c+(v*step*(i+.5)-u*side)/l
    if(Math.hypot(x-px,z-pz)>110||neighbours.some(r=>distanceTo(r,px,pz)<r.w/2+.75))continue
    const height=ground(px,pz),dx=u*step/(2*l),dz=v*step/(2*l)
    const tilt=Math.atan2(ground(px-dx,pz-dz)-ground(px+dx,pz+dz),step)
    b.box(i%3?0xbab29f:0xcac1ac,px,height,pz,.18,.205,step/Math.cos(tilt)-.012,yaw,0,tilt)
    b.box(0x6f6960,px-s*.19*v/l,height+.012,pz+s*.19*u/l,.22,.018,step,yaw,0,tilt)
  }
}

function crosswalk(b:Batch,link:Link,ground:Ground,road:Surface){
  const {x,z,u,v,l,w,crossing,parking}=link
  if(crossing===undefined)return
  const yaw=Math.atan2(u,v)
  const mx=x+u*crossing/l,mz=z+v*crossing/l
  const at=b.at(mx,ground(mx,mz),mz,yaw)
  if(parking){
    // The curbside row is east of the moving lane on Av. Dom Pedro II.
    const edge=w/2+1.05
    for(const s of sides){
      road.grid(mx+(v*edge+s*10.5*u)/l,mz+(-u*edge+s*10.5*v)/l,2.18,15,yaw,.011,ground)
      for(let j=0;j<4;j++)at.box(0xe6dfc9,edge,.029,s*(3+5*j),2,.012,.087)
    }
  }
  const count=Math.round(w/.83)
  for(let i=0;i<count;i++)at.box(0xe6dfce,((i+.5)/count-.5)*w,.027,0,.418,.008,3.34)
}

function directionArrow(b:Batch,link:Link,ground:Ground){
  const {x,z,u,v,l,crossing}=link
  let at=l-13
  if(crossing!==undefined&&Math.abs(at-crossing)<6)at=12
  const a=x+u*at/l,c=z+v*at/l
  const tilt=Math.atan2(ground(a-u/l,c-v/l)-ground(a+u/l,c+v/l),2)
  const stripe=b.at(a,ground(a,c)+.03,c,Math.atan2(u,v))
  stripe.box(0xf5edd6,0,0,0,.2,.012,3.1,0,0,tilt)
  for(const s of sides)stripe.box(0xf5edd6,s*.35,-.99*Math.sin(tilt),.99,.19,.012,1.38,-s*.53,0,tilt)
}

function flowerBed(b:Batch,ring:Pair[],ground:Ground){
  const rng=random(558564711)
  for(let i=1;i<ring.length;i++){
    const [x,z]=ring[i-1],[u,v]=ring[i]
    const length=Math.hypot(x-u,z-v)/100
    const px=(x+u)/200,pz=(z+v)/200
    b.box(0xe7dcc5,px,ground(px,pz)+.035,pz,length+.06,.25,.23,Math.atan2(z-v,u-x))
    const count=Math.ceil(length/.7)
    for(let j=0;j<count;j++){
      const t=(j+.5)/count
      const a=(x+t*(u-x))*.0086+118*.14,c=(z+t*(v-z))*.0086-705.5*.14
      const shrub=b.at(a,ground(a,c)+.38,c,rng()*pi)
      for(let n=0;n<3;n++)shrub.add('leaf',0xacb775,0,0,0,1.47,.74,1,n*pi/3)
      for(let n=0;n<5;n++)shrub.add('blade',n%2?0xe15860:0xffb755,rng()-.5,rng()*.22+.18,rng()-.5,.15,.18,.16)
    }
  }
}
class Surface {
  vertices:number[]=[]
  uv:number[]=[]
  indices:number[]=[]
  polygon(points:T.Vector2[],height:number) {
    const index=this.vertices.length/3
    for(const {x,y} of points){
      this.vertices.push(x,height,y)
      this.uv.push(x,-y)
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(points,[]))this.indices.push(index+c,index+b,index+a)
  }
  // Sample inside the actual park/lake boundary. Split long triangular faces
  // until their interiors follow the same terrain grid as the nearby streets.
  patch(points:Pair[],ground:Ground,offset:number) {
    const ring=points.map(([x,z])=>new T.Vector2(x/100,z/100))
    const tri=(a:T.Vector2,b:T.Vector2,c:T.Vector2)=>{
      const ab=a.distanceToSquared(b),ac=a.distanceToSquared(c),bc=b.distanceToSquared(c)
      if(Math.max(ab,ac,bc)>64) {
        if(bc>ab&&bc>=ac)return tri(b,c,a)
        if(ac>ab)return tri(c,a,b)
        const m=a.clone().lerp(b,.5)
        tri(a,m,c);tri(m,b,c)
      }else{
        const index=this.vertices.length/3
        for(const p of [a,b,c]){
          this.vertices.push(p.x,ground(p.x,p.y)+offset,p.y)
          this.uv.push(p.x,-p.y)
        }
        this.indices.push(index+2,index+1,index)
      }
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(ring,[]))tri(ring[a],ring[b],ring[c])
  }
  // All slabs sample the same height field, including at tile boundaries.
  grid(x:number,z:number,w:number,d:number,angle:number,offset:number,ground:Ground,step=4) {
    const n=Math.ceil(w/step),m=Math.ceil(d/step)
    const cos=Math.cos(angle),sin=Math.sin(angle)
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++) {
      const a=w*(i/n-.5),b=d*(j/m-.5)
      const px=x+cos*a+sin*b,pz=z-sin*a+cos*b
      const k=this.vertices.length/3
      this.vertices.push(px,ground(px,pz)+offset,pz)
      this.uv.push(px,-pz)
      if(i&&j)this.indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
    }
  }
  mesh(mat:T.Material) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setIndex(this.indices);geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,mat)
    mesh.receiveShadow=true
    return mesh
  }
}
export class City {
  links:Link[]=[]
  near:Link[]=[]
  scenery=new T.Group()
  walls=new Walls()
  last:Pair=[Infinity,Infinity]
  era=''
  lights:Pair[]=[]
  viewpoints:Pair[]
  trees:Pair[]
  fields:ReturnType<typeof stadiums>
  traffic:ReturnType<typeof centroTraffic>
  constructor(public scene:T.Scene,public m:Materials,public blocks:Blocks,public atlas:Streets,public ground:Ground) {
    this.viewpoints=[...places,...localSights(atlas)].map(p=>p.spawn)
    this.trees=rowTrees(atlas)
    this.fields=stadiums(atlas)
    this.traffic=centroTraffic(atlas)
    for(const [w,pts,name,id,surface,direction] of atlas.roads) for(let i=1;i<pts.length;i++){
      const x=pts[i-1][0]/100,z=pts[i-1][1]/100,u=pts[i][0]/100-x,v=pts[i][1]/100-z,l=Math.hypot(u,v)
      if(l<=.1)continue
      const localTraffic=!direction&&!this.traffic.managed.has(`${id}:${i}`)
      const link:Link={x,z,u,v,w,l,name,oneway:!!direction,localTraffic,dirt:['unpaved','dirt','ground','sand'].includes(surface??'')}
      const target=crossings[id]
      if(target&&distanceTo(link,...target)<1.3){
        link.crossing=((target[0]-x)*u+(target[1]-z)*v)/l
        link.parking=id==='w123296162'
      }
      this.links.push(link)
    }
  }
  street(x:number,z:number) {
    let name='Curvelo',best=60
    for(const link of this.near){
      if(!link.name)continue
      const d=distanceTo(link,x,z)
      if(d<best){name=link.name;best=d}
    }
    return name
  }
  update(x:number,z:number) {
    if(Math.hypot(x-this.last[0],z-this.last[1])<48&&this.era===prefs.era)return
    this.last=[x,z]
    this.era=prefs.era
    this.scene.remove(this.scenery)
    this.scenery.traverse(obj=>{
      if(obj instanceof T.InstancedMesh)obj.dispose()
      else if(obj instanceof T.Mesh)obj.geometry.dispose()
    })
    const group=this.scenery=new T.Group(), ground=this.ground
    this.scene.add(group)
    const b=new Batch(), walls=this.walls=new Walls()
    const near=(u:number,v:number,r=155)=>Math.hypot(x-u,z-v)<r
    const woods:Pair[][]=[]
    const road=new Surface(),floor=new Surface(),walk=new Surface(),roofs=new Surface()
    const lawn=new Surface(),water=new Surface(),earth=new Surface(),parking=new Surface(),pool=new Surface()
    this.lights=[]
    floor.grid(Math.round(x/4)*4,Math.round(z/4)*4,640,640,0,-.105,ground)
    for(const [wet,ring] of this.atlas.parks) {
      if(!ring.some(([u,v])=>Math.hypot(x-u/100,z-v/100)<305))continue
      // A park outline includes paved forecourts, especially around the depot.
      if(!wet&&ring.some(([u,v])=>u<0&&v>34000&&v<52000))continue
      ;(wet?water:lawn).patch(ring,ground,-.069)
    }
    for(const [id,kind,ring,surface] of this.atlas.plots){
      if(kind==='fountain'||!ring.some(([u,v])=>near(u/100,v/100,kind==='wood'?510:276)))continue
      if(id==='w558564711'){
        // The São Geraldo island is off-centre within the traffic loop.
        lawn.patch(ring,ground,.13)
        flowerBed(b,ring,ground)
      }else if(kind==='swimming_pool'){
        pool.patch(ring,ground,-.024)
        for(let j=1;j<ring.length;j++){
          const [a,c]=ring[j-1],[u,v]=ring[j]
          const px=(a+u)/200,pz=(c+v)/200,width=Math.hypot(a-u,c-v)/100,angle=Math.atan2(c-v,u-a)
          b.box(0xd8dbcd,px,ground(px,pz)+.025,pz,width+.29,.16,.36,angle)
          walls.add(px,pz,width,.36,angle)
        }
      }else if(kind==='stadium'){
        const lot=this.fields.find(f=>f.id===id)!
        const {frame,w,d}=lot
        lawn.patch(ring,ground,-.071)
        lawn.grid(frame.east,frame.south,w+8,d+6,frame.yaw,-.051,ground)
        stadium(b,walls,ground,lot,ring)
      }else if(kind==='pitch'){
        if(this.fields.some(f=>f.field===id))continue
        const court=surface==='sand'||surface==='ground'?earth:surface==='concrete'?walk:lawn
        court.patch(ring,ground,-.058)
        if(Math.hypot(x-ring[0][0]/100,z-ring[0][1]/100)<185)pitch(b,ring,ground)
      }else if(kind==='parking')parking.patch(ring,ground,-.057)
      else if(kind==='fitness_station'||kind==='playground'){
        if(this.era==='Hoje'){
          earth.patch(ring,ground,-.048)
          if(kind==='playground')playground(b,walls,ground)
          else fitness(b,walls,ground,id)
        }
      }else if(kind==='wood'){
        woods.push(ring)
        lawn.patch(ring,ground,-.064)
      }else lawn.patch(ring,ground,-.062)
    }
    if(Math.hypot(x-sportsCentre[0],z-sportsCentre[1])<265)sportsHalls(b,walls,ground)
    // Paved paths through Praça Benedito Valadares and its stage.
    if(Math.hypot(x-53,z+21)<222) {
      walk.grid(55,-20,80,5,-.08,-.04,ground)
      walk.grid(53,-21,19,18,-.08,-.032,ground)
      walk.grid(70,-9,49,6,.006,-.03,ground)
      walk.grid(69,-24,4,52,-.09,-.036,ground)
      walk.grid(54,-17,4,91,-.08,-.041,ground)
      walk.grid(38,-8,22,22,0,-.036,ground)
      walk.grid(29,-8,25,4,0,-.035,ground)
    }
    if(Math.hypot(x+24,z-399)<200){
      walk.grid(-5,397.4,25,5.8,.013,-.032,ground)
      walk.grid(-24,397.4,23,3.1,.013,-.028,ground)
      walk.grid(-8,463,3,42,.02,-.03,ground)
      walk.grid(-3.8,481.2,11.9,2.7,0,-.03,ground)
    }
    if(Math.hypot(x-256,z-667)<175){
      walk.grid(252,667,3.1,33,-.07,-.036,ground)
      walk.grid(255,666,37,2.6,.072,-.034,ground)
      parking.grid(276,605,33,16,-.29,-.057,ground)
      for(const [i,{at,yaw}] of busBays.entries()){
        coach(b.at(at[0],ground(...at),at[1],yaw),this.era==='1963',[0x15637b,0x9e4633,0x456b4a][i])
        walls.add(...at,2.56,10.96,yaw)
      }
    }
    for(const {at,yaw,id} of parkingSpots)walls.add(...at,1.83,id===1?4.6:4.02,yaw)
    if(Math.hypot(x-170,z+251)<205){
      walk.grid(166,-259,24,10,.054,-.032,ground)
      walk.grid(...coretoCentre,10,8,0,-.036,ground)
      walk.grid(161,-238,3.1,23,-.28,-.03,ground)
    }
    this.near=this.links.filter(p=>distanceTo(p,x,z)<268)
    for(const link of this.near) {
      const {x:a,z:c,u,v,l,w,dirt}=link
      const angle=Math.atan2(u,v)
      const args=[a+u/2,c+v/2] as const
      walk.grid(...args,w+4,l+3.9,angle,-.045,ground,3)
      const surface=dirt?earth:w<=2?walk:road
      surface.grid(...args,w,l+1.35,angle,w<=2?-.018:.009,ground,2.5)
      if(link.crossing!==undefined&&this.era==='Hoje')crosswalk(b,link,ground,road)
      if(!dirt&&w>=6&&l>=8&&this.era==='Hoje'&&distanceTo(link,x,z)<110)
        kerbs(b,link,ground,this.near,x,z)
      if(!dirt&&w>=6&&l>38&&this.era==='Hoje'&&distanceTo(link,x,z)<135) {
        if(link.oneway){directionArrow(b,link,ground);continue}
        for(let n=6;n<l-6;n+=7) {
          if(link.crossing!==undefined&&Math.abs(link.crossing-n)<4)continue
          const px=a+u*n/l,pz=c+v*n/l
          const rise=ground(px+u/l,pz+v/l)-ground(px-u/l,pz-v/l)
          b.box(0xe5cc87,px,ground(px,pz)+.028,pz,.112,.011,2.61,angle,0,-Math.atan(rise*.5))
        }
      }
    }
    for(const [geom,mat] of [[lawn,this.m.grass],[water,this.m.water],[pool,this.m.pool],[earth,this.m.soil],[parking,this.era==='Hoje'?this.m.tar:this.m.stone]] as const)
      if(geom.indices.length)group.add(geom.mesh(mat))
    group.add(floor.mesh(this.m.stone),walk.mesh(this.m.paving),road.mesh(this.era==='Hoje'?this.m.tar:this.m.stone))
    const onStreet=(u:number,v:number,pad=0)=>this.near.some(p=>distanceTo(p,u,v)<p.w/2+pad)
    const reserved=(u:number,v:number,r:number)=>
      reservedLots.some(([cx,cz,w,d])=>Math.abs(u-cx)<w+r&&Math.abs(v-cz)<d+r)||
      this.fields.some(({frame,w,d})=>{
        const [a,c]=frame.local(u,v)
        return Math.abs(a)<w/2+12+r&&Math.abs(c)<d/2+5+r
      })
    const cx=Math.floor(x/128),cz=Math.floor(z/128)
    for(let i=cx-2;i<=cx+2;i++) for(let j=cz-2;j<=cz+2;j++) {
      for(const record of this.blocks.cells[`${i}:${j}`]??[]) {
        const [px,pz,width,depth,rot,id]=record
        const u=px/100,v=pz/100,w=width/100,d=depth/100,angle=-rot/1000
        if(!near(u,v,245)||reserved(u,v,Math.hypot(w,d)/2)||onStreet(u,v,.75))continue
        const cos=Math.cos(angle),sin=Math.sin(angle)
        let low=ground(u,v),high=low
        const sample=(x:number,z:number)=>{
          const h=ground(x,z)
          low=Math.min(low,h);high=Math.max(high,h)
        }
        // Shrink road-facing setbacks so an estimated roof cannot seal the street.
        let scale=1,commercial=false
        for(const l of this.near){
          if(l.w>=8&&distanceTo(l,u,v)<Math.max(w,d)*.55+10)commercial=true
          if(distanceTo(l,u,v)>Math.hypot(w,d)/2+l.w/2+1)continue
          const radius=(Math.abs(l.v*cos+l.u*sin)*w+Math.abs(l.v*sin-l.u*cos)*d)/(2*l.l)
          scale=Math.min(scale,(distanceTo(l,u,v)-l.w/2-.48)/radius)
        }
        // Keep concave walls and setbacks on mapped non-rectangular lots. When
        // detection overlaps a street, fall back to the inset collision box.
        if(record.length>7){
          const points:T.Vector2[]=[]
          for(let q=7;q<record.length;q+=2)points.push(new T.Vector2(u+record[q]/100,v+record[q+1]/100))
          if(!points.some(p=>onStreet(p.x,p.y,.9))){
            for(const p of points)sample(p.x,p.y)
            const y=high,h=4.1+(id%4===0?3.36:0),depth=y-low+.85
            if(!T.ShapeUtils.isClockWise(points))points.reverse()
            roofs.polygon(points,y+h)
            for(let q=0;q<points.length;q++) {
              const a=points[q],end=points[(q+1)%points.length]
              const cx=(a.x+end.x)/2,cz=(a.y+end.y)/2,len=a.distanceTo(end)
              const ry=Math.atan2(a.y-end.y,end.x-a.x)
              const side=b.at(cx,y,cz,ry)
              side.add('wall',pastel[id%8],0,(h-depth)/2,-.08,len+.12,h+depth,.22)
              side.box(0xb46845,0,h,-.04,len+.24,.23,.52)
              if(near(u,v,118)&&len>3.8) {
                const modern=prefs.era==='Hoje'
                if(modern)frontage(side,len,id+q,commercial,ground)
                for(let k=0;k<Math.floor(len/3);k++){
                  const px=(k+.5)*len/Math.floor(len/3)-len*.5
                  for(let floor=modern?1:0;floor<Math.round(h/3.8);floor++){
                    side.box(0xe5d5b9,px,2+floor*3.3,.07,1.66,1.86,.2)
                    side.add('glass',0x2d4141,px,2+floor*3.3,.21,1.42,1.62,.1)
                    side.box(0x624b39,px,2+floor*3.3,.28,.06,1.63,.07)
                  }
                }
              }
              walls.add(cx,cz,len,.23,ry)
            }
            continue
          }
        }
        if(scale<.53) continue
        for(const a of sides)for(const c of sides){
          sample(u+(cos*a*w+sin*c*d)*scale/2,v+(cos*c*d-sin*a*w)*scale/2)
        }
        house(b.at(u,high,v,angle),w*scale,d*scale,id,near(u,v,113),commercial&&id%3!==0,ground,high-low+.85)
        walls.add(u,v,w*scale,d*scale,angle)
      }
    }
    if(roofs.indices.length)group.add(roofs.mesh(this.m.roof))
    const addTree=(u:number,v:number,h:number,flower=false)=>{
      if(!near(u,v))return
      tree(b.at(u,ground(u,v),v),h,flower,Math.floor(u*419+v*39))
      walls.add(u,v,.51,.51)
    }
    for(const [u,v] of this.trees){
      if(!near(u,v)||walls.blocked(u,v)||onStreet(u,v,.4))continue
      addTree(u,v,6.9+Math.cos(u*5+v)*1.7)
    }
    // The western woodland spans many streamed cells. Keep a stable,
    // jittered grid and generate only the nearby crowns.
    for(const ring of woods){
      for(let i=Math.floor(x/18)-9;i<=Math.floor(x/18)+9;i++)
        for(let j=Math.floor(z/18)-9;j<=Math.floor(z/18)+9;j++){
          const rng=random(i*7781+j*2539),u=(i+rng())*18,v=(j+rng())*18
          if(!near(u,v)||!inside(u*100,v*100,ring)||onStreet(u,v,2)||walls.blocked(u,v))continue
          addTree(u,v,9+rng()*6,rng()<.07)
        }
    }
    for(const [u,v,h,fl] of [
      [96,-696,14,0],[101,-714,9,0],[137,-711,11,1],[136,-736,8,0],[106,-762,10,1],
      [100,-728,8,1],[84,-735,12,0],[80,-704,11,0],[95,-675,8,1],[157,-691,10,0],
      [-2,385,9,1],[1,414,12,0],[-3,427,11,1],[15,396,10,0],[-7,379,7,0],[105,-17,4.7,0],[104,-2,4.7,0],
      [89,-28,9,0],[86,5,9,1],[35,-20,9,0],[66,-34,8,1],[156,-243,8,0],[190,-254,8,0],
      [32,-38,9,0],[39,-45,8,1],[49,-44,7,0],[57,-48,9,0],[75,-55,8,0],[80,-41,11,0],
      [35,9,7,1],[61,11,9,0],[76,13,8,0],[31,-24,10,0],[42,-30,8,0],
      [154,-218,8,0],[158,-283,9,0],[97,-755,8,0],[163,-263,5.3,0],
      [-5,454,8,0],[6,461,7,0],[-6,495,9,1],[6,495,7,0],[245,661,7,0],[262,660,6,1],[270,672,8,0],
      [35,-57,8,0],[55,-56,9,0],[78,-53,8,0],[30,19,9,0],[53,18,8,0],[81,18,9,0]
    ])addTree(u,v,h,!!fl)
    for(const [u,v,h] of [[103,-727,7.5],[101,-741,8.6],[135,-729,8.2],[-6,370,7],[-6,386,6.5],[-6,412,7.6],[-6,425,7.3],[158,-285,10],[73,-42,6.8],[90,-36,6.7],[245,674,6.5],[264,674,7],[76,644,6.4],[84,644,6.3],[92,644,6.7]]) {
      if(!near(u,v,95))continue
      palm(b.at(u,ground(u,v),v),h);walls.add(u,v,.36,.36)
    }
    for(const [u,v] of [[138,-717],[98,-708],[90,-726],[-4,390],[-4,408],[-6,420],[80,-23],[66,-31],[186,-245],[159,-247]]) {
      if(!near(u,v))continue
      const planter=b.at(u,ground(u,v),v)
      planter.add('post',0xa8896a,0,.22,0,2.96,.58,2.96)
      planter.add('post',0xeacda1,0,.56,0,3.12,.16,3.12)
      const r=random(u*32+v)
      for(let i=0;i<14;i++){
        const a=i*pi/7,c=planter.at(Math.sin(a),.73,Math.cos(a),a)
        c.add('leaf',0x9ba75a,0,0,0,1.36,1.16,1)
        for(let n=0;n<5;n++) c.add('blade',r()<.5?0xda3751:0xff9177,r()*.37-.2,r()*.45,.13,.164,.128,.156)
      }
      walls.add(u,v,2.66,2.66)
    }
    for(const [u,v] of [[109,-717],[133,-721],[102,-701],[140,-700],[-7,388],[-7,407],[104,4],[106,-22],[161,-261],[181,-263],[64,-11],[145,-249],[27,-13],[47,2],[248,664],[261,668],[-10,478],[68,640],[97,644]]) {
      if(!near(u,v))continue
      lamp(b.at(u,ground(u,v),v));walls.add(u,v,.24,.24);this.lights.push([u,v])
    }
    for(const [u,v,angle] of [[97,-699,1.23],[134,-717,-.55],[-3,387,-1.57],[87,3,pi],[58,-11,pi],[184,-250,0]]) {
      if(!near(u,v))continue
      bench(b.at(u,ground(u,v),v,angle));walls.add(u,v,2.13,.56,angle)
    }
    for(const link of this.near) {
      const {x:a,z:c,u,v,l,w}=link
      if(w<5)continue
      const rng=random(Math.round(449*a+c))
      for(let n=10;n<l-7;n+=14.5){
        const side=rng()<.5?1:-1
        const px=a+(u*n+v*side*(w/2+1.18))/l,pz=c+(v*n-u*side*(w/2+1.18))/l
        if(!near(px,pz,118)||walls.blocked(px,pz)||reserved(px,pz,1)||onStreet(px,pz,.48))continue
        if(link.crossing!==undefined&&Math.abs(n-link.crossing)<(link.parking?22:4))continue
        if(px>69&&px<90&&v>0&&(Math.abs(pz-425)<6||Math.abs(pz-382)<6))continue
        if(this.viewpoints.some(([x,z])=>Math.hypot(px-x,pz-z)<7))continue
        if(n%3<1){lamp(b.at(px,ground(px,pz),pz));this.lights.push([px,pz])}
        else addTree(px,pz,5.2+rng()*4.9,rng()<.15)
      }
    }
    group.add(b.build(this.m))
  }
}
