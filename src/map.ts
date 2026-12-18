import {cartography} from './cartography'
import {blocks,distance,places,seen,streets,type Pair,type Waypoint} from './places'

export const mapPanel=`
  <div class="map-frame">
    <canvas id="map" aria-label="Mapa de Curvelo. Arraste para mover, use + e − para ampliar."></canvas>
    <div class="map-search">
      <label><i data-i="Search"></i><input id="search" autocomplete="off" type="search" placeholder="Rua ou lugar" aria-label="Buscar rua ou lugar"></label>
      <div id="matches" hidden></div>
    </div>
    <div class="map-tools">
      <button id="zoom-in" title="Ampliar" aria-label="Ampliar"><i data-i="Plus"></i></button>
      <button id="zoom-out" title="Reduzir" aria-label="Reduzir"><i data-i="Minus"></i></button>
      <button id="locate" class="ingame" title="Minha posição" aria-label="Minha posição"><i data-i="LocateFixed"></i></button>
      <button id="overview" title="Ver todo o roteiro" aria-label="Ver todo o roteiro"><i data-i="Route"></i></button>
    </div>
    <span id="ruler"></span>
    <button id="set-guide" hidden><i data-i="Navigation2"></i>Guiar até aqui</button>
  </div>`

type Player={position:Pair,yaw:number,destination:Waypoint}
type Label={name:string,at:Pair,angle:number,length:number,major:boolean}
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
const fromCM=([x,z]:Pair):Pair=>[x/100,z/100]
const names=['Estação','Leque e Palco','Cine Virgínia','Prefeitura','Matriz','Basílica']

