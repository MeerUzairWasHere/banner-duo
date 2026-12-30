import { expect, test } from '@playwright/test'

test('the editor opens first and the guide, FAQ and footer work on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('LinkedIn profile banner editor')
  await expect(page.getByText('Two lines. One impression.')).toBeInViewport()
  await expect(page.getByText(/Free forever/)).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Mobile', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.profile-card')).toBeInViewport({ ratio: 1 })
  await page.getByRole('link', { name: 'How it works' }).click()
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Browse all 40 sizes' })).toHaveAttribute('href', '/sizes')
  await expect(page.getByRole('link', { name: 'Explore 60 designs' })).toHaveAttribute(
    'href',
    '/gallery',
  )
  await page.getByText('Is BannerDuo free?').click()
  await expect(page.locator('details[open] p')).toContainText('no watermark')
  const footer = page.getByRole('contentinfo')
  await expect(footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/MeerUzairWasHere/banner-duo',
  )
  await expect(footer.getByRole('link', { name: 'Meer Uzair' })).toHaveAttribute(
    'href',
    'https://github.com/MeerUzairWasHere',
  )
  await expect(footer.getByRole('link', { name: 'Feedback' })).toHaveAttribute(
    'href',
    process.env.NEXT_PUBLIC_ISSUE_URL || 'https://github.com/MeerUzairWasHere/banner-duo/issues/new',
  )
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const links = await footer.locator('nav').boundingBox()
  const download = await page.locator('.download').boundingBox()
  expect(links!.y + links!.height).toBeLessThan(download!.y)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await footer.getByRole('link', { name: 'About' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About BannerDuo')
  await footer.getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy at BannerDuo')
})

test('counts one visit per UTC day and reports only event names for downloads', async ({ page }) => {
  const events: string[] = []
  page.on('request', (request) => {
    if (!request.url().includes('/api/usage')) return
    expect(new URL(request.url()).search).toBe('')
    expect(request.postData()).toBeNull()
    expect(request.headers().referer ?? '').toBe('')
    events.push(request.headers()['x-bannerduo-event'])
  })
  const first = page.waitForResponse('**/api/usage')
  await page.goto('/')
  expect((await first).status()).toBe(204)
  await page.reload()
  await expect(page.getByText('Fits all views')).toBeVisible()
  expect(events).toEqual(['first-visit'])
  await page.evaluate(() => localStorage.setItem('bannerduo.usage.v1', '2020-01-01'))
  await page.reload()
  await expect.poll(() => events).toEqual(['first-visit', 'return-visit'])
  await page.locator('#headline').fill('My private draft')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  await download
  await expect.poll(() => events).toEqual(['first-visit', 'return-visit', 'download-png'])
  await page.getByRole('button', { name: 'Dismiss GitHub prompt' }).click()
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click()
  await page.getByRole('checkbox').uncheck()
  await page.reload()
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await page.getByRole('link', { name: 'Open editor' }).click()
  await expect(page.locator('#headline')).toHaveValue('My private draft')
  const second = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  await second
  await expect(page.getByRole('status')).toContainText('Download started')
  expect(events).toEqual(['first-visit', 'return-visit', 'download-png'])
})

test('respects Global Privacy Control even when the editor is used', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }),
  )
  const events: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/usage')) events.push(request.url())
  })
  await page.goto('/privacy')
  await expect(page.getByText(/Usage counts are off/)).toBeVisible()
  await expect(page.getByRole('checkbox')).toBeDisabled()
  await page.goto('/')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  await download
  await expect(page.getByText('Download started')).toBeVisible()
  expect(events).toEqual([])
  expect(await page.evaluate(() => localStorage.getItem('bannerduo.usage.v1'))).toBeNull()
})
