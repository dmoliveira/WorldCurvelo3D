import {streets, places, seen, type Pair} from './places'

export async function drawMap(canvas:HTMLCanvasElement, player:Pair | undefined, visit:(i:number)=>void) {
  const atlas = await streets()
  if (!canvas.isConnected) return
  const box=canvas.getBoundingClientRect(), dpr=2
  const w=canvas.width=box.width*dpr, h=canvas.height=box.height*dpr
  const ctx=canvas.getContext('2d')!
  let left=-95,right=270,top=-850,bottom=550
  if (player) {
    left=Math.min(left,player[0]-80);right=Math.max(right,player[0]+80)
    top=Math.min(top,player[1]-80);bottom=Math.max(bottom,player[1]+80)
  }
  const scale=Math.min(w/(right-left),h/(bottom-top))
  const x=(u:number)=> w/2 + (u-(left+right)/2)*scale
  const z=(v:number)=> h/2 + (v-(top+bottom)/2)*scale
  ctx.lineJoin='round';ctx.lineCap='round'
  function path(points:Pair[], color:string, width:number) {
    ctx.beginPath()
    for (const [u,v] of points) ctx.lineTo(x(u/100),z(v/100))
    if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
    else {ctx.fillStyle=color;ctx.fill()}
  }
  for (const [wet,polygon] of atlas.parks) path(polygon,wet?'#386072':'#345c40',0)
  for (const [width,line] of atlas.roads) path(line,'#547064',Math.max(1,width*scale*.65))
  path(atlas.route,'#ebbd6e',4)
  const pins = places.map(({entry:[u,v]},i) => {
    const px=x(u),py=z(v), offset=([1,-1,1,-1,1,1][i])*42
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+offset,py)
    ctx.strokeStyle='#ffdc98';ctx.lineWidth=2;ctx.stroke()
    ctx.beginPath();ctx.arc(px+offset,py,21,0,Math.PI*2)
    ctx.fillStyle=seen.includes(i)?'#c2e5b1':'#f5ce88';ctx.fill()
    ctx.font='bold 24px sans-serif';ctx.textAlign='center'
    ctx.fillStyle='#1b2a26';ctx.fillText(`${i+1}`,px+offset,py+8)
    return [px+offset,py]
  })
  if(player) {
    ctx.beginPath();ctx.arc(x(player[0]),z(player[1]),10,0,Math.PI*2)
    ctx.fillStyle='#fdf6ee';ctx.fill();ctx.strokeStyle='#0d534b';ctx.lineWidth=4;ctx.stroke()
  }
  canvas.onclick=e=>{
    const i=pins.findIndex(([px,py])=>Math.hypot(e.offsetX*dpr-px,e.offsetY*dpr-py)<32)
    if(i>=0)visit(i)
  }
}
