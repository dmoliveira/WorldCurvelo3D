import type {Pair,Streets,Viewpoint} from './places'

// Ground control in local metres from the supplied ways.geojson. Two points
// on the front edge, left to right as seen from the street, fix the heading.
// Depth is the distance from that edge to the model's local origin.
function frontage([x,z]:Pair,[u,v]:Pair,depth:number,center=.5){
  const yaw=Math.atan2(z-v,u-x),c=Math.cos(yaw),s=Math.sin(yaw)
  const east=x+(u-x)*center-depth*s,south=z+(v-z)*center-depth*c
  return {
    east,south,yaw,
    world:(a:number,b:number):Pair=>[east+a*c+b*s,south-a*s+b*c],
    local:(a:number,b:number):Pair=>[(a-east)*c-(b-south)*s,(a-east)*s+(b-south)*c]
  }
}
export const basilicaFrame=frontage([109.63,-722.44],[131.7,-727.19],21) // w550186474
export const matrizFrame=frontage([163.77,-266.14],[182.51,-267.16],21) // w261098605
export const cinemaFrame=frontage([113.54,-22.74],[110.69,7.53],0) // w558565161
// Fit the supplied 26.4 m study between the two mapped frontage corners.
export const cinemaScale=Math.hypot(113.54-110.69,7.53+22.74)/26.4
// Museum + adjoining library; align the public passage with handoff stop 0.
export const stationFrame=frontage([-16.61,452.83],[-17.47,387.84],7.4,(452.83-397.39)/(452.83-387.84))
export const stationEnds=[-55.5,40.5]
// Estimated centre of the bandstand in the break between the two mapped
// gardens of Praça Tiradentes (w558565159 and w558565160).
export const coretoCentre:Pair=[158.6,-228.1]
export const fountainCentre:Pair=[38.1,-7.8] // basin w550181555
// The OSM archive polygon includes the garden. Locate the gabled house and
// the annex separately using building records 11838, 5525 and 8084.
export const archiveCentre:Pair=[.37,473.82]
export const archiveName='Acervo Municipal Newton Corrêa'
export const sportsCentre:Pair=[139.86,626.14]
export const gymCentre:Pair=[93,665.5]

// Protected modelling space for the mapped buildings near the south end
// of the walk. Bounds are centre and half-extents, not the rendered outlines.
export const neighbours=[
  {id:'w1535960596',bounds:[118,384,32,15],floors:1,front:2,trim:0x1a5a7d,spawn:[59,374] as Pair,pitch:.065},
  {id:'w1535960597',bounds:[108,426,26,14],floors:4,front:2,trim:0x497271,spawn:[59,413] as Pair,pitch:.19},
  {id:'w491352729',bounds:[277,637,41,25],floors:1,front:14,trim:0x386b71,spawn:[252,676] as Pair,pitch:.069}
]

export function lotFront(atlas:Streets,lot:typeof neighbours[number]){
  const [,name,ring]=atlas.sites.find(([id])=>id===lot.id)!
  const point=(i:number):Pair=>[ring[i][0]/100,ring[i][1]/100]
  const frame=frontage(point(lot.front+1),point(lot.front),0)
  return {name,ring,entry:frame.world(0,2.4)}
}

