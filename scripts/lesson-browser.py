import asyncio, json, pathlib
from playwright.async_api import async_playwright

async def main():
 out=pathlib.Path('/tmp/bip-lesson-qa');out.mkdir(exist_ok=True)
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=await b.new_page(viewport={'width':1366,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  await page.goto('http://127.0.0.1:4173/#learn',wait_until='networkidle')
  assert await page.locator('#lesson-start').is_disabled()
  await page.screenshot(path=str(out/'ready.png'))
  await page.click('#lesson-demo')
  assert await page.evaluate('bipShow.getState().lesson.state')=='countdown'
  await page.wait_for_function("bipShow.getState().lesson.state==='running'",timeout=15000)
  await page.wait_for_timeout(1500)
  teacher=await page.evaluate('bipShow.getState().teacher')
  assert teacher['pose']=='up' and teacher['angles'][0]>2 and teacher['angles'][1]<-2,teacher
  await page.screenshot(path=str(out/'running.png'))
  await page.click('#lesson-pause');elapsed=await page.evaluate('bipShow.getState().lesson.elapsed')
  await page.wait_for_timeout(1000);assert await page.evaluate('bipShow.getState().lesson.elapsed')==elapsed
  await page.click('#lesson-pause')
  await page.wait_for_function("bipShow.getState().lesson.state==='complete'",timeout=85000)
  state=await page.evaluate('bipShow.getState()');assert not state['lesson']['passed'];assert state['lesson']['mode']=='demo';assert not state['examples']
  await page.screenshot(path=str(out/'demo-complete.png'))
  await page.click('#go-dance');assert await page.evaluate('bipShow.getState().scene')=='dance'
  await page.click('[data-scene="1"]')
  for _ in range(3):await page.click('#clap')
  assert await page.evaluate('bipShow.getState().claps')==3
  await page.click('#clap');await page.click('#camera-toggle');await page.wait_for_timeout(1200)
  assert await page.locator('#lesson-start').is_disabled();assert await page.locator('#lesson-demo').is_visible()
  await page.set_viewport_size({'width':390,'height':844});await page.wait_for_timeout(500)
  await page.screenshot(path=str(out/'mobile-ready.png'),full_page=True)
  assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  print(json.dumps({'errors':errors,'demoState':state['lesson'],'clapsRegression':True,'mobileOverflow':False},ensure_ascii=False));assert not errors,errors
  await b.close()
asyncio.run(main())
