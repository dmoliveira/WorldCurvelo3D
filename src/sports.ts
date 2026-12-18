import {Batch,pi,Walls} from './kit'
import {gymCentre,type stadiums} from './placement'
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
          hall.box(0x738d9f,u,(top+3.5)/2-.095,k*d/2,w/segments+.01,top-3.5,.12)
          const start=i===segments/2?3.5:0
          hall.box(steel,u-w/(2*segments),(height(a)+start)/2,k*d/2,.13,height(a)-start,.23)
          if(Math.abs(u)>3){
            hall.box(0xa5b5bf,u,1.75,k*d/2,w/segments+.02,3.5,.18)
            hall.box(steel,u,.32,k*d/2,w/segments+.03,.72,.23)
          }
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

// Open terraces, goals and lighting are estimates. The frame follows the
// field rather than the street; collision and paint use the same transform.
export function stadium(b:Batch,walls:Walls,ground:Ground,lot:ReturnType<typeof stadiums>[number],ring:Pair[]){
  const {frame,w,d,side,trim}=lot
  const field=b.at(frame.east,ground(frame.east,frame.south),frame.south,frame.yaw)
  // Follow the parcel, not the pitch, leaving passages on each long edge.
  // Inset the fence slightly to keep the street-side pavements clear.
  const inset=([u,v]:Pair)=>[.96*u/100+.04*frame.east,.96*v/100+.04*frame.south]
  for(let i=1;i<ring.length;i++){
    const [a,c]=inset(ring[i-1]),[u,v]=inset(ring[i])
    const length=Math.hypot(u-a,v-c),steps=Math.ceil(length/4),span=length/steps
    const angle=Math.atan2(c-v,u-a)
    for(let j=0;j<steps;j++){
      if(steps>7&&Math.abs(j-(steps-1)/2)<1)continue
      const t=(j+.5)/steps,x=a+t*(u-a),z=c+t*(v-c)
      const fence=b.at(x,ground(x,z),z,angle)
      fence.box(0xddd1ae,0,.36,0,span+.04,1.22,.17)
      fence.box(trim,0,.96,0,span+.04,.15,.19)
      fence.box(steel,-span/2,1.39,0,.082,2.96,.082)
      for(let k=0;k<=4;k++)fence.box(steel,0,1.36+k*.37,0,span+.03,.026,.031)
      walls.add(x,z,span,.17,angle)
    }
  }
  const line=(x:number,z:number,width:number,depth:number)=>field.box(white,x,-.033,z,width,.016,depth)
  line(0,0,w,.115)
  // A torus scales its tube with its radius. Use thin segments for the
  // regulation centre circle instead of the broad small-court marking.
  const r=9.15
  for(let i=0;i<54;i++){
    const angle=i*2*pi/54
    field.box(white,r*Math.sin(angle),-.031,r*Math.cos(angle),2*r*Math.tan(pi/54),.015,.12,angle)
  }
  for(const k of [-1,1]){
    const end=k*d/2
    line(k*w/2,0,.115,d);line(0,end,w,.115)
    for(const [span,depth] of [[40.32,16.5],[18.32,5.5]]){
      line(0,end-k*depth,span,.115)
      for(const j of [-1,1])line(j*span/2,end-k*depth/2,.115,depth)
    }
    field.add('post',white,0,-.031,end-11*k,.24,.018,.24)
    const goal=field.at(0,0,end,k>0?0:pi)
    goal.box(white,0,2.44,0,7.44,.12,.12)
    for(const s of [-1,1]){
      goal.add('post',white,s*3.66,1.2,0,.12,2.5,.12)
      walls.add(...frame.world(s*3.66,end),.12,.12)
      goal.box(white,s*3.66,1.19,.92,.055,3.1,.055,0,0,-.66)
      const x=s*(w/2+4),z=k*(d/2-6)
      const mast=field.at(x,0,z,s<0?pi/2:-pi/2)
      mast.add('post',0x8a9090,0,7.95,0,.23,16.2,.23)
      mast.box(steel,0,16,0,3.4,1.8,.21)
      for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)
        mast.add('light',white,i*.65,15.59+j*.82,.17,.54,.68,.19)
      walls.add(...frame.world(x,z),.26,.26)
    }
    for(let n=-18;n<=18;n++)
      goal.box(0xe2e2d9,n*.2,1.19,.92,.017,3.08,.017,0,0,-.66)
    for(let n=0;n<12;n++)goal.box(0xe2e2d9,0,2.4-.21*n,n*.16,7.32,.017,.017)
  }
  const x=side*(w/2+8.7)
  const stand=field.at(x,0,0,side>0?-pi/2:pi/2)
  for(let n=0;n<8;n++){
    const h=.41*(n+1)
    stand.box(0xb8b3a5,0,h/2-.09,2.7-.79*n,34,h+.18,.81)
    for(let j=-1;j<=1;j++)stand.box(n%3?trim:lot.id==='w509884215'?0x211e1e:white,10.86*j,h,2.7-.79*n,9.9,.13,.59)
  }
  for(let n=-3;n<=3;n++){
    stand.box(steel,n*5.5,3.58,-3.15,.19,7.22,.23)
    stand.box(steel,n*5.5,6.78,0,.19,.31,9,0,0,.08)
  }
  stand.box(0xe8e3cb,0,7.03,0,36,.23,9.34,0,0,.08)
  stand.box(trim,0,6.35,4.62,36,1.45,.16)
  walls.add(...frame.world(x,0),6.44,34,frame.yaw)
}

