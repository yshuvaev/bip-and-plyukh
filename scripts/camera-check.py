import asyncio, json
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/tmp/bip-camera.y4m'])
  page=await b.new_page(viewport={'width':1000,'height':750});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  await page.goto('http://127.0.0.1:4173/#learn',wait_until='networkidle')
  await page.click('#camera-toggle')
  await page.wait_for_function('bipShow.getState().camera',timeout=45000)
  await page.wait_for_timeout(2000)
  state=await page.locator('#camera-state').inner_text()
  # Synthetic pose image from MediaPipe must actually be recognized.
  assert state.startswith('Руки'),state
  await page.click('[data-pose="side"]');await page.wait_for_timeout(1200);await page.click('#save-pose')
  assert 'side' in await page.evaluate('bipShow.getState().examples')
  assert 'ВАШ ПРИМЕР' in await page.locator('[data-pose="side"]').inner_text()
  await page.click('[data-scene="3"]');await page.click('#record');await page.wait_for_timeout(2000);await page.click('#record')
  assert await page.evaluate('bipShow.getState().frames')>2
  await page.click('#camera-close');assert not await page.evaluate('bipShow.getState().camera')
  await page.click('#replay');assert await page.evaluate('bipShow.getState().playing')
  print(json.dumps({'cameraPose':state,'errors':errs,'state':await page.evaluate('bipShow.getState()')},ensure_ascii=False));assert not errs
  await b.close()
asyncio.run(main())
