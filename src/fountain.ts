import * as T from 'three'
import {Batch,pi,random,type Materials,type Walls} from './kit'
import {fountainCentre} from './placement'
import type {Streets} from './places'

// Praça Benedito Valadares, w550181555. Only the plan of the basin is
// mapped; the coping, nozzles, water choreography and light colours are inferred.
export function fountain(root:T.Group,atlas:Streets,m:Materials,walls:Walls){
  const ring=atlas.plots.find(([id])=>id==='w550181555')![2]
  const [cx,cz]=fountainCentre
  const edge=ring.slice(0,-1).map(([x,z])=>new T.Vector2(x/100-cx,cz-z/100))
  const b=new Batch()
  for(let i=0;i<edge.length;i++){
    const a=edge[i],c=edge[(i+1)%edge.length]
    const x=(a.x+c.x)/2,z=-(a.y+c.y)/2,width=a.distanceTo(c),yaw=Math.atan2(c.y-a.y,c.x-a.x)
    const side=b.at(x,0,z,yaw)
    side.add('wall',0xc1b79f,0,.19,0,width+.09,.55,.43)
    side.box(0xf1dfbd,0,.47,0,width+.16,.12,.61)
    walls.add(cx+x,cz+z,width,.56,yaw)
  }
  const water=m.water.clone()
  water.color.set(0x408488)
  water.emissive.set(0x1facb3)
  const pool=new T.Mesh(new T.ShapeGeometry(new T.Shape(edge)).rotateX(-pi/2),water)
  pool.position.y=.35
  pool.receiveShadow=true
  root.add(pool)

  // One draw for all drops. Each vertex stores its angle, radius and
  // flight phase. Advancing a single uniform keeps the jets in sync.
  const rng=random(550181555),drops=[]
  for(const [radius,count] of [[.23,7],[4.9,16]]){
    for(let j=0;j<count;j++){
      const a=j*2*pi/count
      b.add('brass',0x725d46,radius*Math.cos(a),.36,radius*Math.sin(a),.17,.18,.17)
      for(let k=0;k<160;k++)drops.push(a+(rng()-.5)*.032,radius,k/160)
    }
  }
  root.add(b.build(m))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(drops,3))
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),8)
  const uniforms={time:{value:0},night:{value:0}}
  const mist=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`uniform float time, night;
      varying vec4 tint;
      void main(){
        float a=position.x;
        float inner=1.-step(1.,position.y);
        float t=fract(position.z+time*mix(.78,.53,inner));
        float jitter=fract(sin(position.z*534.24+a)*357.1)-.5;
        float height=mix(1.7,3.9,inner)+.37*sin(time*1.65+2.*a)+jitter*.28;
        float r=position.y+t*(mix(-3.45,.96,inner)+jitter*.43);
        vec3 p=vec3(cos(a)*r,.41+4.*height*t*(1.-t),sin(a)*r);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((43.+t*29.)/max(1.,-eye.z),1.,9.);
        vec3 light=mix(vec3(.10,.74,1.),vec3(.98,.62,.94),.5+.5*cos(a+time*.64));
        tint=vec4(mix(vec3(.75,.91,.96),light,night),(.56-.34*t)*smoothstep(0.,30.,116.+eye.z));
      }`,
    fragmentShader:`varying vec4 tint;
      void main(){
        gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.17,.5,length(gl_PointCoord-.5))));
        #include <colorspace_fragment>
      }`
  })
  const jets=new T.Points(geo,mist)
  root.add(jets)
  return (dt:number,night:number,present:boolean)=>{
    jets.visible=present
    uniforms.time.value+=dt
    uniforms.night.value=night
    water.emissiveIntensity=present?night*.68:0
  }
}
