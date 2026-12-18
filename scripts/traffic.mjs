import assert from 'node:assert/strict'
import {centroTraffic} from '../src/traffic.ts'
import atlas from '../public/city/streets.json' with {type:'json'}

// Check the interpolated paths against the atlas, including the corners of
// the larger van on turns. The test uses the game's estimated street widths.
const {routes,managed}=centroTraffic(atlas)
const segments=[]
for(const [width,line,,id,,direction] of atlas.roads){
  for(let i=1;i<line.length;i++){
    if(!managed.has(`${id}:${i}`))continue
    const [a,b]=line[i-1],[c,d]=line[i]
    const u=(c-a)/100,v=(d-b)/100
    segments.push({x:a/100,z:b/100,u,v,width,id,direction,length2:u*u+v*v})
  }
}
function distance2(edge,x,z){
  const dx=x-edge.x,dz=z-edge.z
  const t=Math.min(1,Math.max(0,(dx*edge.u+dz*edge.v)/edge.length2))
  return (dx-t*edge.u)**2+(dz-t*edge.v)**2
}
let samples=0,clearance=Infinity
for(const {curve,length} of routes){
  for(let s=0;s<length;s+=.25){
    const at=curve.getPointAt(s/length),dir=curve.getTangentAt(s/length)
    // At a junction the nearest centreline may be the road being crossed.
    const aligned=segments.some(e=>{
      if(distance2(e,at.x,at.z)>e.width**2/4)return false
      const dot=(e.u*dir.x+e.v*dir.z)/Math.sqrt(e.length2)
      return (e.direction?dot:Math.abs(dot))>.35
    })
    assert(aligned,`Wrong direction or off the road at ${at.x}, ${at.z}`)
    for(const u of [-2.3,2.3])for(const v of [-.94,.94]){
      const x=at.x+u*dir.x+v*dir.z,z=at.z+u*dir.z-v*dir.x
      let margin=-Infinity
      for(const e of segments)margin=Math.max(margin,e.width/2-Math.sqrt(distance2(e,x,z)))
      assert(margin>=0,`Off the road at ${x}, ${z}`)
      clearance=Math.min(clearance,margin)
    }
    samples++
  }
}
assert(samples>0)
console.log(`${routes.length} circuits · ${samples} poses · minimum corner clearance ${clearance.toFixed(3)} m`)
