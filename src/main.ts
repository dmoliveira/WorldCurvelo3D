import './style.css'
import {ArrowUp, Check, ChevronLeft, ChevronRight,Clock3, createElement, Footprints, Gamepad2,History,Navigation2,
  Map, MapPin, Maximize, Minimize, Pause, Play, Settings, Volume2, VolumeX, X,
  LocateFixed,Minus,Plus,Route,Search} from 'lucide'
import {places,covers,prefs,seen,inventory,plan,streets,type Viewpoint} from './places'
import {drawMap,mapPanel} from './map'
import type {Game} from './game'
import {version} from '../package.json'

const $ = <T extends HTMLElement=HTMLElement>(selector:string) => document.querySelector<T>(selector)!
const home=$('#home'), hud=$('#hud'), canvas=$<HTMLCanvasElement>('#world')
const panel=$('#panel'), dialog=$<HTMLDialogElement>('dialog')
const icons={ArrowUp,Check,ChevronLeft,ChevronRight,Clock3,Footprints,Gamepad2,History,Navigation2,Map,MapPin,Maximize,Pause,Play,Settings,X,LocateFixed,Minus,Plus,Route,Search}
let disposeMap:(()=>void)|undefined
function dismiss(){
  // A dialog's native close event may arrive after the next map has opened.
  disposeMap?.()
  disposeMap=undefined
  dialog.close()
}
function renderIcons() {
  document.querySelectorAll<HTMLElement>('i[data-i]').forEach(el=>{
    el.replaceWith(createElement(icons[el.dataset.i as keyof typeof icons],{'aria-hidden':'true'}))
  })
}
renderIcons()
$('#version').textContent=`v${version}`
let cover=0, playing=false, busy=false, game:Game | undefined
const images=document.querySelectorAll('#covers img')
function switchCover(dir:number) {
  cover=(cover+dir+covers.length)%covers.length
  images.forEach((el,i)=>el.classList.toggle('shown',i===cover))
  $('#current span').textContent=places[covers[cover]].name
}
$('#prev').onclick=()=>switchCover(-1)
$('#next').onclick=()=>switchCover(1)
$('#current').onclick=$('#play').onclick=()=>start(covers[cover])
for(let i=0;i<34;i++){
  const b=document.createElement('b')
  b.style.cssText=`left:${Math.random()*94}%;top:${Math.random()*90+10}%;animation-duration:${7+Math.random()*12}s;animation-delay:-${20*Math.random()}s;scale:${.4+Math.random()*.7}`
  $('#dust').append(b)
}
const music=new Audio()
music.src='./audio/praca.mp3'
music.preload='none'
music.loop=true
let muted=localStorage.getItem('curvelo-muted')==='yes'
function updateSound() {
  music.volume=prefs.volume
  const audible=!muted&&prefs.volume>0
  const label=audible?'Desativar som':'Ativar som'
  $('#sound').replaceChildren(createElement(audible?Volume2:VolumeX))
  $('#sound').setAttribute('aria-label',label)
  $('#sound').title=label
  game?.sound(audible)
}
function unlock() {
  if(!muted && music.paused) music.play().catch(()=>{})
}
updateSound()
document.addEventListener('pointerdown',unlock,{once:true})
$('#sound').onclick=()=>{
  if(prefs.volume===0){prefs.volume=.38;muted=false}
  else muted=!muted
  localStorage.setItem('curvelo-muted',muted?'yes':'no')
  updateSound()
  if(muted) music.pause()
  else unlock()
}
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=()=>document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
document.onfullscreenchange=()=>{
  $('#full').replaceChildren(createElement(document.fullscreenElement?Minimize:Maximize))
  $('#full').title=document.fullscreenElement?'Sair da tela cheia':'Tela cheia'
  $('#full').setAttribute('aria-label',$('#full').title)
}
function mode(inGame:boolean) {
  playing=inGame
  document.body.classList.toggle('playing',inGame)
  home.hidden=inGame;canvas.hidden=hud.hidden=!inGame
}
async function start(index:number|Viewpoint) {
  if(busy)return
  busy=true
  dismiss()
  $('#loading').hidden=false
  unlock()
  try {
    if(!game) {
      const {Game}=await import('./game')
      game=await Game.create(canvas,open,discover)
    }
    mode(true)
    updateSound()
    game.travel(index)
    game.resume()
  } catch(error) {
    console.error(error)
    mode(false)
    show('Não foi possível abrir a cidade','<p>Confira a conexão e o suporte a WebGL 2 do navegador.</p><button class="gold" id="reload">Recarregar</button>')
    $('#reload').onclick=()=>location.reload()
  } finally {
    busy=false
    $('#loading').hidden=true
  }
}
function show(title:string, content:string, wide=false) {
  game?.pause()
  dialog.classList.toggle('wide',wide)
  panel.innerHTML=`<h2 id="heading">${title}</h2>${content}`
  dialog.setAttribute('aria-labelledby','heading')
  renderIcons()
  if(!dialog.open) dialog.showModal()
  dialog.scrollTop=0
}
function close() {
  dismiss()
  if(playing) game?.resume()
}
$('.close').onclick=close
dialog.oncancel=e=>{e.preventDefault();close()}
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) close()
}
function discover(i:number) {
  if(!seen.includes(i)){
    seen.push(i)
    localStorage.setItem('curvelo-places',JSON.stringify(seen))
  }
  const p=places[i]
  const coverIndex=covers.indexOf(i)
  const next=i===5?0:i+1
  const passages=prefs.english?[p.todayEn,p.en]:[p.today,p.pt]
  if(prefs.era==='1963')passages.reverse()
  show(p.name,`<small>${p.square} · ${seen.length} / 6</small>
    ${coverIndex<0?'':`<img class="postcard" src="${images[coverIndex].getAttribute('src')}" alt="Ilustração de ${p.name}">`}
    <p>${passages[0]}</p><p>${passages[1]}</p>
    <p class="fine">Documentado · <a href="${p.url}" target="_blank" rel="noopener">${p.source}</a><br>
    ${p.more?`<a href="${p.more}" target="_blank" rel="noopener">Saiba mais</a> · `:''}
    ${i===2?'Hipótese · Implantação e interior':'Estimado · Arquitetura e cores'}</p>
    <button class="gold" data-open="close">Continuar</button>
    <button class="waypoint" id="next-stop"><i data-i="Navigation2"></i>Guiar até ${places[next].name}</button>`)
  $('#next-stop').onclick=()=>{game?.guide(places[next]);close()}
}
function settings() {
  const row=(label:string,content:string)=>`<label class="row">${label}${content}</label>`
  const select=(key:keyof typeof prefs,options:string[])=>`<select id="${key}">${options.map(o=>`<option ${prefs[key]===o?'selected':''}>${o}</option>`).join('')}</select>`
  const range=(key:keyof typeof prefs,min=0,max=1)=>`<input id="${key}" type="range" min="${min}" max="${max}" value="${prefs[key]}" step=".01">`
  const check=(key:keyof typeof prefs)=>`<input id="${key}" type="checkbox" ${prefs[key]?'checked':''}>`
  show('Configurações',[
    row('Qualidade gráfica',select('quality',['Leve','Alta'])),
    row('Época',select('era',['Hoje','1963'])),
    row('Horário',select('time',['Hora de Curvelo','Manhã','Meio-dia','Tarde','Noite'])),
    row('Clima',select('weather',['Sol','Chuva'])),
    row('Volume',range('volume')),
    row('Sensibilidade',range('sensitivity',.25,2)),
    row('Balanço ao caminhar',check('bob')),
    row('Minimapa',check('minimap')),
    row('Textos históricos em inglês',check('english')),
    '<button class="gold" data-open="close">Concluído</button>',
    '<p style="text-align:center"><button class="link" data-open="about">Sobre e créditos</button></p>'
  ].join(''))
  panel.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input, select').forEach(input=>{
    input.oninput=()=>{
      const value=input instanceof HTMLSelectElement?input.value:input.type==='checkbox'?input.checked:input.valueAsNumber
      Object.assign(prefs,{[input.id]:value})
      localStorage.setItem('curvelo-prefs',JSON.stringify(prefs))
      if(input.id==='volume'){
        muted=false;localStorage.setItem('curvelo-muted','no')
        updateSound();unlock()
      }
    }
  })
}
function open(name:string) {
  if(busy)return
  switch(name) {
    case 'map': {
      show('Mapa da cidade',`<div class="map-layout">
        ${mapPanel}<div class="itinerary">
        <small>Centro · 1,48 km &nbsp; / &nbsp; ${seen.length} de 6 descobertos</small>
        <p>${playing?'Nome para viajar · Seta para guiar':'Escolha um lugar para ir até lá.'}</p>
        ${places.map((p,i)=>`<div class="map-stop"><button class="place"><b>${i+1}</b>${p.name}<i data-i="${seen.includes(i)?'Check':'ChevronRight'}"></i></button>
          ${playing?`<button class="navigate ${game?.destination===p?'selected':''}" aria-label="Guiar até ${p.name}" title="Marcar na bússola"><i data-i="Navigation2"></i></button>`:''}</div>`).join('')}
        <label class="more-places"><i data-i="MapPin"></i><select id="sights" aria-label="Outros lugares de Curvelo" disabled>
          <option value="">Outros lugares</option>
        </select></label>
        <p class="fine">Traçado atual · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></p></div></div>`,true)
      panel.querySelectorAll<HTMLButtonElement>('.place').forEach((b,i)=>b.onclick=()=>start(i))
      panel.querySelectorAll<HTMLButtonElement>('.navigate').forEach((b,i)=>b.onclick=()=>{game?.guide(places[i]);close()})
      const el=$<HTMLCanvasElement>('#map')
      drawMap(el,playing?game:undefined,start,p=>{game?.guide(p);close()})
        .then(dispose=>{if(dispose)disposeMap=dispose})
        .catch(error=>{console.error(error);el.parentElement!.textContent='Não foi possível carregar o mapa.'})
      break
    }
    case 'controls':show('Controles',`
      ${[['Caminhar','W A S D'],['Olhar ao redor','Mouse / setas'],['Correr','Shift'],['Sprint','R, Ctrl ou 2× Shift'],['Pular','Espaço'],['Interagir','E'],['Mapa e bússola','M'],['Hoje / 1963','T'],['Pausar','Esc / P']].map(([a,b])=>`<div class="row">${a}<kbd>${b}</kbd></div>`).join('')}
      <p class="fine">Clique na cena para capturar o mouse ou arraste para olhar. No celular, use o controle à esquerda, arraste à direita e toque nas pegadas para mudar de velocidade.</p>
      <button class="gold" data-open="close">Entendi</button>`);break
    case 'settings':settings();break
    case 'about':show('Curvelo',`<small>v${version} · Made by Diego Marinho</small>
      <p>Passeio pelo centro de Curvelo, Minas Gerais. A cidade é uma interpretação artística do traçado atual, com referências de 1963.</p>
      <p>Pesquisa: <a href="${inventory}" target="_blank">Inventário de Curvelo</a>, <a href="${plan}" target="_blank">Plano Diretor</a> e <a href="${places[2].url}" target="_blank">Curvelo Notícias</a>.</p>
      <p>Ruas: <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a> (ODbL). Edificações: Microsoft Global ML Building Footprints. Relevo: Mapzen / USGS.</p>
      <p>Arte de abertura: Codex. Música: “Volta à praça”, renderizada com FluidSynth.</p>
      <a class="source" href="https://github.com/dmoliveira/WorldCurvelo3D/blob/main/SOURCES.md" target="_blank">Fontes e licenças</a>`);break
    case 'pause':show('Jornada pausada',`<div class="choices">
      <button class="gold" data-open="close"><i data-i="Play"></i>Continuar</button>
      <button data-open="map">Mapa da cidade</button>
      <button data-open="controls">Controles</button>
      <button data-open="settings">Configurações</button>
      <button data-open="home">Menu principal</button></div>`);break
    case 'close':close();break
    case 'home':mode(false);close();break
  }
}
document.addEventListener('click',e=>{
  const button=(e.target as Element).closest<HTMLElement>('[data-open]')
  if(button)open(button.dataset.open!)
})
document.addEventListener('keydown',e=>{
  if(busy||e.repeat)return
  if(e.target instanceof HTMLInputElement&&e.target.type==='search')return
  if(dialog.open) {
    if(e.code==='KeyM'&&$('#map')) close()
    return
  }
  if(e.code==='KeyM') open('map')
  else if(!playing && (e.code==='ArrowLeft'||e.code==='ArrowRight'))switchCover(e.code==='ArrowLeft'?-1:1)
  else if(!playing && e.code==='Enter' && document.activeElement===document.body)start(covers[cover])
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(playing&&!dialog.open)open('pause')
    music.pause()
  } else unlock()
})
$('#play').onpointerenter=()=>{void streets().catch(()=>{})}