export const sportsName='Centro Esportivo Municipal Prefeito Paulo Dayrell'
// The two club pitches have mapped corners inside the grounds. At the
// municipal stadium only the perimeter is available, so we fit a playing
// surface to its long axis. Keep that estimate out of the published atlas.
export function stadiums(atlas:Streets){
  return [
    {id:'w509884215',field:'w341330789',name:'Estádio Paulo Salvo Filho',square:'Praça Antônio Gabriel Diniz Júnior',side:1,trim:0xb32728},
    {id:'w509884216',field:'w130159493',name:'Estádio Amin Tanure',square:'Jardim América',side:-1,trim:0x323635},
    {id:'w510224877',field:null,name:'Estádio Municipal Othon Lynch Bezerra de Mello',square:'Curvelo · Minas Gerais',side:1,trim:0x285877}
  ].map(lot=>{
    const corners=atlas.plots.find(([id])=>id===(lot.field??lot.id))![2].slice(0,4)
    const span=(i:number)=>Math.hypot(corners[i][0]-corners[i+1][0],corners[i][1]-corners[i+1][1])/100
    if(span(0)>span(1))corners.push(corners.shift()!)
    const [[x,z],[u,v]]=corners
    const frame=frontage([x/100,z/100],[u/100,v/100],-span(1)/2)
    const w=Math.min(70,span(0)-2),d=Math.min(105,span(1)-3)
    const edge=-lot.side*w/2
    const view={
      name:lot.name,square:lot.square,at:frame.world(0,0),entry:frame.world(edge,0),
      spawn:frame.world(edge-lot.side*4,18),look:frame.world(0,-12),pitch:.032
    }
    const stand=frame.world(lot.side*(w/2+8.7),0)
    return {...lot,frame,w,d,view,stand}
  })
}

// Sample the mapped rows at regular intervals, independent of streamed
// terrain cells. The source line does not locate individual trunks.
export function rowTrees(atlas:Streets){
  const trees:Pair[]=[]
  for(const line of atlas.treeRows){
    let at=.5
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i]
      const len=Math.hypot(u-x,v-z)/100
      for(;at<len;at+=9)trees.push([(x+(u-x)*at/len)/100,(z+(v-z)*at/len)/100])
      at-=len
    }
  }
  return trees
}

export function localSights(atlas:Streets):(Viewpoint & {at:Pair,square:string})[]{
  return [
    {name:'Coreto da Praça Tiradentes',square:'Praça Tiradentes',at:coretoCentre,look:coretoCentre,entry:[coretoCentre[0],coretoCentre[1]-5],spawn:[169.6,-214.4],pitch:.083},
    {name:'Fonte Luminosa · Leque',square:'Praça Benedito Valadares',at:fountainCentre,look:fountainCentre,entry:[48,fountainCentre[1]],spawn:[53,-4.8],pitch:.018},
    {name:'Biblioteca Pública Infantil',square:'Praça Central do Brasil',at:stationFrame.world(28.57,0),entry:stationFrame.world(28.57,9),spawn:[4,361],pitch:.096},
    {name:archiveName,square:'Avenida Integração, 50',at:archiveCentre,look:[3,477],entry:[-3.5,481],spawn:[-11.4,490.7],pitch:.067},
    {name:'Praça de Esportes',square:'Centro Esportivo Paulo Dayrell',at:sportsCentre,entry:[64,642],spawn:[39,639],pitch:.075},
    {name:'Ginásio Coberto',square:'Praça de Esportes',at:gymCentre,entry:[68,663.5],spawn:[49,663],pitch:.139},
    ...neighbours.map(lot=>{
      const {name,entry}=lotFront(atlas,lot)
      const square=lot.id==='w491352729'?'Praça Tancredo Neves':'Avenida Antônio Olinto'
      return {name,square,entry,at:[lot.bounds[0],lot.bounds[1]] as Pair,spawn:lot.spawn,pitch:lot.pitch}
    }),
    ...stadiums(atlas).map(lot=>lot.view)
  ]
}

// Along the east curb of Avenida Dom Pedro II. Leave the opening opposite
// the cinema's doors clear. The same axes also place the collision boxes.
export const parkingSpots=[
  {at:[-8,418] as Pair,yaw:Math.PI,id:1},
  ...[-21.5,-16.5,-1.5,3.5].map((z,i)=>({
    at:[97.09-(z+9)*.0726+5.07,z] as Pair,yaw:Math.PI-.0725,id:[4,0,2,5][i]
  }))
]
export const busBays=[
  {at:[242.75,653.34] as Pair,yaw:1.7025},
  {at:[269,605.9] as Pair,yaw:.14},
  {at:[281,608.4] as Pair,yaw:.34}
]
