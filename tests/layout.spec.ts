import { test, expect } from '@playwright/test'
import { build } from 'esbuild'
test('24 designs × 40 placements in real canvas including the 168 core combinations', async ({
  page,
}) => {
  await page.goto('/')
  const { outputFiles } = await build({
    entryPoints: ['tests/matrix.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'Checks',
    platform: 'browser',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const result = await page.evaluate('Checks.matrix()')
  expect(result).toEqual({ core: 168, total: 960, errors: [] })
})
