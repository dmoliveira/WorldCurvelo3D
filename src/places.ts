export type Pair = [number,number]
export type Streets = {
  roads: [number,Pair[],string|null,string][]
  parks: [boolean,Pair[]][]
  route: Pair[]
}
export interface Place {
  name: string
  square: string
  spawn: Pair
  entry: Pair
  pitch: number
  pt: string
  en: string
  source: string
  url: string
}
export const inventory = 'https://curvelo.mg.gov.br/wp-content/uploads/2025/12/Listagem-de-Bens-Tombados-e-Inventariados-Atualizacao-2025.pdf'
export const plan = 'https://curvelo.mg.gov.br/wp-content/uploads/2023/04/plano-diretor-P4.pdf'
export const places: Place[] = [
  {
    name:'Antiga Estação Ferroviária',square:'Praça Central do Brasil',spawn:[4,406],entry:[-17.2,397],pitch:.09,
    pt:'O trem ligava Curvelo a outras cidades desde 1905. Em 1997, os trilhos deixaram o centro. Seis anos depois, a estação ganhou uma nova vida como espaço cultural.',
    en:'Trains connected Curvelo to other towns from 1905. The tracks left the centre in 1997. Six years later, the old station reopened as a cultural space.',
    source:'Estações Ferroviárias do Brasil · Curvelo',url:'https://www.estacoesferroviarias.com.br/efcb_mg_linhacentro/curvelo.htm',
  },
  {
    name:'Leque e Palco',square:'Praça Benedito Valadares',spawn:[53,-4],entry:[53,-17],pitch:.08,
    pt:'O palco em forma de leque marca a Praça Benedito Valadares. Do outro lado da praça está o Cine Teatro Virgínia. O coreto da Praça Tiradentes é outra construção.',
    en:'The fan-shaped stage marks Praça Benedito Valadares, opposite the Cine Teatro Virgínia. The bandstand in Praça Tiradentes is a separate structure.',
    source:'Inventário municipal · EAU 05',url:inventory,
  },
  {
    name:'Cine Teatro Virgínia',square:'Praça Benedito Valadares',spawn:[86,-12],entry:[111,-8],pitch:.14,
    pt:'Em 1963, a inauguração do Virgínia reuniu uma multidão. A reportagem da época conta 950 lugares na plateia e 312 na galeria. As faixas horizontais da fachada aparecem na foto de abertura.',
    en:'A crowd gathered for the 1963 opening. The local paper reported 950 seats in the stalls and 312 in the gallery. The long horizontal fins are visible in the opening photograph.',
    source:'Curvelo Notícias · nº 17, p. 30–31',url:'https://archive.org/details/CurveloNotciasN.17-1963',
  },
  {
    name:'Prefeitura Municipal',square:'Avenida Dom Pedro II',spawn:[158,-255],entry:[144,-259],pitch:.18,
    pt:'A sede da Prefeitura fica na Avenida Dom Pedro II, 487. Já a Câmara Municipal ocupa outro endereço, na Rua Prefeito Irineu Moreira Gonzaga.',
    en:'City Hall is at 487 Avenida Dom Pedro II. The City Council is a different building on Rua Prefeito Irineu Moreira Gonzaga.',
    source:'Prefeitura de Curvelo',url:'https://curvelo.mg.gov.br/',
  },
  {
    name:'Matriz de Santo Antônio',square:'Praça Tiradentes',spawn:[174,-240],entry:[172,-265],pitch:.25,
    pt:'A Matriz de Santo Antônio fica na Praça Tiradentes. O acervo protegido inclui a igreja e o coreto da praça, registrados separadamente no inventário municipal.',
    en:'The parish church of Santo Antônio faces Praça Tiradentes. The municipal inventory lists the church and the square’s bandstand separately.',
    source:'Inventário municipal · EAU 01 e 25',url:inventory,
  },
  {
    name:'Basílica de São Geraldo',square:'Praça Voluntários da Pátria',spawn:[102,-693],entry:[121.45,-723.3],pitch:.25,
    pt:'Procure a rosácea acima da porta central e a terceira torre sobre a nave. A Oitava de São Geraldo, uma das celebrações que trazem romeiros a Curvelo, também faz parte do patrimônio da cidade.',
    en:'Look for the rose window above the central door and the third tower over the nave. The Oitava de São Geraldo, which brings pilgrims to Curvelo, is also part of the city’s heritage.',
    source:'Plano Diretor · P4, p. 252',url:plan+'#page=252',
  },
]
export const covers = [5,0,2]
export const distance = (a:Pair,b:Pair) => Math.hypot(a[0]-b[0],a[1]-b[1])
export const defaults = {
  quality: matchMedia('(pointer:coarse)').matches ? 'Leve' : 'Alta',
  time:'Tarde', weather:'Sol', bob:!matchMedia('(prefers-reduced-motion:reduce)').matches,
  sensitivity:1, volume:.38, english:false,
}
export type Preferences = typeof defaults
export const prefs = Object.assign({}, defaults, JSON.parse(localStorage.getItem('curvelo-prefs')||'{}')) as Preferences
export const seen: number[] = JSON.parse(localStorage.getItem('curvelo-places')||'[]')
export async function data<T>(file:string):Promise<T> {
  const req = await fetch(`./city/${file}.json`)
  if (!req.ok) throw new Error(`City data: ${req.status}`)
  return req.json()
}
let atlas: Promise<Streets> | undefined
export const streets = () => atlas ??= data<Streets>('streets')
