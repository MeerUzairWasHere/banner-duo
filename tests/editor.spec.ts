import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const support = (page: Page) => page.getByRole('complementary', { name: 'Support BannerDuo' })
const repo = 'https://github.com/MeerUzairWasHere/banner-duo'
function exportEvents(page: Page) {
  const events: string[] = []
  page.on('request', (request) => {
    const event = request.headers()['x-bannerduo-event']
    if (event?.startsWith('download-') || event === 'share') events.push(event)
  })
  return events
}
async function load(page: Page, path = '/') {
  await page.goto(path)
  await expect(page.getByText('Fits all views')).toBeVisible()
}
async function save(page: Page, name: string) {
  const pending = page.waitForEvent('download', { timeout: 8000 })
  await button(page, name).click()
  const file = await pending
  const image = sharp(await file.path())
  return { image, meta: await image.metadata(), name: file.suggestedFilename() }
}

test('shows GitHub stars and prompts once after a download across page loads', async ({ page }) => {
  await page.route('**/api/github-stars', (route) => route.fulfill({ json: { stars: 12345 } }))
  await load(page)
  const star = page.getByRole('link', { name: 'Star BannerDuo on GitHub · 12,345 stars' })
  const headerStar = page.getByRole('banner').locator(star)
  await expect(headerStar).toHaveAttribute('href', repo)
  await expect(headerStar).toHaveAttribute('target', '_blank')
  await expect(headerStar).toContainText('12.3K')
  await expect(support(page)).toHaveCount(0)
  await save(page, 'Download PNG')
  await expect(support(page).locator(star)).toHaveAttribute('href', repo)
  await expect(support(page).getByRole('link', { name: 'Follow creator' })).toHaveAttribute(
    'href',
    'https://github.com/MeerUzairWasHere',
  )
  await button(page, 'Dismiss GitHub prompt').click()
  await expect(support(page)).toHaveCount(0)
  await load(page)
  await save(page, 'Download PNG')
  await expect(page.getByRole('status')).toContainText('Download started')
  await expect(support(page)).toHaveCount(0)
})

test('keeps a recent zero count visible and drops expired data during outages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.route('**/api/github-stars', (route) => route.fulfill({ json: { stars: 0 } }))
  await page.goto('/gallery')
  const star = page.getByRole('link', { name: /Star BannerDuo on GitHub/ })
  await expect(star.getByText('0', { exact: true })).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Open editor' })).toBeInViewport()
  await page.route('**/api/github-stars', (route) => route.fulfill({ json: { stars: null } }))
  await load(page)
  await expect(star).toHaveAccessibleName('Star BannerDuo on GitHub · 0 stars')
  await expect(star).toHaveAttribute('title', /Last known count/)
  await page.evaluate(() =>
    localStorage.setItem(
      'bannerduo.stars.MeerUzairWasHere/banner-duo',
      JSON.stringify({ stars: 3, savedAt: 1 }),
    ),
  )
  await load(page)
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('bannerduo.stars.MeerUzairWasHere/banner-duo')))
    .toBeNull()
  await expect(star).toHaveAccessibleName('Star BannerDuo on GitHub')
  await expect(star).toHaveAttribute('href', repo)
  await expect(star).toBeInViewport()
})

test('recovers a star count without reloading an open page', async ({ page }) => {
  let online = false
  await page.clock.install()
  await page.route('**/api/github-stars', (route) =>
    route.fulfill({ json: { stars: online ? 18 : null } }),
  )
  const response = page.waitForResponse('**/api/github-stars')
  await load(page)
  await response
  const star = page.getByRole('banner').getByRole('link', { name: /Star BannerDuo on GitHub/ })
  await expect(star).toHaveAccessibleName('Star BannerDuo on GitHub')
  online = true
  await page.clock.fastForward(301000)
  await expect(star).toHaveAccessibleName('Star BannerDuo on GitHub · 18 stars')
})

