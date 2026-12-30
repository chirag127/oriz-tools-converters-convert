// Open the local Convert preview in an isolated playwright-cli session before running this file.
async page => {
  const base = new URL('/apps/convert/', page.url()).href
  const routes = [
    ['units/', 'Unit converter'],
    ['word-counter/', 'Word counter'],
  ]

  await page.goto(base)
  const workerResponse = await page.request.get(new URL('sw.js', base).href)
  if (!workerResponse.ok()) throw new Error('Generated service worker unavailable')
  const worker = await workerResponse.text()
  if (/pollinations|g4f|ai-pollinations|ai-g4f/i.test(worker)) {
    throw new Error('Generated service worker must not cache provider responses')
  }
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  try {
    for (const offline of [false, true]) {
      await page.context().setOffline(offline)
      for (const [path, heading] of routes) {
        await page.goto(new URL(path, base).href)
        const actual = await page.locator('h1').textContent()
        if (actual?.trim() !== heading) throw new Error(`${offline ? 'Offline' : 'Online'} ${path} rendered ${actual}`)
      }
      const notice = new URL('THIRD_PARTY_NOTICES.txt', base).href
      await page.goto(notice)
      if (page.url() !== notice || !(await page.locator('body').innerText()).includes('shadcn/ui and the Oriz UI Command component')) {
        throw new Error(`${offline ? 'Offline' : 'Online'} notice URL did not serve the notices`)
      }
    }
  } finally {
    await page.context().setOffline(false)
  }
  return 'PASS: Convert routes and notices work online and offline; generated worker has no provider-response routes'
}
