import {chromium} from 'playwright'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const base=process.argv[2]||'http://127.0.0.1:46039/WorldCurvelo3D/'
const {version}=JSON.parse(await readFile('package.json'))
await mkdir('artifacts',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const errors=[]
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,1800))})
  page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)})
  const shot=name=>page.screenshot({path:`artifacts/${name}.jpg`,quality:95})
  await page.goto(base)
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await page.locator('#version').textContent(),`v${version}`)
  assert.equal(await page.locator('footer a').getAttribute('href'),'https://github.com/dmoliveira/WorldCurvelo3D')
  assert.match(await page.locator('footer').innerText(),/Made by Diego Marinho/)
  await shot('home')
  await page.setViewportSize({width:390,height:844})
  await shot('mobile')
  await page.setViewportSize({width:1280,height:720})
  await page.locator('#play').click()
  await page.locator('#world').waitFor()
  await shot('spawn')
  await page.keyboard.press('m')
  await page.locator('#map').waitFor()
  await shot('map')
  await page.locator('.place').first().click()
  await page.locator('#world').waitFor()
  await shot('station')
  assert.match(await page.locator('#street').textContent(),/Estação|Centro Cultural/)
  console.log(base,version,await page.evaluate(()=>{
    const gl=document.querySelector('#world').getContext('webgl2')
    return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),gl.getError(),
      Math.round(performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0)/1024)+' KiB']
  }))
} finally {
  await browser.close()
  if(errors.length)console.error(errors)
}
assert.deepEqual(errors,[])
