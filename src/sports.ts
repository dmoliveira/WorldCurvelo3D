import {Batch,pi,Walls} from './kit'
import {gymCentre} from './placement'
import type {Pair} from './places'
import type {Ground} from './landmarks'

const white=0xf4edd4,steel=0x345564
export const gymYaw=-pi/2-.079
const halls=[
  [...gymCentre,40.6,47.2,gymYaw,true],
  [134,607,58,44,-.04,false]
] as const

export function underSportsRoof(x:number,z:number){
  return halls.some(([a,c,w,d,yaw])=>{
    const u=x-a,v=z-c,s=Math.sin(yaw),r=Math.cos(yaw)
    return Math.abs(u*r-v*s)<w/2&&Math.abs(u*s+v*r)<d/2
  })
}

// Rectangular fields only. Use the shorter edge as the goal line and
// interpolate the elevations of the two ends of each marking.
export function pitch(b:Batch,ring:Pair[],ground:Ground){
  if(ring.length!==5)return
  const corners=ring.slice(0,4)
  const span=(i:number)=>Math.hypot(corners[i][0]-corners[i+1][0],corners[i][1]-corners[i+1][1])/100
  if(span(0)>span(1))corners.push(corners.shift()!)
  const w=span(0)-2,d=span(1)-3
  const [[x,z],[u,v]]=corners,angle=Math.atan2(z-v,u-x)
  const cx=corners.reduce((sum,p)=>sum+p[0],0)/400,cz=corners.reduce((sum,p)=>sum+p[1],0)/400
  const c=Math.cos(angle),s=Math.sin(angle)
  const floor=b.at(cx,0,cz,angle)
  const elevation=(a:number,t:number)=>ground(cx+a*c+t*s,cz-a*s+t*c)
  function stripe(a:number,t:number,dx:number,dz:number){
    const length=Math.hypot(dx,dz),steps=Math.ceil(length/3.4)
    for(let j=0;j<steps;j++){
      const h=elevation(a+dx*j/steps,t+dz*j/steps),end=elevation(a+dx*(j+1)/steps,t+dz*(j+1)/steps)
      floor.box(white,a+dx*(j+.5)/steps,(h+end)/2-.034,t+dz*(j+.5)/steps,
        .11,.026,length/steps+.015,Math.atan2(dx,dz),0,Math.atan2(h-end,length/steps))
    }
  }
  stripe(-w/2,0,w,0)
  const goal=w<15?0:w<34?3:6.8
  for(const k of [-1,1]){
    const line=k*d/2
    stripe(k*w/2,-d/2,0,d)
    stripe(-w/2,line,w,0)
    if(!goal)continue
    const h=goal>4?2.44:2
    const y=elevation(0,line)
    for(const j of [-1,1]){
      floor.box(white,j*goal/2,y+h/2,line,.11,h,.11)
      stripe(j*goal,line,0,-k*goal)
    }
    stripe(-goal,line-k*goal,2*goal,0)
    floor.box(white,0,y+h,line,goal+.13,.11,.11)
  }
}

// Main gym w550313158 and the neighbouring covered courts (footprint 5992).
// The curved roof and high strip of daylight follow the city's 2021 aerial.
export function sportsHalls(b:Batch,walls:Walls,ground:Ground){
  for(const [x,z,w,d,yaw,closed] of halls){
    const hall=b.at(x,ground(x,z),z,yaw)
    const height=(u:number)=>7.1+(closed?3.6:2.8)*(1-u*u)
    const segments=20
    for(let i=0;i<segments;i++){
      const a=i*2/segments-1,c=a+2/segments
      const u=(a+c)*w/4,top=(height(a)+height(c))/2,dh=height(c)-height(a)
      const slope=Math.atan2(dh,w/segments)
      hall.box(closed?0xbfc7c8:0xf1efdf,u,top,0,Math.hypot(w/segments,dh)+.035,.19,d+1.4,0,slope)
      for(const k of [-1,1]){
        hall.box(steel,u,top-.17,k*d/2,w/segments+.12,.26,.19,0,slope)
        if(closed){
          hall.box(0xa5b7be,u,(top+3.5)/2-.095,k*d/2,w/segments+.01,top-3.5,.12)
          const start=i===segments/2?3.5:0
          hall.box(steel,u-w/(2*segments),(height(a)+start)/2,k*d/2,.13,height(a)-start,.23)
          if(Math.abs(u)>3)hall.box(0xdcded6,u,1.75,k*d/2,w/segments+.02,3.5,.18)
        }
      }
    }
    if(!closed)hall.box(0x9eafbc,0,10.02,0,9,.66,d*.62)
    for(const k of [-1,1]){
      const edge=k*w/2
      hall.box(steel,edge,6.96,0,.3,.49,d)
      if(closed){
        hall.box(0xe3dfcf,edge,2.02,0,.2,4.12,d)
        hall.add('glass',0x7092a3,edge,5.48,0,.18,2.82,d)
        for(const j of [-1,1]){
          const jamb=w/segments,span=w/2-jamb
          const u=j*(jamb+span/2),v=k*d/2
          walls.add(x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw),span,.25,yaw)
          hall.box(steel,0,5.35+j*1.84,v,w,.14,.27)
        }
        walls.add(x+edge*Math.cos(yaw),z-edge*Math.sin(yaw),.31,d,yaw)
      }
      for(let i=0;i<=8;i++){
        const v=d*(i/8-.5)
        hall.box(steel,edge,3.57,v,.29,7.16,.29)
        walls.add(x+edge*Math.cos(yaw)+v*Math.sin(yaw),z-edge*Math.sin(yaw)+v*Math.cos(yaw),.3,.3)
      }
    }
    if(closed){
      for(let row=-3;row<=3;row++){
        for(const k of [-1,1]){
          hall.box(steel,k*10,8.47,row*5.9,20.73,.22,.21,0,-k*.137)
          hall.add('light',0xf4ecc5,k*9,8.11,row*5.9,1.72,.15,.51)
        }
      }
      for(const k of [-1,1]){
        for(let n=0;n<6;n++){
          hall.box(0x75828c,k*(13+n),.2+n*.41,0,1.05,.42+n*.82,36)
          for(let j=-20;j<=20;j++)if(j%7!==0){
            hall.box(n%3===0?0xf4bb41:0x3172ac,k*(13+n),.55+n*.82,j*.87,.61,.23,.74)
          }
        }
        walls.add(x+k*15.5*Math.cos(yaw),z-k*15.5*Math.sin(yaw),6,36,yaw)
      }
      hall.box(0x477899,0,.005,0,w-.22,.1,d-.14)
      const court=hall.at(0,.065,0)
      court.box(0xd6956c,0,0,0,21,.05,39)
      for(const v of [-19,0,19])court.box(white,0,.03,v,20,.02,.1)
      for(const k of [-1,1]){
        court.box(white,k*10,.03,0,.1,.02,38)
        for(const j of [-1,1]){
          court.box(0xa52e28,j*1.5,1,k*19,.11,2,.11)
          for(let n=0;n<4;n++)court.box(white,j*1.5,.25+n*.5,k*19,.12,.25,.12)
          court.box(white,j*1.5,.08,k*19.51,.052,.07,1.08)
        }
        court.box(0xa52e28,0,2,k*19,3.11,.11,.11)
        for(let n=-3;n<=3;n++)court.box(white,n*.45,2,k*19,.24,.12,.12)
      }
      court.add('ring',white,0,.031,0,5.91,5.91,.17,0,0,pi/2)
    }
  }
}