// Small groups follow the narrow exercise strips in the station square
// and on Av. Integração. Individual machines are illustrative.
const exercise:Record<string,Pair[]>={
  w558545269:[[-9,310],[-8,324],[-4,340],[6.5,366],[7.8,374]],
  w558545268:[[-8,503],[-8.5,507]],
  w550301145:[[-34.8,1049],[-35.3,1055],[-35.7,1061]],
  w550303962:[[-123,1317],[-119,1321],[-126,1324],[-118,1329]]
}
export function fitness(b:Batch,walls:Walls,ground:Ground,id:string){
  const yellow=0xffb533,blue=0x206b89
  for(const [i,[x,z]] of (exercise[id]??[]).entries()){
    const equipment=b.at(x,ground(x,z),z,.27*i)
    if(i%2){
      for(const k of [-1,1]){
        equipment.add('post',blue,k*.84,1.15,0,.094,2.5,.094)
        equipment.add('post',yellow,0,1.85+k*.49,0,.061,1.69,.061,0,pi/2)
      }
    }else{
      equipment.add('post',blue,0,.7,0,.13,1.66,.13)
      for(const k of [-1,1]){
        equipment.add('ring',yellow,k*.5,1.2,0,.8,.8,.8)
        equipment.box(blue,k*.52,1.2,0,.97,.056,.058)
        equipment.box(yellow,k*.48,1.2,0,.043,.69,.047)
        equipment.add('post',blue,k*.5,1.55,.092,.05,.21,.05,0,0,pi/2)
      }
    }
    walls.add(x,z,1.8,.2,.27*i)
  }
}
export function playground(b:Batch,walls:Walls,ground:Ground){
  const blue=0x1c6d90,red=0xc75234
  for(const [x,z] of [[-86,1315],[-91,1327]]){
    const swing=b.at(x,ground(x,z),z,-.35)
    swing.box(red,0,2.64,0,5.3,.14,.14)
    for(const k of [-1,1])for(const s of [-1,1]){
      swing.box(blue,k*2.45,1.27,s*.61,.11,3,.11,0,0,-s*.43)
      swing.box(steel,k*1.12+s*.34,1.56,0,.028,2.1,.028)
    }
    for(const k of [-1,1])swing.box(0xe69327,k*1.12,.53,0,.89,.1,.47)
    walls.add(x,z,5.04,.67,-.35)
  }
}