export async function drawMap(canvas:HTMLCanvasElement,player:Player|undefined,visit:(i:number)=>void,guide:(p:Waypoint)=>void){
  const [atlas,data]=await Promise.all([streets(),blocks(),document.fonts.ready])
  if(!canvas.isConnected||!canvas.closest('dialog')?.open)return
  const base=cartography(atlas,data)
  const ctx=canvas.getContext('2d')!
  const root=canvas.parentElement!
  const ui=(id:string)=>root.querySelector<HTMLButtonElement>('#'+id)!
  const search=root.querySelector<HTMLInputElement>('#search')!
  const results=root.querySelector<HTMLElement>('#matches')!
  const ruler=root.querySelector<HTMLElement>('#ruler')!
  const labels:Label[]=[]
  const avenues:Label[]=[]
  const index=new Map<string,Waypoint>()
  for(const p of places)index.set(p.name,p)
  for(const [i,[name,,entry]] of atlas.points.entries()){
    if(![0,2,8,9,10,12].includes(i))index.set(name,{name,entry})
  }
  for(const [width,line,name] of atlas.roads){
    if(!name)continue
    // Street names on the overview should span a series of almost straight
    // links, rather than disappearing whenever OSM has an intermediate node.
    const start=fromCM(line[0]),end=fromCM(line[line.length-1])
    const chord=distance(start,end)
    const halfway:Pair=[(start[0]+end[0])/2,(start[1]+end[1])/2]
    let total=0
    for(let i=1;i<line.length;i++){
      const a=fromCM(line[i-1]),b=fromCM(line[i])
      const length=distance(a,b)
      if(!length)continue
      total+=length
      const at:Pair=[(a[0]+b[0])/2,(a[1]+b[1])/2]
      const angle=Math.atan((b[1]-a[1])/(b[0]-a[0]))
      labels.push({name,at,angle,length,major:width>=8})
    }
    if(chord>148&&chord>total*.985)avenues.push({
      name,at:halfway,angle:Math.atan((end[1]-start[1])/(end[0]-start[0])),length:chord,major:width>=8
    })
  }
  // Use a real point on the road, never a bounding-box centre in a building.
  labels.sort((a,b)=>Number(b.major)-Number(a.major)||b.length-a.length)
  for(const {name,at} of labels)if(!index.has(name))index.set(name,{name,entry:at})
  labels.unshift(...avenues)

  let w=0,h=0,x=0,z=0,scale=1,frame=0
  let selected:Waypoint|undefined=player&&!places.some(p=>p===player.destination)?player.destination:undefined
  let pins:Pair[]=[]
  const project=([a,b]:Pair):Pair=>[w/2+(a-x)*scale,h/2+(b-z)*scale]
  function render(){
    frame=0
    x=clamp(x,-1640,1960);z=clamp(z,-2160,1620)
    base.draw(ctx,x,z,w,h,scale)
    const metres=[10,20,50,100,200,500,1000].find(n=>n*scale>=42)??1000
    ruler.style.width=`${metres*scale}px`
    ruler.textContent=metres===1000?'1 km':`${metres} m`
    ctx.lineJoin='round';ctx.textBaseline='middle';ctx.textAlign='center'
    // Reserve space for controls and priority labels before placing street names.
    const occupied:number[][]=[[0,0,search.parentElement!.offsetWidth+24,54],[w-60,0,w,242],[0,h-45,125,h]]
    if(selected&&player)occupied.push([w-164,h-60,w,h])
    const free=(u:number,v:number,dx:number,dy:number)=>{
      if(u-dx<2||u+dx>w-2||v-dy<2||v+dy>h-2)return false
      if(occupied.some(([l,t,r,b])=>u+dx>l&&u-dx<r&&v+dy>t&&v-dy<b))return false
      occupied.push([u-dx,v-dy,u+dx,v+dy])
      return true
    }
    const circle=(u:number,v:number,r:number,color:string)=>{
      ctx.beginPath();ctx.arc(u,v,r,0,2*Math.PI)
      ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#142523';ctx.lineWidth=1.8;ctx.stroke()
    }
    const text=(s:string,u:number,v:number,color:string,angle=0)=>{
      ctx.save();ctx.translate(u,v);ctx.rotate(angle)
      ctx.lineWidth=3.5;ctx.strokeStyle='#152d29';ctx.strokeText(s,0,0)
      ctx.fillStyle=color;ctx.fillText(s,0,0);ctx.restore()
    }
    if(player){
      const [u,v]=project(player.position)
      occupied.push([u-12,v-12,u+12,v+12])
    }
    pins=places.map((place,i)=>{
      const [u,v]=project(place.entry)
      if(u<0||v<0||u>w||v>h)return [-100,-100]
      const dir=i===1||i===3||i===0?-1:1
      const sign=u+dir*30>w-15||u+dir*30<15?-dir:dir
      let px=u+sign*30,py=v
      for(const offset of [0,-27,27,-54,54]){
        if(free(px,v+offset,14,14)){py=v+offset;break}
      }
      const active=place===player?.destination
      ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(px,py);ctx.lineWidth=1.6
      ctx.strokeStyle='#fed992';ctx.stroke()
      circle(u,v,3.5,'#ffe1a5')
      if(active)circle(px,py,15,'#fff9da')
      circle(px,py,11.5,seen.includes(i)?'#bae6c3':'#ffd18a')
      ctx.fillStyle='#172b27';ctx.font='800 13px "Manrope Variable"'
      ctx.fillText(`${i+1}`,px,py+.5)
      ctx.font='750 12px "Manrope Variable"'
      const half=ctx.measureText(names[i]).width/2
      const tx=px+sign*(21+half)
      if(free(tx,py,half+3,11))text(names[i],tx,py,'#fff0ce')
      return [px,py]
    })
    if(selected){
      const [u,v]=project(selected.entry)
      circle(u,v,7,'#67ece4')
      ctx.font='750 13px "Manrope Variable"'
      const half=ctx.measureText(selected.name).width/2
      if(free(u,v-24,half+5,11))text(selected.name,u,v-24,'#99fff2')
    }
    ctx.font='700 11px "Manrope Variable"'
    for(const [i,[name,point]] of atlas.points.entries()){
      if([0,2,8,9,10,12].includes(i)||scale<.54&&![13,14,16,24,26,31].includes(i))continue
      const [u,v]=project(fromCM(point))
      const half=ctx.measureText(name).width/2
      if(free(u,v,half+9,15))text(name,u,v,name.includes('Praça')?'#b1e4ac':'#e3ceab')
    }
    const drawn=new Set<string>()
    for(const {name,at,angle,length,major} of labels){
      if(drawn.has(name)||length*scale<38)continue
      const [u,v]=project(at)
      if(u<0||u>w||v<0||v>h)continue
      const label=name.replace(/^Avenida /,'Av. ').replace(/^Rua /,'R. ').replace(/^Praça /,'Pç. ')
      ctx.font=`${major?'700 11.5':'600 10.5'}px "Manrope Variable"`
      const half=ctx.measureText(label).width/2+5
      if(length*scale<half*(major?1.12:1.32))continue
      const a=Math.abs(Math.cos(angle)),b=Math.abs(Math.sin(angle))
      if(!free(u,v,half*a+10*b,half*b+10*a))continue
      text(label,u,v,major?'#f3efdc':'#c9d4cb',angle)
      drawn.add(name)
    }
    if(player){
      const [u,v]=project(player.position)
      ctx.save();ctx.translate(u,v);ctx.rotate(-player.yaw)
      circle(0,0,10,'#0a736e')
      ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(-6,6);ctx.lineTo(0,3);ctx.lineTo(6,6);ctx.closePath()
      ctx.fillStyle='#f5ffff';ctx.fill();ctx.restore()
    }
    ctx.font='800 12px "Manrope Variable"';text('N',w-28,14,'#f3e3c5')
    ctx.beginPath();ctx.moveTo(w-28,23);ctx.lineTo(w-34,39);ctx.lineTo(w-28,35);ctx.lineTo(w-22,39);ctx.closePath()
    ctx.fillStyle='#ffe3ac';ctx.fill()
  }
  const redraw=()=>{if(!frame)frame=requestAnimationFrame(render)}
  const overview=()=>{
    const [px,pz]=player?.position??[0,0]
    const left=Math.min(-90,px-60),right=Math.max(250,px+60)
    const top=Math.min(-795,pz-60),bottom=Math.max(475,pz+60)
    x=(left+right)/2;z=(top+bottom)/2
    scale=Math.min((w-96)/(right-left),(h-77)/(bottom-top))
    z-=16/scale
    redraw()
  }
  const zoom=(factor:number,u=w/2,v=h/2)=>{
    const next=clamp(scale*factor,.06,7)
    x+=(u-w/2)*(1/scale-1/next);z+=(v-h/2)*(1/scale-1/next)
    scale=next;redraw()
  }
  const resize=()=>{
    const dpr=Math.min(2,devicePixelRatio||1)
    const first=!w
    w=canvas.clientWidth;h=canvas.clientHeight
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    if(first)overview();else redraw()
  }
  const clear=()=>{
    selected=undefined;results.hidden=true;ui('set-guide').hidden=true;search.value=''
  }
  function focus(target:Waypoint){
    results.hidden=true;search.value=target.name;search.blur()
    selected=target
    ui('set-guide').hidden=!player
    ;[x,z]=target.entry;scale=2;redraw()
  }
  search.oninput=()=>{
    const query=normalize(search.value)
    if(!query){clear();overview();return}
    selected=undefined;ui('set-guide').hidden=true;redraw()
    const matches=Array.from(index.values()).filter(p=>normalize(p.name).includes(query)).slice(0,6)
    results.hidden=false
    results.replaceChildren(...matches.map(p=>{
      const button=document.createElement('button')
      button.textContent=p.name
      button.onclick=()=>focus(p)
      return button
    }))
    if(!matches.length)results.textContent='Nenhum lugar encontrado.'
  }
  search.onkeydown=e=>{
    if(e.key==='Enter'&&!results.hidden)results.querySelector('button')?.click()
    if(e.key==='Escape'&&!results.hidden){e.preventDefault();results.hidden=true}
  }
  ui('set-guide').onclick=()=>{if(selected)guide(selected)}
  ui('overview').onclick=()=>{clear();overview()}
  ui('locate').onclick=()=>{
    if(!player)return
    clear();[x,z]=player.position;scale=2;redraw()
  }
  ui('zoom-in').onclick=()=>zoom(1.7)
  ui('zoom-out').onclick=()=>zoom(1/1.7)
  canvas.onwheel=e=>{
    e.preventDefault()
    zoom(Math.exp(-clamp(e.deltaY,-240,240)*.003),e.offsetX,e.offsetY)
  }
  const pointers=new Map<number,Pair>()
  let tap:Pair|undefined
  canvas.onpointerdown=e=>{
    results.hidden=true
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,[e.offsetX,e.offsetY])
    tap=pointers.size===1?[e.offsetX,e.offsetY]:undefined
  }
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId)
    if(!old)return
    const at:Pair=[e.offsetX,e.offsetY]
    if(tap&&distance(tap,at)>5)tap=undefined
    if(pointers.size===2){
      const other=Array.from(pointers.values()).find(p=>p!==old)!
      zoom(distance(at,other)/Math.max(1,distance(old,other)),...other)
    }else{
      x-=(at[0]-old[0])/scale;z-=(at[1]-old[1])/scale;redraw()
    }
    pointers.set(e.pointerId,at)
  }
  canvas.onpointerup=e=>{
    if(tap){
      const index=pins.findIndex(p=>distance(p,tap!)<17)
      if(index>=0)visit(index)
    }
    tap=undefined;pointers.delete(e.pointerId)
  }
  canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);tap=undefined}
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
}
