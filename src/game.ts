import * as T from 'three'
import {City, elevation} from './city'
import {clamp,materials,pi,random,Walls,type Materials} from './kit'
import {landmarks} from './landmarks'
import {Life} from './life'
import {Soundscape} from './soundscape'
import {lighting,skyDome} from './daylight'
import {Minimap} from './minimap'
import {underSportsRoof} from './sports'
import {basilicaFrame,cinemaFrame,cinemaScale,stationFrame,stationEnds,localSights} from './placement'
import {blocks,distance,places,prefs,streets,type Blocks,type Pair,type Streets,type Waypoint,type Viewpoint} from './places'

const el=(id:string)=>document.getElementById(id)!
const mobile=matchMedia('(pointer:coarse)').matches
const input=new Set(['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','ControlLeft','ControlRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'])
export class Game {
  static async create(canvas:HTMLCanvasElement,open:(name:string)=>void,discover:(i:number)=>void) {
    const resources=await Promise.all([materials(),blocks(),streets()])
    const game=new Game(canvas,open,discover,...resources)
    game.sites=await landmarks(game.scene,game.m,game.city.ground,game.walls,game.city.atlas)
    game.setup()
    return game
  }
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(65,1,.06,390)
  renderer:T.WebGLRenderer
  sun=new T.DirectionalLight()
  sky=new T.HemisphereLight(0xfffaff,0xffd9af)
  lamps=Array.from({length:3},()=>new T.PointLight(0xffbe7b,0,28))
  dome:ReturnType<typeof skyDome>
  mini:Minimap
  nextSky=0
  night=0
  lastLamp:Pair=[Infinity,Infinity]
  lightDirection=new T.Vector3()
  rain:T.LineSegments
  city:City
  sights:ReturnType<typeof localSights>
  walls=new Walls()
  sites!:Awaited<ReturnType<typeof landmarks>>
  life:Life
  fx=new Soundscape()
  destination:Waypoint=places[5]
  labels:HTMLElement[]=[]
  era=''
  active=false
  audible=false
  position:Pair=[0,0]
  yaw=0
  pitch=0
  height=0
  vy=0
  stride=0
  keys=new Set<string>()
  touch:Pair=[0,0]
  pace=0
  fast=false
  lastShift=0
  lastTime=0
  ticks=0
  frame=0
  hintTimer=0
  target=-1
  lastHUD=0
  lastShadow:Pair=[Infinity,Infinity]
  nextLight=0
  lastBell=-Infinity
  constructor(public canvas:HTMLCanvasElement,public open:(name:string)=>void,public discover:(i:number)=>void,
              public m:Materials,blocks:Blocks,atlas:Streets) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance'})
    this.renderer.toneMapping=T.ACESFilmicToneMapping
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFShadowMap
    this.renderer.shadowMap.autoUpdate=false
    this.dome=skyDome(m.sky)
    this.scene.environment=m.sky
    this.scene.fog=new T.FogExp2(0xffe4bf,.007)
    this.scene.add(this.dome,this.sky,this.sun,this.sun.target,...this.lamps)
    this.sun.castShadow=true
    const shadow=this.sun.shadow
    Object.assign(shadow.camera,{near:2,far:221,left:-55,right:55,top:55,bottom:-55})
    shadow.camera.updateProjectionMatrix()
    shadow.normalBias=.033;shadow.bias=-.00019;shadow.radius=2.35
    this.city=new City(this.scene,m,blocks,atlas,elevation(blocks.terrain))
    this.sights=localSights(atlas)
    this.mini=new Minimap(this.city)
    this.life=new Life(this.city)
    const rng=random(14), positions=[]
    for(let i=0;i<1300;i++){
      const x=rng()*30-15,y=rng()*18-9,z=rng()*30-15
      positions.push(x,y,z,x+.05,y+.45,z)
    }
    const drops=new T.BufferGeometry()
    drops.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    this.rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xe0ebff,transparent:true,opacity:.32}))
    this.scene.add(this.rain)
  }
  sound(on:boolean){this.audible=on;this.fx.set(on&&this.active)}
  guide(target:Waypoint){
    this.destination=target
    this.lastHUD=0
    this.hint('Bússola · '+target.name)
  }
  applyEra(){
    if(this.era===prefs.era)return
    const present=prefs.era==='Hoje'
    this.era=prefs.era
    if(!present&&this.sites.coaches.blocked(...this.position)){
      this.position=stationFrame.world(stationFrame.local(...this.position)[0],-8.5)
    }
    // A modern exercise station or swing may appear under a walker returning
    // from 1963. Resolve the overlap before the next movement step.
    this.city.update(...this.position)
    if(present&&this.city.walls.blocked(...this.position)){
      const [x,z]=this.position
      escape:for(let r=.25;r<=4;r+=.25)for(let j=0;j<16;j++){
        const p:Pair=[x+r*Math.cos(j*pi/8),z+r*Math.sin(j*pi/8)]
        if(!this.city.walls.blocked(...p)&&!this.walls.blocked(...p)){
          this.position=p
          break escape
        }
      }
    }
    this.sites.era(present)
    el('era').querySelector('span')!.textContent=this.era
    this.lastShadow=[Infinity,Infinity]
    this.lastHUD=0
    localStorage.setItem('curvelo-prefs',JSON.stringify(prefs))
  }
  switchEra(){
    prefs.era=prefs.era==='1963'?'Hoje':'1963'
    this.applyEra()
    this.hint(prefs.era==='Hoje'?'Curvelo hoje':'Curvelo em 1963')
    this.fx.tone(330,495,.35,.08)
  }
  compass(){
    const heading=-this.yaw*180/pi
    const turn=(deg:number)=>T.MathUtils.euclideanModulo(deg+180,360)-180
    this.labels.forEach((e,i)=>{
      const angle=turn(i*15-heading)
      e.style.left=`${50+angle*.68}%`
      e.hidden=Math.abs(angle)>77
    })
    const p=this.destination
    const [x,z]=this.position,angle=Math.atan2(p.entry[0]-x,z-p.entry[1])*180/pi
    const d=Math.round(distance(this.position,p.entry))
    const guide=el('guide')
    guide.querySelector('svg')!.style.transform=`rotate(${turn(angle-heading)}deg)`
    const destination=p.name.length>31?p.name.slice(0,29)+'…':p.name
    const text=`${destination} · ${d} m`
    if(guide.lastElementChild!.textContent!==text)guide.lastElementChild!.textContent=text
  }
  light() {
    const wet=prefs.weather==='Chuva'
    const {key,day,high,sun,lunar,moonlight,live,time,sunColor}=lighting(new Date())
    const night=this.night=1-day
    this.nextSky=live?Date.now()+10000:Infinity
    el('clock').classList.toggle('live',live)
    el('clock').querySelector('span')!.textContent=time
    this.sites.setTime(time,night)
    const u=this.dome.material.uniforms
    u.daylight.value=day;u.solar.value.copy(sun);u.moon.value.copy(lunar)
    u.high.value=high;u.rain.value=Number(wet);u.litMoon.value=moonlight
    this.lightDirection.copy(key)
    this.scene.environmentRotation.y=Math.atan2(-sun.x,-sun.z)
    this.scene.environmentIntensity=.095+day*(wet?.56:.48)
    this.sky.intensity=.39+day*(wet?1.02:.66)
    this.sky.color.set(0x8ba6f8).lerp(new T.Color(0xe5efff),day)
    this.sun.intensity=(.46+moonlight*.52)*night+day*(wet?.9:3.24+high*1.21)
    this.sun.color.copy(sunColor)
    this.m.lamp.emissiveIntensity=.36+night*5
    this.m.frontages[0].emissiveIntensity=.045*night
    this.m.frontages[1].emissiveIntensity=.36*night
    this.m.stone.roughness=wet?.22:.82
    this.m.paving.roughness=this.m.tar.roughness=wet?.29:1
    this.rain.visible=wet
    const haze=new T.Color(0x182843).lerp(new T.Color(wet?0xa1b0b6:0xffe3c1),day)
    this.scene.fog=new T.FogExp2(haze,wet?.013:.0075)
    this.renderer.toneMappingExposure=1.02+night*.16
    const size=prefs.quality==='Leve'?1024:2048
    if(this.sun.shadow.mapSize.x!==size) {
      this.sun.shadow.map?.dispose()
      this.sun.shadow.map=null
      this.sun.shadow.mapSize.set(size,size)
    }
    this.lastShadow=this.lastLamp=[Infinity,Infinity]
  }
  resize() {
    this.camera.aspect=innerWidth/innerHeight
    this.camera.fov=this.camera.aspect<1?77:63
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,prefs.quality==='Leve'?.84:1.5))
    this.renderer.setSize(innerWidth,innerHeight,false)
  }
  travel(index:number|Viewpoint) {
    const place=typeof index==='number'?places[index]:index
    this.destination=place
    this.fx.nextFoot=0
    this.position=[...place.spawn]
    const look=place.look??place.entry
    this.yaw=Math.atan2(this.position[0]-look[0],this.position[1]-look[1])
    this.pitch=place.pitch
    this.height=this.vy=this.stride=0
    this.city.update(...this.position)
    this.lastHUD=0
    this.hint(mobile?'Arraste para olhar · Use o controle para andar':'WASD  Caminhar　·　Shift  Correr　·　Ctrl  Sprint　·　T  Época　·　Esc  Pausar',5200)
  }
  hint(message:string,ms=2400) {
    const label=el('hint')
    label.textContent=message
    label.hidden=false
    clearTimeout(this.hintTimer)
    this.hintTimer=window.setTimeout(()=>{label.hidden=true},ms)
  }
  clearInput() {
    this.keys.clear();this.touch=[0,0];this.fast=false
    el('stick').firstElementChild!.removeAttribute('style')
  }
  pause() {
    this.active=false
    this.fx.set(false)
    cancelAnimationFrame(this.frame)
    this.clearInput()
    if(document.pointerLockElement)document.exitPointerLock()
  }
  resume() {
    if(this.active)return
    this.active=true
    this.applyEra()
    this.fx.set(this.audible)
    this.resize();this.light()
    this.lastTime=performance.now()
    this.ticks=0
    this.draw(this.lastTime)
  }
  setup() {
    el('guide').querySelector('svg')!.setAttribute('aria-hidden','true')
    for(let i=0;i<24;i++) {
      const tick=document.createElement('span')
      if(i%3===0)tick.textContent=['N','NE','L','SE','S','SO','O','NO'][i/3]
      el('scale').append(tick)
      this.labels.push(tick)
    }
    el('era').onclick=()=>this.switchEra()
    el('clock').onclick=()=>{
      prefs.time=prefs.time==='Hora de Curvelo'?'Tarde':'Hora de Curvelo'
      localStorage.setItem('curvelo-prefs',JSON.stringify(prefs))
      this.light();this.hint(prefs.time==='Tarde'?'Tarde · 16:00':'Hora de Curvelo · ao vivo')
    }
    const interact=()=>{
      if(!this.active)return
      if(this.target>=0) {
        this.discover(this.target)
      }
      else if(this.life.near)this.hint(this.life.act(),3900)
      else this.hint('Aproxime-se de um ponto histórico para interagir.')
    }
    el('interact').onclick=interact
    window.addEventListener('resize',()=>{if(this.active)this.resize()})
    window.addEventListener('blur',()=>this.clearInput())
    window.addEventListener('keydown',e=>{
      if(!this.active||e.metaKey||e.altKey)return
      if(input.has(e.code))e.preventDefault()
      if(e.repeat)return
      if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();this.open('pause');return}
      if(e.code==='KeyE')interact()
      if(e.code==='KeyT')this.switchEra()
      if(e.code==='Space')this.jump()
      if(e.key==='Shift'){
        this.fast=e.timeStamp-this.lastShift<370
        this.lastShift=e.timeStamp
      }
      this.keys.add(e.code)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    let drag:number|undefined,dx=0,dy=0,dragged=false
    const look=(x:number,y:number)=>{
      this.yaw-=x*prefs.sensitivity*.0027
      this.pitch=clamp(this.pitch-y*prefs.sensitivity*.0027,-1.44,1.44)
    }
    this.canvas.onpointerdown=e=>{
      if(!this.active||document.pointerLockElement||drag!==undefined)return
      this.canvas.setPointerCapture(e.pointerId)
      drag=e.pointerId;dx=e.clientX;dy=e.clientY;dragged=false
    }
    this.canvas.onpointermove=e=>{
      if(e.pointerId!==drag||!this.active)return
      look((e.clientX-dx)*(mobile?1.8:1),(e.clientY-dy)*(mobile?1.8:1))
      dx=e.clientX;dy=e.clientY;dragged=true
    }
    this.canvas.onpointerup=e=>{
      if(drag!==e.pointerId)return
      drag=undefined
      if(!dragged&&e.pointerType==='mouse'&&this.canvas.requestPointerLock) {
        Promise.resolve(this.canvas.requestPointerLock()).catch(()=>this.hint('Arraste para olhar ao redor.'))
      }
    }
    this.canvas.onpointercancel=()=>{drag=undefined}
    document.addEventListener('mousemove',e=>{
      if(this.active&&document.pointerLockElement===this.canvas)look(e.movementX,e.movementY)
    })
    document.addEventListener('pointerlockchange',()=>{
      if(this.active&&!document.pointerLockElement)this.open('pause')
    })
    const stick=el('stick')
    const move=(e:PointerEvent)=>{
      if(!stick.hasPointerCapture(e.pointerId))return
      const rect=stick.getBoundingClientRect()
      const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
      const len=Math.max(35,Math.hypot(x,y))
      this.touch=[x/len,y/len]
      stick.firstElementChild!.setAttribute('style',`transform:translate(${35*x/len}px,${35*y/len}px)`)
    }
    stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)}
    stick.onpointermove=move
    stick.onlostpointercapture=()=>this.clearInput()
    el('jump').onclick=()=>this.jump()
    el('run').onclick=()=>{
      this.pace=(this.pace+1)%3
      this.hint(['Caminhar','Correr','Disparada'][this.pace],1050)
    }
  }
  jump() {
    if(this.height===0) this.vy=4.6
  }
  step(dt:number) {
    const key=(k:string)=>Number(this.keys.has(k))
    this.yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.91
    this.pitch=clamp(this.pitch+(key('ArrowUp')-key('ArrowDown'))*dt*1.39,-1.44,1.44)
    const shift=key('ShiftLeft')||key('ShiftRight')
    const sprint=key('ControlLeft')||key('ControlRight')||key('KeyR')||shift&&this.fast
    const speed=sprint||this.pace===2?13.5:shift||this.pace===1?6.8:2.25
    const sx=key('KeyD')-key('KeyA')+this.touch[0],sz=key('KeyS')-key('KeyW')+this.touch[1]
    const ds=dt*speed/Math.max(1,Math.hypot(sx,sz))
    const cos=Math.cos(this.yaw),sin=Math.sin(this.yaw)
    const [x,z]=this.position
    const u=clamp(x+(cos*sx+sin*sz)*ds,-1640,1960)
    const v=clamp(z+(cos*sz-sin*sx)*ds,-2160,1620)
    const blocked=(a:number,b:number)=>this.walls.blocked(a,b)||this.city.walls.blocked(a,b)
      ||(prefs.era==='1963'&&this.sites.coaches.blocked(a,b))
    if(!blocked(u,z))this.position[0]=u
    if(!blocked(this.position[0],v))this.position[1]=v
    this.vy-=11.5*dt
    this.height=Math.max(0,this.height+this.vy*dt)
    if(!this.height){
      this.vy=0
      this.stride+=Math.hypot(this.position[0]-x,this.position[1]-z)*(speed>10?1.3:speed>5?2:3.6)
    }
  }
  hud() {
    let nearest=Infinity,id=0,aimed=-1,best=.94
    const [x,z]=this.position
    places.forEach(({entry},i)=>{
      const d=distance(this.position,entry)
      if(d<nearest){nearest=d;id=i}
      const facing=((x-entry[0])*Math.sin(this.yaw)+(z-entry[1])*Math.cos(this.yaw))/Math.max(.1,d)
      if(d<37&&facing>best){best=facing;aimed=i}
    })
    // The Prefeitura viewpoint is actually nearer to the Matriz door. Prefer
    // the facade under the reticle unless we're already on a threshold.
    const near=this.life.near
    const facingActor=near&&((x-near.pos[0])*Math.sin(this.yaw)+(z-near.pos[1])*Math.cos(this.yaw))>.7*distance(near.pos,this.position)
    this.target=nearest<8?id:Math.abs(this.pitch)<.94&&!facingActor?aimed:-1
    if(this.target>=0)id=this.target
    const prompt=el('interact')
    prompt.hidden=this.target<0&&!near
    const name=!id&&prefs.era==='Hoje'?'Centro Cultural':places[id].name
    const action=this.target>=0?`Conhecer ${name}`:near?.kind==='dog'?this.life.follow?'Despedir-se':'Chamar cachorro':'Conversar'
    if(!prompt.hidden)prompt.textContent=`${mobile?'':'[ E ]  '}${action}`
    const local=this.sights.find(p=>p.name===this.destination.name&&distance(this.position,p.entry)<34)
      ??(this.target<0?this.sights.find(p=>distance(p.entry,this.position)<Math.min(16,nearest)):undefined)
    el('street').textContent=local?.name??(nearest<45?name:this.city.street(...this.position))
    el('region').textContent=local?.square??(nearest<45?places[id].square:'Curvelo · Minas Gerais')
  }
  draw=(now:number)=>{
    if(!this.active)return
    const dt=Math.min(.115,Math.max(0,(now-this.lastTime)/1000))
    this.lastTime=now
    const stride=this.stride
    this.ticks+=dt
    while(this.ticks>=1/60) {this.step(1/60);this.ticks-=1/60}
    const [x,z]=this.position
    this.city.update(x,z)
    if(Date.now()>=this.nextSky)this.light()
    const ground=this.city.ground(x,z)
    const [bx,bz]=basilicaFrame.local(x,z)
    const stairs=Math.abs(bx)<11.8&&bz>21?clamp((24.1-bz)*.46,0,1.12):0
    const [cx,cz]=cinemaFrame.local(x,z),[sx,sz]=stationFrame.local(x,z)
    const indoors=(cz<3&&cz>-48&&Math.abs(cx)<13*cinemaScale)||(Math.abs(sz)<9&&sx>stationEnds[0]&&sx<stationEnds[1])||underSportsRoof(x,z)
    this.camera.position.set(x,ground+1.62+this.height+stairs+(prefs.bob?Math.sin(this.stride)*.032:0),z)
    this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ')
    if(distance(this.position,this.lastShadow)>14){
      this.lastShadow=[x,z]
      this.sun.target.position.set(x,ground,z)
      this.sun.position.copy(this.sun.target.position).addScaledVector(this.lightDirection,106)
      for(const g of this.sites.models)g.visible=Math.hypot(x-g.position.x,z-g.position.z)<258
      this.renderer.shadowMap.needsUpdate=true
    }
    this.dome.position.copy(this.camera.position)
    if(distance(this.position,this.lastLamp)>6){
      this.lastLamp=[x,z]
      const nearest=this.city.lights.slice().sort((a,b)=>distance(a,this.position)-distance(b,this.position))
      this.lamps.forEach((lamp,i)=>{
        const p=nearest[i]
        lamp.intensity=p?125*this.night:0
        if(p)lamp.position.set(p[0],this.city.ground(...p)+4.1,p[1])
      })
    }
    this.rain.visible=prefs.weather==='Chuva'&&!indoors
    if(this.rain.visible){
      this.rain.position.copy(this.camera.position)
      const attr=this.rain.geometry.getAttribute('position')
      for(let i=0;i<attr.count;i+=2){
        const y=(attr.getY(i)+27-dt*18)%18-9
        attr.setY(i,y);attr.setY(i+1,y+.45)
      }
      attr.needsUpdate=true
    }
    this.life.update(dt,this.position)
    this.sites.spray(dt,this.night,this.era==='Hoje')
    if(now-this.lastBell>45000&&[4,5].some(i=>distance(this.position,places[i].entry)<12)){
      this.fx.bell();this.lastBell=now
    }
    const detailed=prefs.quality==='Alta'
    for(const mesh of this.life.stream.meshes.values())mesh.castShadow=detailed
    if(detailed&&now>this.nextLight){
      this.renderer.shadowMap.needsUpdate=true
      this.nextLight=now+110
    }
    this.fx.update(this.life.traffic,indoors,this.stride,this.stride!==stride)
    this.compass()
    this.mini.draw(this.position,this.yaw,this.destination)
    if(now-this.lastHUD>100||!this.lastHUD){this.hud();this.lastHUD=now}
    this.renderer.render(this.scene,this.camera)
    this.frame=requestAnimationFrame(this.draw)
  }
}
