// Development-only geometry check. Use Vite rather than the minified build.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.argv[2]||'http://127.0.0.1:5173/'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:900,height:600}})
  await p.route('**/src/game.ts*',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:await response.text()+`
      const travel=Game.prototype.travel
      Game.prototype.travel=function(i){ window.testGame=this;travel.call(this,i) }`})
  })
  await p.goto(base)
  await p.locator('#play').waitFor()
  assert.match(await p.title(),/Curvelo/)
  await p.locator('#play').click()
  await p.waitForSelector('#world')
  const results=await p.evaluate(async()=>{
    const g=window.testGame
    g.pause()
    const {route}=g.city.atlas
    const {places}=await import('/src/places.ts')
    const {stationFrame,cinemaFrame}=await import('/src/placement.ts')
    const blocked=(x,z)=>g.walls.blocked(x,z)||g.city.walls.blocked(x,z)||(g.era==='1963'&&g.sites.coaches.blocked(x,z))
    function scan(){
      let metres=0,previous=0,maxStep=0,samples=0
      const obstacles=[]
      for(let i=1;i<route.length;i++){
        const [x,z]=route[i-1],[u,v]=route[i]
        const len=Math.hypot(x-u,z-v)/100,n=Math.ceil(len*2)
        for(let k=0;k<n;k++){
          const a=(x+(u-x)*k/n)/100,b=(z+(v-z)*k/n)/100
          g.city.update(a,b)
          const height=g.city.ground(a,b)
          if(samples>0)maxStep=Math.max(maxStep,Math.abs(previous-height))
          samples++;previous=height
          if(blocked(a,b)){
            obstacles.push([Math.round(a),Math.round(b)])
          }
        }
        metres+=len
      }
      const views=[...places,...g.sights]
      for(const {name,entry,spawn} of views){
        g.city.update(...spawn)
        if(blocked(...spawn))obstacles.push([name,'spawn'])
        if(blocked(...entry))obstacles.push([name,'entrance'])
      }
      // Crossing the gallery, entering the cinema and leaving the train
      // platform must remain possible after reorienting these buildings.
      for(const [frame,from,to] of [[stationFrame,29,-13],[cinemaFrame,25,-5]]){
        g.city.update(...frame.world(0,from))
        for(let z=from;z>=to;z-=.25){
          const at=frame.world(0,z)
          if(blocked(...at))obstacles.push(['passage',...at])
        }
      }
      return {era:g.era,metres,samples,maxStep,viewpoints:views.length,obstacles}
    }
    const modern=scan()
    g.position=stationFrame.world(15,-11)
    g.city.update(...g.position)
    g.switchEra()
    if(blocked(...g.position))throw new Error('Player trapped inside the train on era switch')
    route.reverse()
    const past=scan()
    g.position=[-8,503]
    g.city.update(...g.position)
    g.switchEra()
    if(blocked(...g.position))throw new Error('Player trapped inside the fitness station on return to Hoje')
    return [modern,past]
  })
  for(const result of results) {
    console.log(result)
    assert(Math.abs(result.metres-1484)<14.84)
    assert(result.maxStep<.18)
    assert.equal(result.viewpoints,18)
    assert.deepEqual(result.obstacles,[])
  }
} finally {
  await browser.close()
}
