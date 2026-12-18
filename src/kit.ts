import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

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
    const [map,normalMap]=await Promise.all([load(name+'_base'),load(name+'_normal',false)])
    map.repeat.setScalar(1/scale);normalMap.repeat.copy(map.repeat)
    return new T.MeshStandardMaterial({map,normalMap,roughness:.87})
  }
  const [stone,plaster,tile,paving,tar,leaves,flowers,sky]=await Promise.all([
    surface('stone',3.6),surface('reboco',2),surface('telha',2),
    surface('piso',2),surface('asfalto',3),load('leaves'),load('ipe'),load('sky'),
  ])
  sky.mapping=T.EquirectangularReflectionMapping
  // Scale tiled material UVs by the dimensions of each instanced wall or roof.
  for(const mat of [plaster,tile]) {
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 uvScale = abs(normal.y)>.5 ? size.xz : (abs(normal.x)>.5 ? size.zy : size.xy);
        vMapUv *= uvScale;
        vNormalMapUv *= uvScale;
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
  const types={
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
  return {types,stone,paving,sky,tar,lamp,glass}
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
  sheet.width=1024;sheet.height=Math.round(1024*h/w)
  const ctx=sheet.getContext('2d')!
  ctx.fillStyle=bg;ctx.fillRect(0,0,1024,sheet.height)
  ctx.fillStyle=ctx.strokeStyle=ink
  ctx.lineWidth=4;ctx.strokeRect(10,10,1004,sheet.height-20)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font=`bold ${sheet.height*.64}px Georgia`
  ctx.fillText(text,512,sheet.height*.55,950)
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
