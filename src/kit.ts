import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {coachwork} from './motor'

export const pi=Math.PI
export const clamp=T.MathUtils.clamp
export type Color=string|number|T.Color
export function random(seed:number) {
  let s=seed|0
  return ()=> ((s=Math.imul(s,1664525)+1013904223)>>>0)/4294967296
}
export async function materials() {
  const loader=new T.TextureLoader()
  async function load(name:string,color=true) {
    const map=await loader.loadAsync(`./materials/${name}.webp`)
    if(color) map.colorSpace=T.SRGBColorSpace
    map.anisotropy=6
    map.wrapS=map.wrapT=T.RepeatWrapping
    return map
  }
  async function surface(name:string,scale:number) {
    const [map,normalMap,orm]=await Promise.all([
      load(name==='asfalto'?'rua':name+'_base'),load(name+'_normal',false),
      name==='stone'?null:load(name+'_orm',false)
    ])
    for(const texture of [map,normalMap,orm])texture?.repeat.setScalar(1/scale)
    return new T.MeshStandardMaterial({map,normalMap,aoMap:orm,roughnessMap:orm,roughness:orm?1:.87})
  }
  const [stone,plaster,tile,paving,tar,leaves,flowers,sky,homes,shops,brick,soil,turf]=await Promise.all([
    surface('stone',3.6),surface('reboco',2),surface('telha',2),
    surface('piso',2),surface('asfalto',4),load('leaves'),load('ipe'),load('sky'),load('casas'),load('lojas'),
    surface('tijolo',1.6),surface('terra',3),load('grama')
  ])
  turf.repeat.setScalar(.25)
  const grass=new T.MeshStandardMaterial({map:turf,roughness:1})
  const water=new T.MeshStandardMaterial({color:0x356468,roughness:.21,metalness:.34})
  const pool=new T.MeshStandardMaterial({color:0x249dad,roughness:.29,metalness:.13})
  plaster.normalScale.setScalar(.46)
  tar.normalScale.setScalar(.38)
  tar.color.set(0xc6c7cb)
  sky.mapping=T.EquirectangularReflectionMapping
  // Scale tiled material UVs by the dimensions of each instanced wall or roof.
  for(const mat of [plaster,tile,brick]) {
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 uvScale = abs(normal.y)>.5 ? size.xz : (abs(normal.x)>.5 ? size.zy : size.xy);
        vMapUv *= uvScale;
        vNormalMapUv *= uvScale;
        vAoMapUv *= uvScale;
        vRoughnessMapUv *= uvScale;
      `)
    }
  }
  const foliage=(map:T.Texture)=>new T.MeshLambertMaterial({map,alphaTest:.52,side:T.DoubleSide})
  const flat=new T.MeshStandardMaterial({roughness:.79})
  const glass=new T.MeshStandardMaterial({color:0x99c1d5,metalness:.5,roughness:.18})
  const metal=new T.MeshStandardMaterial({metalness:.64,roughness:.32})
  const lamp=new T.MeshStandardMaterial({emissive:0xffc478,emissiveIntensity:.35})
  const shape=new T.Shape()
  shape.moveTo(-.5,-.5);shape.lineTo(.5,-.5);shape.lineTo(0,.5);shape.closePath()
  const gable=new T.ExtrudeGeometry(shape,{bevelEnabled:false,depth:1}).translate(0,0,-.5)
  const cube=new T.BoxGeometry(), quad=new T.PlaneGeometry()
  const frontages=[homes,shops].map(map=>new T.MeshStandardMaterial({map,roughness:.75,emissiveMap:map,emissive:0xffcf8f,emissiveIntensity:0}))
  function panel(i:number,shop=false) {
    const geo=quad.clone(),uv=geo.getAttribute('uv')
    for(let j=0;j<uv.count;j++)uv.setXY(j,(i%2)*.5+.006+uv.getX(j)*.488,i<2?.506+uv.getY(j)*.489:.006+uv.getY(j)*.488)
    return [geo,frontages[shop?1:0]] as const
  }
  const types={
    ...coachwork(),
    brick:[cube,brick],
    house0:panel(0),house1:panel(1),house2:panel(2),house3:panel(3),
    shop0:panel(0,true),shop1:panel(1,true),shop2:panel(2,true),shop3:panel(3,true),
    box:[cube,flat],body:[new RoundedBoxGeometry(1,1,1,2,.18),new T.MeshStandardMaterial({roughness:.28,metalness:.28})],
    wall:[cube,plaster],roof:[cube,tile],glass:[cube,glass],brass:[cube,metal],light:[cube,lamp],
    gable:[gable,flat],plane:[quad,flat],ball:[new T.SphereGeometry(.5,12,9),flat],
    post:[new T.CylinderGeometry(.5,.5,1,12),flat],spire:[new T.ConeGeometry(.5,1,8),flat],
    blade:[new T.OctahedronGeometry(.5),flat],
    trunk:[new T.CylinderGeometry(.29,.5,1,9),flat],
    disk:[new T.CircleGeometry(.5,32),flat],ring:[new T.TorusGeometry(.46,.04,8,32),flat],
    arch:[new T.TorusGeometry(.46,.04,6,24,pi),flat],
    leaf:[quad,foliage(leaves)],ipe:[quad,foliage(flowers)]
  } as const
  const roof=tile.clone()
  roof.side=T.DoubleSide
  return {types,stone,paving,sky,tar,lamp,glass,frontages,roof,grass,water,pool,soil}
}
export type Materials=Awaited<ReturnType<typeof materials>>
export type Part=keyof Materials['types']
interface Instance { matrix:T.Matrix4; color:Color }
const pose=new T.Object3D()
/** Work in local metres. Collapse like parts into a single draw per material. */
export class Batch {
  parts=new Map<Part,Instance[]>()
  transform=new T.Matrix4()
  at(x:number,y:number,z:number,ry=0) {
    const group=new Batch()
    group.parts=this.parts
    group.transform.makeRotationY(ry).setPosition(x,y,z).premultiply(this.transform)
    return group
  }
  add(part:Part,color:Color,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rz=0,rx=0) {
    pose.position.set(x,y,z)
    pose.rotation.set(rx,ry,rz,'YXZ')
    pose.scale.set(w,h,d)
    pose.updateMatrix()
    if(!this.parts.has(part))this.parts.set(part,[])
    this.parts.get(part)!.push({matrix:pose.matrix.clone().premultiply(this.transform),color})
  }
  box(color:Color,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rz=0,rx=0){
    this.add('box',color,x,y,z,w,h,d,ry,rz,rx)
  }
  build(m:Materials) {
    const root=new T.Group()
    for(const [type,items] of this.parts) {
      const [geo,mat]=m.types[type]
      const mesh=new T.InstancedMesh(geo,mat,items.length)
      items.forEach(({matrix,color},i)=>{
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))
      })
      mesh.castShadow=type!=='disk'&&type!=='plane'
      mesh.receiveShadow=true
      mesh.name=type
      root.add(mesh)
    }
    return root
  }
}

export function sign(parent:T.Object3D,text:string,x:number,y:number,z:number,w:number,h:number,angle=0,ink='#2e302a',bg='#f8dfac') {
  const sheet=document.createElement('canvas')
  // Individual letters of the cinema sign need much smaller textures than
  // full-width banners. Keep the same drawing coordinates for both.
  sheet.width=w<1?192:w<2?384:1024
  sheet.height=Math.round(sheet.width*h/w)
  const ctx=sheet.getContext('2d')!
  const height=1024*h/w
  ctx.scale(sheet.width/1024,sheet.height/height)
  ctx.fillStyle=bg;ctx.fillRect(0,0,1024,height)
  ctx.fillStyle=ctx.strokeStyle=ink
  ctx.lineWidth=4;ctx.strokeRect(10,10,1004,height-20)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font=`bold ${height*.64}px Georgia`
  ctx.fillText(text,512,height*.55,950)
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  obj.rotation.y=angle;obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}

export class Walls {
  items:{x:number;z:number;w:number;d:number;c:number;s:number}[]=[]
  add(x:number,z:number,w:number,d:number,angle=0) {
    this.items.push({x,z,w:w/2+.32,d:d/2+.32,c:Math.cos(angle),s:Math.sin(angle)})
  }
  blocked(x:number,z:number) {
    for(const a of this.items) {
      const dx=x-a.x,dz=z-a.z
      if(Math.abs(dx*a.c-dz*a.s)<a.w && Math.abs(dx*a.s+dz*a.c)<a.d)return true
    }
    return false
  }
}
