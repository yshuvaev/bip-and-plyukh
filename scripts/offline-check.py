import asyncio, json, os
from playwright.async_api import async_playwright
URL=os.environ.get('BIP_TEST_URL','http://127.0.0.1:4180/docs/')
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  context=await b.new_context(viewport={'width':1280,'height':800});page=await context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  await page.goto(URL,wait_until='networkidle');await page.screenshot(path='/tmp/bip-show-qa/final-desktop.png')
  await page.click('#guide-open');await page.click('#offline');await page.wait_for_function("document.querySelector('#offline-state').textContent.includes('Готово')",timeout=90000);await page.click('#guide-close')
  await context.set_offline(True);await page.reload(wait_until='networkidle');assert await page.locator('#title').is_visible()
  await page.click('#start');assert await page.evaluate('bipShow.getState().sound')
  # Test the assets that are only requested by optional camera and speech flows.
  assets=await page.evaluate("""async()=>{const result={};for(const path of ['models/pose_landmarker_lite.task','wasm/vision_wasm_internal.wasm','audio/awake.mp3']){const r=await fetch(path);result[path]={ok:r.ok,size:(await r.arrayBuffer()).byteLength};}return result;}""")
  assert all(r['ok'] and r['size']>10000 for r in assets.values()),assets
  for _ in range(3):await page.click('#clap')
  assert await page.evaluate('bipShow.getState().claps')==3
  print(json.dumps({'offline':True,'url':URL,'assets':assets,'errors':errors},ensure_ascii=False));assert not errors,errors
  await b.close()
asyncio.run(main())
