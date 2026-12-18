import type {Blocks,Pair,Streets} from './places'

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
  parks=new Path2D()
  water=new Path2D()
  streams=new Path2D()
  rail=new Path2D()
  sites=new Path2D()
  tour:Path2D
  constructor(atlas:Streets,blocks:Blocks){
    this.tour=path(atlas.route)
    for(const [wet,ring] of atlas.parks)(wet?this.water:this.parks).addPath(path(ring))
    for(const line of atlas.waterways)this.streams.addPath(path(line))
    for(const line of atlas.tracks)this.rail.addPath(path(line))
    for(const [,,ring] of atlas.sites)this.sites.addPath(path(ring))
    for(const [width,line] of atlas.roads){
      if(!this.roads.has(width))this.roads.set(width,new Path2D())
      this.roads.get(width)!.addPath(path(line))
    }
    for(const [cell,records] of Object.entries(blocks.cells)){
      const p=new Path2D()
      for(const record of records){
        const [x,z,w,d,angle]=record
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
      this.cells.set(cell,p)
    }
  }
  draw(ctx:CanvasRenderingContext2D,x:number,z:number,w:number,h:number,scale:number,mini=false){
    ctx.save()
    ctx.fillStyle='#193430'
    ctx.fillRect(0,0,w,h)
    ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-x,-z)
    ctx.lineJoin=ctx.lineCap='round'
    const stroke=(p:Path2D,color:string,width:number)=>{
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(p)
    }
    ctx.fillStyle='#305d45';ctx.fill(this.parks)
    ctx.fillStyle='#326d80';ctx.fill(this.water)
    stroke(this.streams,'#427e90',Math.max(3,1.5/scale))
    ctx.fillStyle=mini?'#566c5d':'#40554b'
    const a=w/(2*scale)+96,b=h/(2*scale)+96
    for(let i=Math.floor((x-a)/128);i<=Math.floor((x+a)/128);i++){
      for(let j=Math.floor((z-b)/128);j<=Math.floor((z+b)/128);j++){
        const tile=this.cells.get(`${i}:${j}`)
        if(tile)ctx.fill(tile)
      }
    }
    ctx.fillStyle='#937e55';ctx.fill(this.sites)
    stroke(this.sites,'#d0af74',.9/scale)
    for(const [width,p] of this.roads)stroke(p,'#203833',width+2/scale)
    for(const [width,p] of this.roads){
      const color=width>=8?'#a0a991':width>=5?'#798e80':'#557365'
      stroke(p,color,Math.max(width,.85/scale))
    }
    stroke(this.rail,'#0d2323',2/scale)
    ctx.setLineDash([5/scale,4/scale]);stroke(this.rail,'#8a9a91',1.4/scale);ctx.setLineDash([])
    stroke(this.tour,'#664828',mini?5/scale:4.4/scale)
    if(mini)ctx.setLineDash([4,2])
    stroke(this.tour,'#ffcf78',mini?3.6/scale:2.65/scale)
    ctx.restore()
  }
}
let drawing:Cartography|undefined
export const cartography=(atlas:Streets,blocks:Blocks)=>drawing??=new Cartography(atlas,blocks)
