import * as T from 'three'
import type {Batch} from './kit'

// Join sections of a rounded body in metres. +Z is the front axle end.
// Rows: height, half-width, rear Z, front Z, corner exponent.
function shell(rows:number[][]) {
  const sides=40,vertices:number[]=[],indices:number[]=[]
  const power=(v:number,k:number)=>Math.sign(v)*Math.pow(Math.abs(v),k)
  for(let j=0;j<rows.length;j++){
    const [y,w,rear,front,k]=rows[j]
    for(let i=0;i<sides;i++){
      const a=2*Math.PI*i/sides
      vertices.push(w*power(Math.cos(a),k),y,(front+rear)/2+(front-rear)/2*power(Math.sin(a),k))
      const p=i+j*sides,q=(i+1)%sides+j*sides
      if(j)indices.push(p-sides,p,q,q,q-sides,p-sides)
    }
  }
  const last=(rows.length-1)*sides
  for(let i=1;i<sides-1;i++)indices.push(0,i,i+1,last,last+i+1,last+i)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

export function coachwork() {
  const enamel=new T.MeshPhysicalMaterial({metalness:.38,roughness:.26,clearcoat:1,clearcoatRoughness:.14,envMapIntensity:1.6})
  const windows=new T.MeshStandardMaterial({metalness:.64,roughness:.12,envMapIntensity:1.85})
  const tire=new T.MeshStandardMaterial({roughness:.86})
  const alloy=new T.MeshStandardMaterial({metalness:.65,roughness:.26})
  return {
    rubber:[new T.TorusGeometry(.251,.086,10,28).rotateY(Math.PI/2),tire],
    rim:[new T.CylinderGeometry(.194,.194,.045,24).rotateZ(Math.PI/2),alloy],
    paint:[new T.SphereGeometry(.5,16,10),enamel],
    hatch:[shell([
      [.245,.78,-1.86,1.86,.27],[.33,.87,-1.983,1.986,.22],[.42,.88,-2,2.014,.21],
      [.57,.875,-1.978,2,.18],[.71,.883,-1.958,1.973,.17],[.817,.889,-1.923,1.92,.2],
      [.87,.884,-1.918,1.81,.29],[.957,.85,-1.91,1.28,.32],[1.023,.826,-1.87,.938,.33]
    ]),enamel],
    canopy:[shell([[.975,.841,-1.875,1.12,.315],[1.075,.814,-1.794,.952,.31],[1.389,.69,-1.45,.393,.32],[1.454,.67,-1.38,.29,.34]]),windows],
    top:[shell([[1.402,.693,-1.46,.378,.29],[1.459,.674,-1.395,.308,.34],[1.51,.6,-1.22,.166,.37],[1.538,.32,-1.02,-.022,.5]]),enamel],
    classic:[shell([[.285,.677,-1.81,1.79,.49],[.435,.754,-1.97,2.02,.51],[.709,.778,-1.91,1.878,.69],[.941,.758,-1.63,1.36,.59],[1.072,.722,-1.42,1.013,.51]]),enamel],
    bubble:[shell([[1.035,.719,-1.441,1.034,.5],[1.37,.66,-1.14,.75,.43],[1.477,.571,-.986,.65,.58]]),windows],
    dome:[shell([[1.412,.649,-1.1,.743,.47],[1.511,.582,-.991,.64,.59],[1.558,.513,-.783,.497,.71],[1.609,.22,-.406,.175,.95]]),enamel],
  } as const
}

const dark=0x171a1c,silver=0xd6d4c8
// Intercity coaches for the terminal apron. The windshield, wheelbase,
// ventilation and side luggage doors are interpretations of two periods.
export function coach(b:Batch,period:boolean,color:number){
  const cream=0xf6edce,glass=0x365361,h=period?2.97:3.49
  b.add('body',cream,0,(h+.35)/2,0,2.49,h-.35,10.89)
  b.add('body',color,0,.89,0,2.55,1.03,10.95)
  b.box(dark,0,.41,0,1.96,.41,9.72)
  if(!period)b.add('body',0xe7e7d7,0,h+.09,-1.64,1.89,.25,4.83)
  const panes=period?11:8
  for(const s of [-1,1]){
    const side=b.at(s*1.246,0,0,s*Math.PI/2)
    side.box(color,0,h-.14,0,10.69,.16,.04)
    side.box(color,0,1.61,0,10.78,.13,.04)
    for(let i=0;i<panes;i++){
      const door=i===0&&s<0
      const x=s*(i-(panes-1)/2)*10.54/panes
      side.add('glass',glass,x,door?(h+.16)/2:(h+1.36)/2,.025,10.54/panes-(period?.1:.048),door?h-.81:h-2.08,.08)
      if(door)side.box(silver,x,1.45,.08,.04,h-.87,.037)
    }
    for(let i=-1;i<=1;i++){
      side.box(0x283844,i*1.48,.89,.043,.024,.91,.045)
      side.add('brass',silver,i*1.48-.28,1.26,.049,.24,.04,.06)
    }
    for(const z of [-3.51,3.38]){
      b.add('post',dark,1.11*s,.505,z,1.07,.42,1.07,0,Math.PI/2)
      b.add('post',silver,1.33*s,.505,z,.62,.061,.62,0,Math.PI/2)
      b.add('post',0x5b6160,1.38*s,.505,z,.26,.073,.26,0,Math.PI/2)
    }
    b.add('glass',glass,.582*s,(h+1.19)/2,5.452,1.12,h-1.83,.056)
    b.box(dark,1.34*s,2.27,5.17,.182,.43,.176)
    b.box(silver,1.19*s,2.46,5.16,.48,.044,.059)
    b.add('light',cream,.878*s,.832,5.487,.49,.18,.04)
    b.box(0x961814,1.069*s,1,-5.48,.19,.58,.04)
    b.box(silver,0,.41,5.45*s,2.44,.15,.14)
  }
  b.add('glass',glass,0,h-.91,-5.451,2.17,1.04,.063)
  for(let j=0;j<5;j++)b.box(dark,0,.78+j*.09,-5.489,1.66,.04,.05)
  b.box(dark,0,h-.4,5.45,1.47,.36,.07)
  b.box(cream,0,.63,5.49,.51,.15,.018)
}

export function car(b:Batch,paint:number,period:boolean) {
  b.add(period?'classic':'hatch',paint,0,0,0,1,1,1)
  b.add(period?'bubble':'canopy',0x375362,0,0,0,1,1,1)
  b.add(period?'dome':'top',paint,0,0,0,1,1,1)
  b.box(dark,0,.296,0,1.48,.16,3.33)
  for(const s of [-1,1]){
    const r=period?.726:.84
    // Pillars follow the rake of the glasshouse.
    for(const [z,tilt] of [[period?.733:.633,period?-.53:-.86],[-.247,0],[period?-1.038:-1.486,.74]]){
      b.box(period?paint:dark,s*(r-.084),1.218,z,.084,tilt?.65:.47,period?.055:.102,0,s*(period?.15:.31),tilt)
    }
    b.add('brass',silver,s*r,1.009,-.25,.038,.039,period?1.81:2.174)
    b.add('paint',paint,s*(r+.104),1.102,.668,.273,.118,.17)
    b.add('paint',silver,s*(r+.036),.908,-.068,.047,.051,.186)
    if(!period) {
      b.add('paint',silver,s*.87,.917,-1.03,.046,.052,.167)
      b.box(dark,s*.883,.684,-.228,.014,.603,.012)
      b.add('body',dark,s*.874,.304,0,.043,.085,1.86)
    }
    for(const k of [-1,1]) {
      const z=k*1.26,x=s*(period?.787:.868)
      if(period)b.add('paint',paint,x*.87,.641,z,.47,.648,1.33)
      b.add('rubber',0x191b1d,x,.342,z,1,1,1)
      b.add('rim',period?silver:0x494f55,x+s*.067,.342,z,1,1,1)
      b.add('paint',silver,x+s*.082,.342,z,.085,period?.292:.114,period?.292:.114)
      if(!period)for(let i=0;i<5;i++){
        const a=i*Math.PI*.4
        b.add('brass',silver,x+s*.098,.342+.1*Math.cos(a),z+.1*Math.sin(a),.018,.17,.044,0,0,a)
      }
    }
    b.add('paint',0xc52216,s*(period?.644:.611),.779,period?-1.845:-1.912,period?.137:.41,.147,.151)
    b.add('paint',silver,s*(period?.67:.581),.731,period?1.82:1.943,period?.245:.528,.173,.145)
    b.add('light',0xffebc4,s*(period?.67:.581),.748,period?1.903:2.012,period?.119:.323,.054,.026)
    b.add('body',period?silver:dark,0,.371,s*2.002,1.59,.098,.115)
    b.box(0xf4efe3,0,.548,s*2.007,.421,.141,.032)
    for(let n=-3;n<=3;n++)b.box(dark,n*.047,.54,s*2.027,.022,.065,.01)
  }
  if(!period){
    b.add('body',dark,0,.666,1.991,.821,.164,.052)
    b.add('brass',silver,0,.712,2.029,.797,.028,.021)
    b.add('body',paint,0,1.448,-1.425,1.24,.06,.27)
  }else b.add('paint',paint,0,.671,1.497,.984,.692,1.12)
}
