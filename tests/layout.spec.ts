import { test, expect } from '@playwright/test'
import { build } from 'esbuild'
test('60 designs and 16 elements × 40 placements including the 420 core combinations', async ({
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
  expect(result).toEqual({ core: 420, total: 2400, elementChecks: 640, errors: [] })
})
