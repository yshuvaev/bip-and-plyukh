import asyncio, json, pathlib
from playwright.async_api import async_playwright

async def main():
    out=pathlib.Path('/tmp/bip-show-qa');out.mkdir(exist_ok=True)
    async with async_playwright() as p:
        browser=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=await browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        await page.goto('http://127.0.0.1:4173/',wait_until='networkidle')
        await page.screenshot(path=str(out/'desktop-hello.png'))
        await page.click('#start');await page.wait_for_timeout(200)
        for _ in range(3):await page.click('#clap')
        assert await page.evaluate('bipShow.getState().claps')==3
        await page.click('#clap')
        await page.click('#lesson-demo')
        await page.wait_for_function("bipShow.getState().lesson.state==='running'",timeout=15000)
        assert not await page.evaluate('bipShow.getState().examples')
        await page.screenshot(path=str(out/'desktop-learn.png'))
        await page.click('[data-scene="3"]');await page.click('#record')
        for key in ['up','side','down']:
            await page.click(f'[data-pose="{key}"]');await page.wait_for_timeout(500)
        await page.click('#record')
        assert await page.evaluate('bipShow.getState().frames')>10
        await page.click('#replay');assert await page.evaluate('bipShow.getState().playing')
        await page.screenshot(path=str(out/'desktop-dance.png'))
        await page.click('[data-scene="4"]');await page.wait_for_timeout(500)
        await page.screenshot(path=str(out/'desktop-work.png'))
        await page.click('[data-scene="5"]');await page.wait_for_timeout(500)
        await page.screenshot(path=str(out/'desktop-finale.png'))
        # Permission denial must preserve usable button controls.
        await page.click('[data-scene="2"]');await page.click('#camera-toggle');await page.wait_for_timeout(1500)
        assert await page.locator('#lesson-demo').is_enabled()
        assert await page.locator('#lesson-start').is_disabled()
        assert not await page.evaluate('bipShow.getState().camera')
        await page.click('#guide-open');assert await page.locator('#guide').is_visible();await page.click('#guide-close')
        mobile=await browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
        mobile.on('pageerror',lambda e: errors.append(str(e)))
        await mobile.goto('http://127.0.0.1:4173/',wait_until='networkidle');await mobile.screenshot(path=str(out/'mobile-hello.png'),full_page=True)
        assert await mobile.evaluate('document.documentElement.scrollWidth <= innerWidth')
        await mobile.click('[data-scene="2"]');await mobile.screenshot(path=str(out/'mobile-learn.png'),full_page=True)
        await mobile.click('[data-scene="4"]');await mobile.screenshot(path=str(out/'mobile-work.png'),full_page=True)
        print(json.dumps({'errors':errors,'state':await page.evaluate('bipShow.getState()'),'mobileOverflow':await mobile.evaluate('document.documentElement.scrollWidth > innerWidth')},ensure_ascii=False))
        await browser.close()
        assert not errors,errors

asyncio.run(main())