test('pastes five pairs, preserves the third exactly and exports only the original artwork', async ({
  page,
}) => {
  await load(page)
  await button(page, 'Paste ideas').click()
  const box = page.getByLabel('Ideas', { exact: true })
  await box.fill('too\nmany\nlines')
  await expect(page.getByText(/Each idea needs/)).toBeVisible()
  await expect(box).toHaveValue('too\nmany\nlines')
  await box.fill('One\nHello.\n\nTwo\nWorld.\n\n<em>\npay attention.\n\nFour\nFour!\n\nFive\nFive?')
  await page.getByText('Use these lines').nth(2).click()
  await expect(page.locator('#headline')).toHaveValue('<em>')
  await expect(page.locator('#subline')).toHaveValue('pay attention.')
  await expect(button(page, 'Mobile')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Desktop').click()
  await expect(button(page, 'Desktop')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Mobile').click()
  await page.locator('#safe').click()
  await expect(page.getByTestId('safe-area')).toBeVisible()
  await button(page, 'Edit preview profile').click()
  await page.getByLabel('Display name').fill('Test user')
  await button(page, 'Save preview').click()
  const { image, meta, name } = await save(page, 'Download PNG')
  expect(meta).toMatchObject({ width: 1584, height: 396, format: 'png' })
  expect(name).toBe('linkedin-profile-1584x396.png')
  const pixels = await page
    .locator('canvas')
    .evaluate((c) => (c as HTMLCanvasElement).toDataURL().split(',')[1])
  const expected = await sharp(Buffer.from(pixels, 'base64')).removeAlpha().raw().toBuffer()
  expect((await image.removeAlpha().raw().toBuffer()).equals(expected)).toBe(true)
  await page.locator('#safe').click()
  await button(page, 'Full image').click()
  expect(
    await page
      .locator('canvas')
      .evaluate(
        (c, original) => (c as HTMLCanvasElement).toDataURL().split(',')[1] === original,
        pixels,
      ),
  ).toBe(true)
  await button(page, 'Undo').click()
  await expect(page.locator('#headline')).toHaveValue('self.attention()')
  await button(page, 'Redo').click()
  await expect(page.locator('#headline')).toHaveValue('<em>')
})

test('gallery keeps destination, favorites and previous draft', async ({ page }) => {
  await load(page, '/teams-banner-maker')
  await expect(button(page, 'Teams Storyline')).toBeVisible()
  await page.locator('#headline').fill('Before gallery')
  await page.getByRole('link', { name: 'Gallery', exact: true }).click()
  await page.getByRole('searchbox').fill('break.')
  await button(page, 'Favorite <br>').click()
  await button(page, 'Favorites (1)').click()
  await button(page, 'Use this design').click()
  await expect(button(page, 'Teams Storyline')).toBeVisible()
  await expect(page.locator('#headline')).toHaveValue('<br>')
  await expect(button(page, 'Choose element, Swoop')).toBeVisible()
  await button(page, 'Undo').click()
  await expect(page.locator('#headline')).toHaveValue('Before gallery')
  await page.reload()
  await expect(page.locator('#headline')).toHaveValue('Before gallery')
  await button(page, 'Reset').click()
  await button(page, 'Delete local draft').click()
  await page.reload()
  await expect(page.locator('#headline')).toHaveValue('self.attention()')
  await page.getByRole('link', { name: 'Gallery', exact: true }).click()
  await expect(button(page, 'Favorites (1)')).toBeVisible()
})
test('filters new gallery designs and applies the matching scene, font and doodle', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/gallery')
  await expect(page.locator('.gallery article')).toHaveCount(60)
  await button(page, 'Creators').click()
  await expect(page.locator('.gallery article')).toHaveCount(6)
  await page.getByLabel('Filter by style').selectOption('Dusk')
  await page.getByRole('searchbox').fill('Lora')
  await expect(page.locator('.gallery article')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await button(page, 'Use golden hour').click()
  await expect(page.locator('#headline')).toHaveValue('golden hour')
  await expect(page.locator('#font')).toHaveValue('Lora')
  await expect(button(page, 'Dusk background')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Choose element, Sparkles')).toBeVisible()
  await expect(page.getByText('Fits all views')).toBeVisible()
})

test('custom dimensions, invalid sizes and JPG export', async ({ page }) => {
  await load(page)
  await button(page, 'LinkedIn profile').click()
  await button(page, 'Custom size').click()
  await page.getByLabel('Width (px)').fill('8192')
  await page.getByLabel('Height (px)').fill('8192')
  await expect(button(page, 'Apply size')).toBeDisabled()
  await page.getByLabel('Width (px)').fill('1350')
  await page.getByLabel('Height (px)').fill('405')
  await button(page, 'Apply size').click()
  await expect(page.getByText('Fits canvas')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Preview device' })).toHaveCount(0)
  await button(page, 'Download settings').click()
  await page.getByText('Compressed').click()
  const { name, meta } = await save(page, 'Download JPG')
  expect(meta).toMatchObject({ width: 1350, height: 405, format: 'jpeg' })
  expect(name).toBe('custom-1350x405.jpg')
})
test('clipboard denial selects the full customized prompt for manual copy', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw Error('denied')
        },
      },
    }),
  )
  await load(page)
  await button(page, 'Copy prompt').click()
  await page.getByLabel('Role', { exact: true }).fill('Architect')
  await page.getByRole('dialog').getByRole('button', { name: 'Copy prompt' }).click()
  await expect(page.getByText('Copy the selected text manually.')).toBeVisible()
  const preview = page.getByLabel('Prompt preview')
  expect(await preview.inputValue()).toContain('Architect')
  expect(
    await preview.evaluate(
      (el: HTMLTextAreaElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length,
    ),
  ).toBe(true)
})
test('warns for overflow and color contrast, supports rtl and emoji, disables empty download', async ({
  page,
}) => {
  await load(page)
  const field = page.locator('#headline')
  await field.fill('W'.repeat(100))
  await expect(page.getByText(/Text extends outside/)).toBeVisible()
  await field.fill('مرحبا بالعالم 🌍')
  await page.locator('#subline').fill('Hello 👋')
  await expect(page.getByText(/Text extends outside/)).toHaveCount(0)
  await button(page, 'white background').click()
  await page.locator('#text-color').fill('#eeeeee')
  await expect(page.getByText(/Low contrast/)).toBeVisible()
  await field.fill('')
  await page.locator('#subline').fill('')
  await expect(button(page, 'Download PNG')).toBeDisabled()
})
test('failed fonts and failed encoding offer recovery', async ({ page }) => {
  const events = exportEvents(page)
  await page.route('**/lora-*.woff2', (route) => route.abort())
  await load(page)
  await page.locator('#font').selectOption('Lora')
  await expect(page.getByText(/Font unavailable/)).toBeVisible()
  await expect(button(page, 'Download PNG')).toBeDisabled()
  await page.locator('#font').selectOption('Manrope')
  await expect(button(page, 'Download PNG')).toBeEnabled()
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = (cb) => cb(null)
  })
  await button(page, 'Download PNG').click()
  await expect(page.getByText(/Could not create the image/)).toBeVisible()
  await expect(support(page)).toHaveCount(0)
  expect(events).toEqual([])
})
test('narrow screens keep the preview first and expose a save fallback', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await load(page)
  await expect(button(page, 'Mobile')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'LinkedIn profile').click()
  await page.getByRole('button', { name: /YouTube channel/ }).click()
  await button(page, 'TV').click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await button(page, 'Download PNG').click()
  await expect(button(page, 'Save file')).toBeVisible()
  await expect(support(page)).toHaveCount(0)
  const { meta } = await save(page, 'Save file')
  expect(meta).toMatchObject({ width: 2560, height: 1440 })
  await expect(support(page)).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(support(page)).toHaveCount(0)
  await button(page, 'Navigation').click()
  await page.getByRole('link', { name: 'Size guide' }).click()
  await page.getByRole('searchbox').fill('LinkedIn Page')
  await page.getByRole('link', { name: 'LinkedIn Page', exact: true }).click()
  await expect(page.locator('canvas')).toHaveAttribute('width', '1512')
})

