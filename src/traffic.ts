import * as T from 'three'
import type {Streets} from './places'

// A leg follows a handoff way between two node indices (inclusive).
// Reversed legs are only used on two-way streets.
type Leg=[id:number,first?:number,last?:number]
export function centroTraffic(atlas:Streets){
  const roads=new Map(atlas.roads.map(r=>[r[3],r]))
  const managed=new Set<string>()
  function circuit(speed:number,cars:number,phase:number,...legs:Leg[]){
    const points:T.Vector3[]=[]
    for(const [id,from=0,until] of legs){
      const [width,line,,,,direction]=roads.get(`w${id}`)!
      const last=until??line.length-1,step=Math.sign(last-from)
      if(direction&&step<0)throw new Error(`Wrong-way traffic on w${id}`)
      const shift=direction?0:width*.2
      for(let i=from;i!==last;i+=step){
        managed.add(`w${id}:${Math.max(i,i+step)}`)
        const [ax,az]=line[i],[bx,bz]=line[i+step]
        const dx=(bx-ax)/100,dz=(bz-az)/100,length=Math.hypot(dx,dz)
        if(length<.1)continue
        // Leave a short space on each side of a junction for the turn.
        // Extra samples prevent a spline from bowing into a long sidewalk.
        const inset=Math.min(3.6,length*.23),n=Math.ceil(length/10)
        for(let k=0;k<=n;k++){
          const d=inset+(length-2*inset)*k/n
          points.push(new T.Vector3(ax/100+(dx*d-dz*shift)/length,0,az/100+(dz*d+dx*shift)/length))
        }
      }
    }
    const curve=new T.CatmullRomCurve3(points,true)
    curve.arcLengthDivisions=Math.max(200,points.length*6)
    return {curve,speed,cars,phase,length:curve.getLength()}
  }
  const routes=[
    circuit(4.6,1,.606,[261080654]), // São Geraldo
    circuit(5,1,.19,[261591173]), // Praça Central do Brasil
    circuit(5.8,3,.03,[509922107],[509922109],[261425408],[123296162,6,5]), // Leque and cinema
    // Use the two cross-streets rather than U-turns at the tips of the square.
    circuit(6.1,4,.064,[261098016,2],[123296203],[123296198,1],[261098019,0,1],[261098116]),
    circuit(5.5,4,.08,[261591176],[261409558,2,1],[509939667],[261592759,3],
      [261592761],[261591180],[509939660,1],[261591173,9],[261591173,0,5]),
    // From Antônio Olinto past the courts, along both sides of Des. Elias
    // Pinto and back to the centre via Visconde de Ouro Preto.
    circuit(7.2,14,.042,[261409558,0,6],[341330802,0,3],[159181420,13],[491354229,0,12],
      [341330802,2,0],[261409558,6,0],[261412058,8,9],[889148757],[261425407,2,0],
      [261425408],[123296162,6,7],[509884217]),
    // The two carriageways of Integração pass either side of the Pista de
    // Cooper. Join them via the mapped roundabouts at Jacuí and Othon.
    circuit(7.5,6,.09,[341326649],[341326691,24],[341326691,0,10],[834651969]),
    circuit(7.5,7,.03,[834651968],[123296190,28],[328014464,9],[328014464,0,2],
      [341326702],[341326691,10,24])
  ]
  return {routes,managed}
}
