import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
const base=process.argv[2]||'http://127.0.0.1:46039/WorldCurvelo3D/'
await mkdir('docs/images',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  page.setDefaultTimeout(60000)
  await page.goto(base)
  await page.evaluate(()=>document.fonts.ready)
  // Omit temporary key tips and interaction prompts from the photo album.
  await page.addStyleTag({content:'#hint,#interact{display:none!important}'})
  const photo=async file=>{
    await page.evaluate(async()=>{for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:`docs/images/${file}.jpg`,quality:91})
  }
  for(const [id,file] of [
    [5,'basilica'],[0,'estacao'],[4,'matriz'],[1,'leque'],[2,'virginia'],
    ['coreto','coreto'],['newton correa','acervo'],['terminal rodoviario','terminal'],
    ['ginásio','ginasio'],['salvo filho','estadio'],['fonte luminosa','fonte'],[2,'cinema']
  ]){
    await page.keyboard.press('m')
    await page.locator('#map').waitFor()
    await page.locator('#ruler:not(:empty)').waitFor()
    if(file==='estacao')await photo('mapa')
    if(typeof id==='string'){
      const search=page.locator('#search')
      await search.fill(id)
      await search.press('Enter')
      if(file==='acervo')await photo('busca')
      if(file==='ginasio')await photo('esportes')
      await page.locator('#visit').click()
    }else await page.locator('.place').nth(id).click()
    await page.locator('#world').waitFor()
    if(file==='fonte'){
      await page.clock.setFixedTime(new Date('2026-12-18T23:32:00Z'))
      await page.locator('#clock').click()
    }
    if(file==='cinema'){
      await page.locator('#clock').click()
      await page.keyboard.press('t')
    }
    await photo(file)
  }
} finally {
  await browser.close()
}
