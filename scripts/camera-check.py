import asyncio, json, pathlib
from playwright.async_api import async_playwright
async def main():
 out=pathlib.Path('/tmp/bip-lesson-qa');out.mkdir(exist_ok=True)
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/tmp/bip-camera.y4m'])
  page=await b.new_page(viewport={'width':1366,'height':900});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  await page.goto('http://127.0.0.1:4173/#learn',wait_until='networkidle')
  await page.click('#camera-toggle')
  await page.wait_for_function('bipShow.getState().camera',timeout=45000)
  await page.wait_for_function("document.querySelector('#live-pose-name').textContent==='Руки в стороны'",timeout=15000)
  assert await page.locator('#lesson-start').is_enabled()
  camera=await page.locator('#camera-panel').bounding_box();assert camera['width']>250 and camera['height']>150,camera
  await page.screenshot(path=str(out/'real-camera-ready.png'))
  await page.click('#lesson-start')
  await page.wait_for_function("bipShow.getState().lesson.state==='running'",timeout=15000)
  await page.wait_for_function("bipShow.getState().lesson.train.side>=1",timeout=18000)
  await page.screenshot(path=str(out/'real-camera-running.png'))
  await page.wait_for_function("bipShow.getState().lesson.state==='complete'",timeout=85000)
  state=await page.evaluate('bipShow.getState()')
  assert not state['lesson']['passed'],state
  assert state['lesson']['train']['up']==0 and state['lesson']['train']['down']==0,state
  assert state['lesson']['train']['side']>=1,state
  assert 'НУЖНО ЕЩЁ' in await page.locator('.lesson-result').inner_text()
  await page.screenshot(path=str(out/'real-camera-incomplete.png'))
  await page.click('#camera-close');assert not await page.evaluate('bipShow.getState().camera')
  await page.click('#go-dance');assert await page.evaluate('bipShow.getState().frames')>10
  await page.click('#replay');assert await page.evaluate('bipShow.getState().playing')
  print(json.dumps({'cameraSize':camera,'errors':errs,'state':state},ensure_ascii=False));assert not errs
  await b.close()
asyncio.run(main())
