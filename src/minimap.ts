import type {City} from './city'
import {cartography} from './cartography'
import {places,prefs,type Pair,type Waypoint} from './places'

/** North-up in metre space. Cache streets, parks and footprints between tile changes. */
export class Minimap {
  backing=document.createElement('canvas')
  canvas=document.querySelector<HTMLCanvasElement>('#radar')!
  anchor:Pair=[Infinity,Infinity]
  highlighted?:string
  previous=''
  constructor(public city:City){
    this.backing.width=this.backing.height=800
  }
  rebuild(target:Waypoint){
    const ctx=this.backing.getContext('2d')!
    this.anchor=this.city.last
    this.highlighted=target.road?target.name:undefined
    const [x,z]=this.anchor
    cartography(this.city.atlas,this.city.blocks).draw(ctx,x,z,800,800,2,true,target)
  }
  draw(pos:Pair,yaw:number,target:Waypoint) {
    this.canvas.parentElement!.hidden=!prefs.minimap
    if(!prefs.minimap)return
    const [x,z]=pos
    const state=`${x.toFixed(1)}:${z.toFixed(1)}:${yaw.toFixed(2)}:${target.name}:${target.entry}`
    if(state===this.previous)return
    this.previous=state
    if(this.anchor!==this.city.last||this.highlighted!==(target.road?target.name:undefined))this.rebuild(target)
    const ctx=this.canvas.getContext('2d')!
    ctx.setTransform(1,0,0,1,200,200)
    ctx.drawImage(this.backing,2*(this.anchor[0]-x)-400,2*(this.anchor[1]-z)-400)
    const pin=({entry:[a,b]}:Waypoint,i:number,selected:boolean)=>{
      const dx=2*(a-x),dy=2*(b-z)
      const d=Math.hypot(dx,dy)
      if(!selected&&(d>172||d<36))return
      const radius=Math.min(168,Math.max(43,d))
      const cx=d?dx*radius/d:0,cy=d?dy*radius/d:-radius
      ctx.beginPath();ctx.arc(cx,cy,selected?22:18,0,2*Math.PI)
      ctx.fillStyle=selected?target.road?'#67ece4':'#ffd083':'#eee9d8'
      ctx.fill();ctx.strokeStyle='#2b3931';ctx.lineWidth=3;ctx.stroke()
      ctx.fillStyle='#19251e';ctx.textAlign='center';ctx.font='bold 26px sans-serif'
      ctx.fillText(i<0?'◆':`${i+1}`,cx,cy+9)
    }
    let index=-1
    places.forEach((p,i)=>{if(p===target)index=i;else pin(p,i,false)})
    pin(target,index,true)
    ctx.rotate(-yaw)
    const beam=ctx.createRadialGradient(0,0,14,0,0,135)
    beam.addColorStop(0,'#f8ebc9a8');beam.addColorStop(1,'#f8ebc900')
    ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,135,-2.3,-.84);ctx.closePath();ctx.fill()
    ctx.beginPath();ctx.moveTo(0,-23);ctx.lineTo(16,17);ctx.lineTo(0,10);ctx.lineTo(-16,17);ctx.closePath()
    ctx.strokeStyle='#102329';ctx.lineWidth=7;ctx.stroke();ctx.fillStyle='#fffcee';ctx.fill()
  }
}