test('waits for a successful mobile share before prompting', async ({ page }) => {
  const events = exportEvents(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    let canceled = true
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', {
      value: async () => {
        if (canceled) {
          canceled = false
          throw new DOMException('Canceled', 'AbortError')
        }
      },
    })
  })
  await load(page)
  await button(page, 'Download PNG').click()
  await button(page, 'Share or save to photos').click()
  await expect(support(page)).toHaveCount(0)
  expect(events).toEqual([])
  await button(page, 'Share or save to photos').click()
  await expect(support(page)).toContainText('Banner shared')
  await expect.poll(() => events).toEqual(['share'])
  await page.locator('#headline').click()
  await expect(support(page)).toHaveCount(0)
})

test('mobile safe area, preview photo and bold editing stay local', async ({ page }) => {
  await load(page)
  await page.locator('#headline').fill('Test title')
  await page.locator('#headline').evaluate((el) => {
    ;(el as HTMLInputElement).setSelectionRange(5, 10)
  })
  await button(page, 'Bold headline').click()
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('bannerduo.v1')!).draft.boldTop),
  ).toEqual([5, 10])
  await button(page, 'Change preview photo').click()
  const photo = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'red' } })
    .png()
    .toBuffer()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: photo })
  await expect(page.locator('.mini-photo')).toBeVisible()
  await button(page, 'Save preview').click()
  await expect(page.locator('.avatar')).toHaveCSS('background-image', /data:image/)
  expect(await page.evaluate(() => localStorage.getItem('bannerduo.v1'))).not.toContain('data:image')
  await page.reload()
  await expect(page.locator('.avatar')).toHaveCSS('background-image', 'none')
  await expect(page.locator('#headline')).toHaveValue('Test title')
})

