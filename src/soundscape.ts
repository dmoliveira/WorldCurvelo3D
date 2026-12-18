import {prefs} from './places'

/** Procedural street layer; the HTML music element has the same user controls. */
export class Soundscape {
  context?:AudioContext
  master?:GainNode
  motor?:GainNode
  weather?:GainNode
  noise?:AudioBuffer
  nextBird=0
  nextFoot=0
  set(active:boolean) {
    if(!this.context&&active) {
      const ac=this.context=new AudioContext()
      const bus=this.master=ac.createGain()
      bus.gain.value=0;bus.connect(ac.destination)
      const buffer=this.noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
      const samples=buffer.getChannelData(0)
      for(let n=0;n<samples.length;n++)samples[n]=Math.random()*2-1
      const noise=ac.createBufferSource()
      noise.buffer=buffer;noise.loop=true
      const wind=ac.createBiquadFilter()
      wind.frequency.value=2200
      this.weather=ac.createGain();this.weather.gain.value=0
      noise.connect(wind).connect(this.weather).connect(bus);noise.start()
      this.motor=ac.createGain();this.motor.gain.value=0
      for(const hz of [62,93,125]){
        const osc=ac.createOscillator()
        osc.frequency.value=hz;osc.type='triangle';osc.connect(this.motor);osc.start()
      }
      this.motor.connect(bus)
    }
    const ac=this.context
    if(!ac)return
    this.master!.gain.setTargetAtTime(active?prefs.volume:0,ac.currentTime,.025)
    if(active&&ac.state==='suspended')ac.resume().catch(()=>{})
  }
  tone(hz:number,end:number,duration:number,level:number,delay=0) {
    const ac=this.context
    if(!ac)return
    const t=ac.currentTime+delay
    const osc=ac.createOscillator(),envelope=ac.createGain()
    osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration)
    envelope.gain.setValueAtTime(.0001,t)
    envelope.gain.linearRampToValueAtTime(level,t+.013)
    envelope.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(envelope).connect(this.master!)
    osc.start(t);osc.stop(t+duration)
  }
  bell(){
    for(const [hz,gain] of [[392,.2],[784,.06],[1179,.035],[1632,.014]])this.tone(hz,hz,3.1,gain)
  }
  update(traffic:number,indoors:boolean,stride:number,walking:boolean) {
    const ac=this.context
    if(!ac)return
    const now=ac.currentTime
    this.motor!.gain.setTargetAtTime(traffic*(indoors?.015:.105),now,.23)
    this.weather!.gain.setTargetAtTime((prefs.weather==='Chuva'?.32:.023)*(indoors?.19:1),now,.3)
    if(now>this.nextBird&&!indoors&&prefs.time!=='Noite'){
      const hz=1700+Math.random()*740
      this.tone(hz,hz*1.57,.23,.059)
      this.tone(hz*1.16,hz*.83,.19,.03,.18)
      this.nextBird=now+3+Math.random()*6
    }
    if(walking&&stride>=this.nextFoot){
      const foot=ac.createBufferSource(),filter=ac.createBiquadFilter(),amp=ac.createGain()
      foot.buffer=this.noise!;filter.frequency.value=480+Math.random()*280
      amp.gain.setValueAtTime(.37,now);amp.gain.exponentialRampToValueAtTime(.001,now+.145)
      foot.connect(filter).connect(amp).connect(this.master!)
      foot.start(now,Math.random());foot.stop(now+.15)
      this.nextFoot=stride+pi
    }
  }
}
const pi=Math.PI
