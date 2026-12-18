import * as T from 'three'
import {getMoonIllumination,getMoonPosition,getPosition} from 'suncalc'
import {prefs} from './places'

const lat=-18.755,lon=-44.43
const hours:Record<string,number>={'Manhã':8,'Meio-dia':12,'Tarde':16,'Noite':20}
const clock=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})
const rad=Math.PI/180
function direction({azimuth,altitude}:{azimuth:number,altitude:number}) {
  const a=azimuth*rad,h=altitude*rad
  return new T.Vector3(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h))
}

/** Presets compare both eras at the same instant. Live time uses the UTC
 * instant directly; only the clock face needs a local time-zone conversion. */
export function lighting(now:Date) {
  const live=prefs.time==='Hora de Curvelo'
  const date=new Date(now)
  if(!live){
    // Curvelo civil time in the current calendar, UTC−3.
    date.setUTCHours(date.getUTCHours()-3)
    date.setUTCHours(hours[prefs.time]+3,0,0,0)
  }
  const solar=getPosition(date,lat,lon)
  const moon=getMoonPosition(date,lat,lon)
  const day=T.MathUtils.smoothstep(solar.altitude,-7,7)
  const sun=direction(solar),lunar=direction(moon)
  const high=T.MathUtils.smoothstep(solar.altitude,1,48)
  const moonlight=moon.altitude>0?getMoonIllumination(date).fraction:0
  const warm=new T.Color(0xffa26a).lerp(new T.Color(0xfff3d9),high)
  const sunColor=new T.Color(0x98bcff).lerp(warm,day)
  const key=solar.altitude>0?sun.clone():lunar.clone()
  key.y=Math.max(.085,key.y);key.normalize()
  return {live,time:clock.format(date),day,high,key,moonlight,sun,lunar,sunColor}
}

export function skyDome(texture:T.Texture) {
  const uniforms={
    sky:{value:texture},solar:{value:new T.Vector3()},moon:{value:new T.Vector3()},
    daylight:{value:1},rain:{value:0},high:{value:1},litMoon:{value:0}
  }
  const material=new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){
        ray = position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader:`varying vec3 ray;
      uniform sampler2D sky;
      uniform vec3 solar,moon;
      uniform float daylight,high,rain,litMoon;
      void main(){
        vec3 v=normalize(ray);
        float a=atan(v.z,v.x)-atan(solar.z,solar.x);
        vec2 uv=vec2(fract(a/6.2831853+.247),.5+asin(max(-.028,v.y))/.3e1);
        vec3 clouds=texture2D(sky,uv).rgb;
        float r=dot(v,solar);
        float sunDistance=length(v-solar);
        vec3 warm=mix(vec3(1.35,.72,.38),vec3(1.12,1.,.93),high);
        vec3 afternoon=clouds*mix(warm,vec3(1.),smoothstep(.06,.55,v.y));
        afternoon+=warm*(.47*pow(max(0.,r),16.)+.037/max(.006,sunDistance));
        afternoon+=warm*6.*(1.-smoothstep(.007,.011,sunDistance));
        vec3 night=clouds*.023+vec3(.003,.008,.025);
        float m=length(v-moon);
        night+=vec3(.6,.75,1.)*litMoon*(.003/max(.006,m)+2.*(1.-smoothstep(.009,.012,m)));
        vec3 color=mix(night,afternoon,daylight);
        color=mix(color,vec3(.53,.59,.65)*(.08+daylight*.78)*(.85+.32*clouds.g),rain*.89);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const dome=new T.Mesh(new T.SphereGeometry(345,40,24),material)
  dome.renderOrder=-100
  dome.frustumCulled=false
  return dome
}