test('switching destinations preserves the copy and crops the same artwork', async ({ page }) => {
  await load(page)
  await page.locator('#headline').fill('How it fits')
  await button(page, 'LinkedIn profile').click()
  await page.getByRole('button', { name: /Teams Storyline/ }).click()
  await button(page, 'Crop test').click()
  await expect(page.locator('canvas')).toHaveAttribute('width', '680')
  await expect(page.locator('#headline')).toHaveValue('How it fits')
  await button(page, 'Teams Storyline').click()
  await page.getByRole('button', { name: /Facebook Page/ }).click()
  await expect(button(page, 'Download JPG')).toBeEnabled()
  await expect(page.locator('canvas')).toHaveAttribute('height', '315')
  await page.getByRole('switch', { name: 'Curved arrow' }).click()
  await expect(page.getByRole('switch', { name: 'Curved arrow' })).not.toBeChecked()
})

test('tall custom artwork fits a narrow screen without expanding the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await load(page)
  await page.locator('.picker').click()
  await button(page, 'Custom size').click()
  await page.getByLabel('Width (px)').fill('100')
  await page.getByLabel('Height (px)').fill('3000')
  await button(page, 'Apply size').click()
  await expect(page.locator('canvas')).toHaveAttribute('height', '3000')
  const box = await page.locator('.cutout').boundingBox()
  expect(box!.height).toBeLessThan(360)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('offers an explicit JPG fallback for an oversized illustrated PNG', async ({ page }) => {
  const events = exportEvents(page)
  await load(page, '/bluesky-profile-banner-maker')
  await expect(page.locator('canvas')).toHaveAttribute('width', '3000')
  await button(page, 'Download PNG').click()
  await expect(page.getByText('Use a smaller JPG?')).toBeVisible()
  const { meta, name } = await save(page, 'Save JPG')
  expect(meta).toMatchObject({ width: 3000, height: 1000, format: 'jpeg' })
  expect(name).toBe('bluesky-profile-3000x1000.jpg')
  await expect.poll(() => events).toEqual(['download-jpg'])
})

test('element styles persist, undo, reset and paint the same custom color into the download', async ({
  page,
}) => {
  await load(page)
  await button(page, 'white background').click()
  await button(page, 'Choose element, Loop').click()
  const dialog = page.getByRole('dialog', { name: 'Choose an element' })
  await expect(
    dialog.getByRole('group', { name: 'Arrows' }).getByRole('button', { pressed: false }),
  ).toHaveCount(7)
  await button(page, 'Double').click()
  await button(page, 'Large element').click()
  await button(page, 'Flip').click()
  await page.getByLabel('Element color').fill('#ff0000')
  await button(page, 'Close elements').click()
  await button(page, 'Undo').click()
  await button(page, 'Choose element, Double').click()
  await expect(button(page, 'Match text color')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await button(page, 'Redo').click()
  await page.reload()
  await button(page, 'Choose element, Double').click()
  await expect(button(page, 'Large element')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Flip')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Element color')).toHaveValue('#ff0000')
  await button(page, 'Close elements').click()
  const { image } = await save(page, 'Download PNG')
  const rgb = await image.removeAlpha().raw().toBuffer()
  expect(rgb.some((r, i) => i % 3 === 0 && r === 255 && rgb[i + 1] === 0 && rgb[i + 2] === 0)).toBe(true)
  await button(page, 'Reset').click()
  await button(page, 'Reset design').click()
  await button(page, 'Choose element, Loop').click()
  await expect(button(page, 'Medium element')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Flip')).toHaveAttribute('aria-pressed', 'false')
  await expect(button(page, 'Match text color')).toHaveAttribute('aria-pressed', 'true')
})

test('mobile element controls show the updated banner and restore a hidden doodle', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 630 })
  await load(page)
  await page.getByRole('switch', { name: 'Curved arrow' }).click()
  await button(page, 'Choose element, Loop').click()
  const mini = page.getByLabel('Full banner preview')
  await expect(mini).toBeInViewport({ ratio: 1 })
  await expect(button(page, 'Flip')).toBeInViewport({ ratio: 1 })
  const snapshot = () => mini.evaluate((c) => (c as HTMLCanvasElement).toDataURL())
  const before = await snapshot()
  await button(page, 'Heart').click()
  await expect.poll(async () => (await snapshot()) !== before).toBe(true)
  await expect(button(page, 'Heart')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Close elements').click()
  const doodle = page.getByRole('switch', { name: 'Doodle' })
  await expect(doodle).toBeChecked()
  await doodle.click()
  await expect(doodle).not.toBeChecked()
  await doodle.click()
  await expect(button(page, 'Choose element, Heart')).toBeVisible()
})
