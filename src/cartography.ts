import {coretoCentre,rowTrees,stadiums} from './placement'
import type {Blocks,Pair,Streets,Waypoint} from './places'

// The main map and the HUD share these paths. Map coordinates are local
// metres (east, south); projection and rounding happen only in the Rust atlas.
function path(points:Pair[]){
  const p=new Path2D()
  for(const [x,z] of points)p.lineTo(x/100,z/100)
  return p
}

export class Cartography {
  cells=new Map<string,Path2D>()
  roads=new Map<number,Path2D>()
  streets=new Map<string,Path2D>()
  arrows:{x:number,z:number,yaw:number}[]=[]
  parks=new Path2D()
  trees=new Path2D()
  lawns=new Path2D()
  pitches=new Path2D()
  recreation=new Path2D()
  markings=new Path2D()
  parking=new Path2D()
  water=new Path2D()
  streams=new Path2D()
  rail=new Path2D()
  sites=new Path2D()
  grounds=new Path2D()
  tour:Path2D
  constructor(atlas:Streets,blocks:Blocks){
    this.tour=path(atlas.route)
    for(const [wet,ring] of atlas.parks)(wet?this.water:this.parks).addPath(path(ring))
    const surfaces={
      grass:this.lawns,pitch:this.pitches,parking:this.parking,fountain:this.water,swimming_pool:this.water,
      wood:this.parks,stadium:this.grounds,fitness_station:this.recreation,playground:this.recreation
    }
    for(const [id,kind,ring] of atlas.plots){
      // The gym is tagged as a pitch, but the roof is visible from above.
      if(id!=='w550313158')surfaces[kind].addPath(path(ring))
    }
    for(const [u,v] of rowTrees(atlas)){
      this.trees.moveTo(u+2.7,v)
      this.trees.arc(u,v,2.7,0,Math.PI*2)
    }
    for(const {frame,w,d,field} of stadiums(atlas)){
      const matrix=new DOMMatrix().translate(frame.east,frame.south).rotate(-frame.yaw*180/Math.PI)
      const court=new Path2D()
      court.rect(-w/2,-d/2,w,d)
      if(!field)this.pitches.addPath(court,matrix)
      court.moveTo(-w/2,0);court.lineTo(w/2,0)
      court.moveTo(9.15,0);court.arc(0,0,9.15,0,2*Math.PI)
      for(const k of [-1,1])court.rect(-20.16,k*d/2,40.32,-k*16.5)
      this.markings.addPath(court,matrix)
    }
    for(const line of atlas.waterways)this.streams.addPath(path(line))
    for(const line of atlas.tracks)this.rail.addPath(path(line))
    for(const [id,,ring] of atlas.sites){
      // These two boundaries include courts, swimming pools or gardens.
      const site=id==='w550314548'||id==='w550184607'?this.grounds:this.sites
      site.addPath(path(ring))
    }
    this.sites.moveTo(coretoCentre[0]+3.3,coretoCentre[1])
    this.sites.arc(...coretoCentre,3.3,0,2*Math.PI)
    for(const [width,line,name,,,direction] of atlas.roads){
      if(!this.roads.has(width))this.roads.set(width,new Path2D())
      const trace=path(line)
      this.roads.get(width)!.addPath(trace)
      if(name){
        if(!this.streets.has(name))this.streets.set(name,new Path2D())
        this.streets.get(name)!.addPath(trace)
      }
      if(direction){
        // Carry the spacing across short links, including roundabout arcs.
        let next=direction==='roundabout'?7:14
        for(let i=1;i<line.length;i++){
          const [ax,az]=line[i-1],[bx,bz]=line[i]
          const dx=(bx-ax)/100,dz=(bz-az)/100,len=Math.hypot(dx,dz)
          const gap=direction==='roundabout'?23:49
          for(;next<len;next+=gap){
            this.arrows.push({x:ax/100+dx*next/len,z:az/100+dz*next/len,yaw:Math.atan2(dz,dx)})
          }
          next-=len
        }
      }
    }
    // Within the archive and sports grounds, highlight the individual
    // Microsoft roof outlines instead of colouring the whole parcel.
    const roofs=new Set([11838,5525,8084,13714,5992])
    for(const [cell,records] of Object.entries(blocks.cells)){
      const tile=new Path2D()
      for(const record of records){
        const [x,z,w,d,angle,id]=record
        const p=roofs.has(id)?this.sites:tile
        if(record.length>7){
          p.moveTo((x+record[7])/100,(z+record[8])/100)
          for(let n=9;n<record.length;n+=2)p.lineTo((x+record[n])/100,(z+record[n+1])/100)
        }else{
          const c=Math.cos(angle/1000),s=Math.sin(angle/1000)
          p.moveTo((x-w*c/2+d*s/2)/100,(z-w*s/2-d*c/2)/100)
          p.lineTo((x+w*c/2+d*s/2)/100,(z+w*s/2-d*c/2)/100)
          p.lineTo((x+w*c/2-d*s/2)/100,(z+w*s/2+d*c/2)/100)
          p.lineTo((x-w*c/2-d*s/2)/100,(z-w*s/2+d*c/2)/100)
        }
        p.closePath()
      }
      this.cells.set(cell,tile)
    }
  }
  draw(ctx:CanvasRenderingContext2D,x:number,z:number,w:number,h:number,scale:number,mini=false,selected?:Waypoint){
    ctx.save()
    ctx.fillStyle='#193430'
    ctx.fillRect(0,0,w,h)
    ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-x,-z)
    ctx.lineJoin=ctx.lineCap='round'
    const stroke=(p:Path2D,color:string,width:number)=>{
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(p)
    }
    ctx.fillStyle='#305d45';ctx.fill(this.parks)
    stroke(this.streams,'#427e90',Math.max(3,1.5/scale))
    ctx.fillStyle=mini?'#566c5d':'#40554b'
    const a=w/(2*scale)+96,b=h/(2*scale)+96
    for(let i=Math.floor((x-a)/128);i<=Math.floor((x+a)/128);i++){
      for(let j=Math.floor((z-b)/128);j<=Math.floor((z+b)/128);j++){
        const tile=this.cells.get(`${i}:${j}`)
        if(tile)ctx.fill(tile)
      }
    }
    stroke(this.grounds,'#a0936e',.85/scale)
    ctx.fillStyle='#386d52';ctx.fill(this.pitches)
    stroke(this.pitches,'#80ac8e',.8/scale)
    if(scale>=.5)stroke(this.markings,'#b0d2b1',.85/scale)
    ctx.fillStyle='#44534c';ctx.fill(this.parking)
    ctx.fillStyle='#326d80';ctx.fill(this.water)
    ctx.fillStyle='#937e55';ctx.fill(this.sites)
    stroke(this.sites,'#d0af74',.9/scale)
    for(const [width,p] of this.roads)stroke(p,'#203833',width+2/scale)
    for(const [width,p] of this.roads){
      const color=width>=8?'#a0a991':width>=5?'#798e80':'#557365'
      stroke(p,color,Math.max(width,.85/scale))
    }
    // Several mapped grass islands are narrower than the estimated road width.
    ctx.fillStyle='#477b53';ctx.fill(this.lawns)
    ctx.fillStyle='#a88661';ctx.fill(this.recreation)
    if(scale>=.55){
      ctx.fillStyle='#295e42';ctx.fill(this.trees)
      stroke(this.trees,'#689567',.65/scale)
    }
    stroke(this.rail,'#0d2323',2/scale)
    ctx.setLineDash([5/scale,4/scale]);stroke(this.rail,'#8a9a91',1.4/scale);ctx.setLineDash([])
    stroke(this.tour,'#664828',mini?5/scale:4.4/scale)
    if(mini)ctx.setLineDash([4,2])
    stroke(this.tour,'#ffcf78',mini?3.6/scale:2.65/scale)
    const street=selected?.road&&this.streets.get(selected.name)
    if(street){
      ctx.setLineDash([])
      stroke(street,'#0b5557',(mini?8:5)/scale)
      stroke(street,'#67ece4',(mini?5:3)/scale)
    }
    if(scale>=1.55){
      ctx.fillStyle='#213e37'
      for(const arrow of this.arrows){
        if(Math.abs(arrow.x-x)>w/(2*scale)+5||Math.abs(arrow.z-z)>h/(2*scale)+5)continue
        ctx.save()
        ctx.translate(arrow.x,arrow.z);ctx.rotate(arrow.yaw)
        const size=mini?1.45/scale:1/scale
        ctx.scale(size,size)
        ctx.beginPath()
        ctx.moveTo(6,0);ctx.lineTo(-.5,-3.6);ctx.lineTo(-.5,-1.1);ctx.lineTo(-6,-1.1)
        ctx.lineTo(-6,1.1);ctx.lineTo(-.5,1.1);ctx.lineTo(-.5,3.6)
        ctx.closePath();ctx.fill();ctx.restore()
      }
    }
    ctx.restore()
  }
}
let drawing:Cartography|undefined
export const cartography=(atlas:Streets,blocks:Blocks)=>drawing??=new Cartography(atlas,blocks)
