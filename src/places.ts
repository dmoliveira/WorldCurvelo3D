import {basilicaFrame,cinemaFrame,matrizFrame,stationFrame} from './placement'
import {version} from '../package.json'

export type Pair = [number,number]
export type Streets = {
  roads: [number,Pair[],string|null,string,string|null,('oneway'|'roundabout')?][]
  parks: [boolean,Pair[]][]
  plots: [string,'grass'|'pitch'|'swimming_pool'|'fountain'|'parking'|'wood'|'stadium'|'fitness_station'|'playground',Pair[],string?][]
  treeRows: Pair[][]
  sites: [string,string,Pair[]][]
  points: [string,Pair,Pair][]
  waterways: Pair[][]
  tracks: Pair[][]
  route: Pair[]
}
export interface Waypoint {
  name: string
  entry: Pair
  road?: boolean
}
export interface Viewpoint extends Waypoint {
  spawn: Pair
  pitch: number
  look?: Pair
}
export interface Place extends Viewpoint {
  square: string
  pt: string
  en: string
  source: string
  url: string
  today: string
  todayEn:string
  more?:string
}
export const inventory = 'https://curvelo.mg.gov.br/wp-content/uploads/2026/11/Listagem-de-Bens-Tombados-e-Inventariados-Atualizacao-2026.pdf'
export const plan = 'https://curvelo.mg.gov.br/wp-content/uploads/2023/04/plano-diretor-P4.pdf'
export const places: Place[] = [
  {
    name:'Antiga Estação Ferroviária',square:'Praça Central do Brasil',spawn:stationFrame.world(-.86,30),entry:stationFrame.world(0,7.4),pitch:.09,
    pt:'O trem ligava Curvelo a outras cidades desde 1905. Em 1997, os trilhos deixaram o centro. Seis anos depois, a estação ganhou uma nova vida como espaço cultural.',
    en:'Trains connected Curvelo to other towns from 1905. The tracks left the centre in 1997. Six years later, the old station reopened as a cultural space.',
    source:'Estações Ferroviárias do Brasil · Curvelo',url:'https://www.estacoesferroviarias.com.br/efcb_mg_linhacentro/curvelo.htm',
    today:'Hoje, quem atravessa a antiga estação pode encontrar exposições em vez de trens. O Centro Cultural reúne o Museu da Cidade, a Biblioteca Infantil e uma sala para eventos.',
    todayEn:'The former railway station now houses the city museum, a children’s library and an events room. Look inside the gallery, then switch to 1963 to see the platform.',
    more:'https://igrguimaraesrosa.org.br/atrativocultural/centro-cultural-da-praca-da-estacao-curvelo',
  },
  {
    name:'Leque e Palco',square:'Praça Benedito Valadares',spawn:[71,-12],entry:[59.9,-20.7],pitch:.12,
    pt:'As dobras de concreto do Leque se abrem sobre o palco da Praça Benedito Valadares. Do outro lado da praça está o Cine Teatro Virgínia. O coreto da Praça Tiradentes é outra construção.',
    en:'Concrete folds fan out above the stage in Praça Benedito Valadares, opposite the Cine Teatro Virgínia. The bandstand in Praça Tiradentes is a separate structure.',
    source:'Inventário municipal · CP 05 e EAU 05',url:inventory+'#page=4',
    today:'Uma boa maneira de se orientar na praça é procurar dois números: o Virgínia fica no 118 e o Curvelo Clube, no 235. O inventário registra os dois vizinhos e o palco.',
    todayEn:'Two addresses help locate the square’s landmarks: the Virgínia at no. 118 and Curvelo Clube at no. 235. Both appear in the city inventory alongside the stage.',
  },
  {
    name:'Cine Teatro Virgínia',square:'Praça Benedito Valadares',spawn:cinemaFrame.world(-2,26),entry:cinemaFrame.world(0,1),pitch:.14,
    pt:'Em 1963, a inauguração do Virgínia reuniu uma multidão. A reportagem da época conta 950 lugares na plateia e 312 na galeria. As faixas horizontais da fachada aparecem na foto de abertura.',
    en:'A crowd gathered for the 1963 opening. The local paper reported 950 seats in the stalls and 312 in the gallery. The long horizontal fins are visible in the opening photograph.',
    source:'Curvelo Notícias · nº 17, p. 30–31',url:'https://archive.org/details/CurveloNotciasN.17-1963',
    today:'Repare nas lâminas que fazem sombra nas janelas e no letreiro vertical. Em dezembro de 2025, o conselho municipal aprovou o projeto de restauro do Virgínia. No jogo, a porta central dá acesso a uma interpretação da plateia.',
    todayEn:'Notice the sunshades across the windows and the vertical sign. In December 2025 the municipal heritage council approved a restoration plan for the Virgínia. In the game, the middle doors lead to an imagined auditorium.',
    more:'https://curvelo.mg.gov.br/wp-content/uploads/2025/12/ATA-171-2.pdf#page=17',
  },
  {
    name:'Prefeitura Municipal',square:'Avenida Dom Pedro II',spawn:[160,-273],entry:[144.6,-273],pitch:.18,
    pt:'A sede da Prefeitura fica na Avenida Dom Pedro II, 487. Já a Câmara Municipal ocupa outro endereço, na Rua Prefeito Irineu Moreira Gonzaga.',
    en:'City Hall is at 487 Avenida Dom Pedro II. The City Council is a different building on Rua Prefeito Irineu Moreira Gonzaga.',
    source:'Prefeitura de Curvelo',url:'https://curvelo.mg.gov.br/',
    today:'A avenida liga o centro cívico à região da Basílica. Perto daqui, o antigo Liceu, no nº 651, também faz parte do inventário de Curvelo.',
    todayEn:'The avenue links the civic centre with the basilica district. Nearby, the former Liceu at no. 651 is also in the city’s heritage inventory.',
    more:inventory,
  },
  {
    name:'Matriz de Santo Antônio',square:'Praça Tiradentes',spawn:[166.65,-241],entry:matrizFrame.world(0,22),pitch:.28,
    pt:'A Matriz de Santo Antônio fica na Praça Tiradentes. O acervo protegido inclui a igreja e o coreto da praça, registrados separadamente no inventário municipal.',
    en:'The parish church of Santo Antônio faces Praça Tiradentes. The municipal inventory lists the church and the square’s bandstand separately.',
    source:'Inventário municipal · EAU 01 e 25',url:inventory,
    today:'A Matriz foi benzida em 30 de maio de 1877, ainda sem os altares laterais. Entre as crianças batizadas aqui estavam a estilista Zuzu Angel e o escritor Lúcio Cardoso.',
    todayEn:'The church was blessed on 30 May 1877, before the side altars were installed. Fashion designer Zuzu Angel and writer Lúcio Cardoso were baptised here.',
    more:'https://igrguimaraesrosa.org.br/atrativocultural/matriz-de-santo-antonio-curvelo',
  },
  {
    name:'Basílica de São Geraldo',square:'Praça Voluntários da Pátria',spawn:[102,-693],entry:basilicaFrame.world(0,22.3),pitch:.25,
    pt:'Procure a rosácea acima da porta central e a terceira torre sobre a nave. A Oitava de São Geraldo, uma das celebrações que trazem romeiros a Curvelo, também faz parte do patrimônio da cidade.',
    en:'Look for the rose window above the central door and the third tower over the nave. The Oitava de São Geraldo, which brings pilgrims to Curvelo, is also part of the city’s heritage.',
    source:'Plano Diretor · P4, p. 252',url:plan+'#page=252',
    today:'Em 1906, uma pequena imagem de São Geraldo percorreu as ruas de Curvelo em procissão. A obra do santuário começou em março de 1912 e terminou seis anos depois.',
    todayEn:'In 1906, a small statue of São Geraldo was carried through Curvelo in a procession. Construction of the sanctuary began in March 1912 and finished six years later.',
    more:'https://arquidiamantina.org.br/paroquias/basilica-de-sao-geraldo',
  },
]
export const covers = [5,0,2]
export const distance = (a:Pair,b:Pair) => Math.hypot(a[0]-b[0],a[1]-b[1])
export const defaults = {
  quality: matchMedia('(pointer:coarse)').matches ? 'Leve' : 'Alta',
  time:'Tarde', weather:'Sol', era:'Hoje',bob:!matchMedia('(prefers-reduced-motion:reduce)').matches,
  sensitivity:1, volume:.38, english:false, minimap:true,
}
export type Preferences = typeof defaults
export const prefs = Object.assign({}, defaults, JSON.parse(localStorage.getItem('curvelo-prefs')||'{}')) as Preferences
export const seen: number[] = JSON.parse(localStorage.getItem('curvelo-places')||'[]')
export async function data<T>(file:string):Promise<T> {
  const req = await fetch(`./city/${file}.json?v=${version}`)
  if (!req.ok) throw new Error(`City data: ${req.status}`)
  return req.json()
}
let atlas: Promise<Streets> | undefined
export const streets = () => atlas ??= data<Streets>('streets')
export type Blocks = {terrain:number[][],cells:Record<string,number[][]>}
let buildings: Promise<Blocks> | undefined
export const blocks = () => buildings ??= data<Blocks>('blocks')
