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
  for(const [id,file] of [[5,'basilica'],[0,'estacao'],[4,'matriz'],[2,'cinema']]){
    await page.keyboard.press('m')
    await page.locator('#map').waitFor()
    if(file==='estacao'){
      await page.locator('#ruler:not(:empty)').waitFor()
      await page.screenshot({path:'docs/images/mapa.jpg',quality:90})
    }
    await page.locator('.place').nth(id).click()
    await page.locator('#world').waitFor()
    if(file==='cinema')await page.keyboard.press('t')
    await page.evaluate(async()=>{for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)})
    await page.screenshot({path:`docs/images/${file}.jpg`,quality:91})
  }
} finally {
  await browser.close()
}
