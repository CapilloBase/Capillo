import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createPreview } from '../serve.mjs'
import { guide, guideUrl } from '../src/guide.mjs'
import { markets } from '../src/markets.mjs'
import { socials, socialDestination } from '../src/socials.mjs'
import { mkdir } from 'node:fs/promises'
const server = createPreview().listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port
const issues = [],
  bad = []
let browser, page
const go = async (path) => {
  await page.goto(base + path, { waitUntil: 'load' })
  await page.locator('h1').first().waitFor({ state: 'attached' })
  await page.evaluate(() => document.fonts.ready)
  assert((await page.locator('h1').count()) === 1, 'Expected one heading at ' + path)
  assert(!(await page.title()).includes('LIVE preview'))
}
const button = (name, scope = page) => scope.getByRole('button', { name, exact: true })
const hit = async (name, scope = page) => {
  await button(name, scope).first().click()
}
const dialog = () => page.locator('dialog[open]')
const action = async (name) => hit(name, dialog())
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('capillo:desk:2')))
const price = async (n) => hit(n + '%', dialog())
const tab = async (name) =>
  page.locator('.holdings .deskTabs button').filter({ hasText: name }).click()
const size = async (width, height = 840) => page.setViewportSize({ width, height })
const checkWidth = async () =>
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
    'Page overflow at ' + page.url(),
  )
const newPage = async (width = 1440) => {
  page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(4500)
  page.on('pageerror', (err) => issues.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 180))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) bad.push(r.status() + ' ' + r.url())
  })
  page.on('request', (r) => {
    if (r.url().startsWith('http') && !r.url().startsWith(base + '/')) bad.push('Offsite ' + r.url())
  })
}
try {
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
  await newPage()
  await go('/')
  await page.locator('.roadGrid button').nth(1).click()
  await action('02')
  assert((await dialog().innerText()).includes('Signed orders'))
  await page.keyboard.press('Escape')
  await hit('Gain example')
  assert((await page.locator('.caseBody').innerText()).includes('8.80'))
  await page.locator('.question button').nth(3).click()
  assert.equal(await page.locator('.question button').nth(3).getAttribute('aria-expanded'), 'true')
  await page.locator('.previewBoard').click()
  await page.waitForURL('**/markets')
  await hit('Micro cap')
  assert.equal(await page.locator('.marketTarget').count(), 3)
  await hit('All markets')
  await hit('Next page')
  assert.equal(await page.locator('.marketTarget').count(), 2)
  await hit('Previous page')
  await hit('Unpin ABCD')
  assert(!(await state()).watch.includes('ABCD'))
  await hit('Pin ABCD')
  await hit('Sort by Mark price')
  await page.getByLabel('Filter markets').fill('abcd')
  await page.locator('.marketTarget').click()
  await page.waitForURL('**/trade/ABCD')
  console.log('Home and market board passed')
  const chart = page.locator('.tapePlot')
  assert.equal(await chart.getAttribute('data-interval'), '5m')
  await hit('15m')
  assert.equal(await chart.getAttribute('data-interval'), '15m')
  await hit('Line chart')
  await hit('Anchor')
  await hit('Expand chart')
  await page.locator('.chartFrame.enlarged').waitFor()
  await page.keyboard.press('Escape')
  await hit('Candlesticks')
  await chart.hover()
  await hit('Zoom in')
  assert(Number(await chart.getAttribute('data-bars')) < 72)
  await hit('Reset chart')
  await chart.focus()
  await page.keyboard.press('ArrowLeft')
  assert(
    Number(await chart.getAttribute('aria-valuenow')) <
      Number(await chart.getAttribute('aria-valuemax')),
  )
  await hit('Why this mark?')
  assert((await dialog().innerText()).includes('500.00'))
  await action('Close dialog')
  await hit('Dark mode')
  await hit('Collapse sidebar')
  await hit('Expand sidebar')
  await hit('Light mode')
  await page.keyboard.press('Control+k')
  await dialog().getByLabel('Search markets').fill('Quill')
  assert.equal(await dialog().locator('.ticker').count(), 1)
  await page.keyboard.press('Escape')
  console.log('Chart, shortcuts, theme and navigation passed')
  await hit('Short')
  await hit('Max')
  assert.equal(await page.getByLabel('Margin', { exact: true }).inputValue(), '60')
  await page.getByLabel('Margin', { exact: true }).fill('80')
  assert(await button('Review short').isDisabled())
  await page.getByLabel('Margin', { exact: true }).fill('30')
  await hit('Long')
  await hit('Review long')
  assert((await dialog().innerText()).includes('0.072'))
  await action('Confirm demo long')
  assert.equal((await state()).cash, 969.928)
  await hit('Demo settings')
  await dialog().getByLabel('Advance time').selectOption('1')
  await price('+10')
  await action('Apply settings')
  await hit('Demo settings')
  await dialog().getByText('Use up this hour’s gain allowance').click()
  await action('Apply settings')
  await hit('Trim or close')
  await action('50%')
  await action('Confirm trim')
  let s = await state()
  assert.equal(s.positions[0].size, 45)
  assert(s.claims[0].amount > 0)
  await tab('Claim Desk')
  await hit('Advance demo 1 hour')
  assert.equal((await state()).claims.length, 0)
  await hit('Demo settings')
  await dialog().getByText('Simulate a quote service outage').click()
  await dialog().getByLabel('Session', { exact: true }).selectOption('Frozen')
  await action('Apply settings')
  await hit('Exit at mark')
  assert((await dialog().innerText()).includes('no gain'))
  await action('Confirm direct exit')
  assert(!(await state()).positions.some((p) => p.symbol === 'ABCD'))
  await tab('History')
  await page.locator('.holdings .action').first().click()
  assert((await dialog().innerText()).includes('receipt'))
  await action('Done')
  await hit('Demo settings')
  await action('Reset demo')
  await action('Reset demo')
  assert.equal((await state()).cash, 1000)
  console.log('Opening, gains, trim, direct exit and receipts passed')
  await hit('Limit')
  await page.getByLabel('Limit price').fill('7.80')
  await hit('Review limit order')
  await action('Save trigger')
  await tab('Orders')
  await hit('Review')
  assert(await button('Confirm demo fill', dialog()).isDisabled())
  await action('Adjust simulated price')
  await price('-5')
  await action('Apply settings')
  await hit('Review')
  await action('Confirm demo fill')
  assert.equal((await state()).orders.length, 0)
  assert.equal((await state()).positions[0].symbol, 'ABCD')
  await go('/portfolio')
  assert.equal(await page.locator('.positionTable tbody tr').count(), 3)
  await hit('1W')
  await hit('1M')
  const [file] = await Promise.all([page.waitForEvent('download'), hit('Export activity')])
  assert(file.suggestedFilename().endsWith('.csv'))
  console.log('Limit, portfolio and local export passed')
  await go('/well')
  await hit('Review withdrawal')
  await action('Queue withdrawal')
  await hit('Simulate next mark')
  await price('-5')
  await action('50%')
  await action('Settle requests')
  s = await state()
  assert.equal(s.queue[0].amount, 50)
  assert.equal(s.history[0].size, 47.5)
  await hit('Simulate next mark')
  await action('Settle requests')
  await hit('Deposit')
  await page.getByLabel('Deposit amount').fill('25')
  await hit('Review deposit')
  await action('Queue deposit')
  await hit('Cancel deposit')
  assert.equal((await state()).queue.length, 0)
  await page.getByLabel('Deposit amount').fill('20')
  await hit('Review deposit')
  await action('Queue deposit')
  await hit('Simulate next mark')
  await action('Settle requests')
  assert((await state()).units > 500)
  await go('/ledger')
  await hit('50%')
  await go('/status')
  await hit('Opens paused')
  assert.equal(await page.locator('.dataTable tbody tr').count(), 3)
  await go('/notches')
  await hit('Week 2')
  await go('/docs')
  await page.getByLabel('Search guides').fill('Weekend mode')
  await page.getByLabel('Search guides').press('Enter')
  await page.waitForURL('**/docs/weekend')
  console.log('Pool, ledger, status, points and guide search passed')
  await page.close()
  await newPage(390)
  await go('/')
  await hit('Open menu')
  await page.locator('#main-nav').getByText('Roadmap').click()
  await page.waitForURL('**/#roadmap')
  assert((await page.locator('#roadmap').boundingBox()).y < 120)
  await go('/trade/QLNE')
  await hit('Open navigation')
  await page.getByRole('dialog').getByRole('link', { name: 'Markets', exact: true }).click()
  await page.waitForURL('**/markets')
  await go('/trade/QLNE')
  await hit('Short')
  await hit('Review short')
  await action('Confirm demo short')
  await hit('Trim or close')
  await action('Size')
  await dialog().getByLabel('Size to close').fill('10')
  await action('Close dialog')
  await hit('Demo settings')
  await dialog().getByLabel('Session', { exact: true }).selectOption('Weekend')
  await action('Apply settings')
  await go('/trade')
  assert((await page.locator('.ticketCap').innerText()).includes('62.50'))
  await go('/docs/fees')
  await page.locator('.guideToggle').click()
  assert(await page.getByLabel('Search guides').isVisible())
  console.log('Mobile flows passed')
  await page.close()
  await newPage()
  const urls = [
    '/',
    '/trade',
    '/markets',
    '/dashboard',
    '/portfolio',
    '/well',
    '/ledger',
    '/status',
    '/notches',
    ...markets.map((m) => '/trade/' + m.symbol),
    ...guide.map((g) => guideUrl(g[0])),
  ]
  const links = new Set()
  for (const url of urls) {
    await size(1366, 800)
    await go(url)
    await checkWidth()
    const names = await page
      .locator('a[href]')
      .evaluateAll((l) => l.map((a) => a.getAttribute('href')))
    names.forEach((h) => links.add(h))
    assert(
      !(await page.getByText('Page not found', { exact: true }).count()),
      'Unexpected 404 at ' + url,
    )
    assert(
      await page.evaluate(() =>
        Array.from(document.images).every((i) => i.complete && i.naturalWidth > 0),
      ),
      'Broken image on ' + url,
    )
    await size(390)
    await checkWidth()
    await size(768)
    await checkWidth()
    await size(320)
    await checkWidth()
  }
  for (const l of links) {
    const u = new URL(l, base)
    if (l.startsWith('#')) continue
    if (u.origin !== base) {
      assert(
        socials.some((item) => socialDestination(item) === u.href),
        'Unexpected external link ' + l,
      )
      continue
    }
    assert(urls.includes(u.pathname), 'Unknown destination ' + l)
  }
  assert.deepEqual(issues, [])
  assert.deepEqual(bad, [])
  console.log(
    urls.length +
      ' pages checked for images, titles, links and overflow. No page errors or external requests.',
  )
} catch (e) {
  if (page && !page.isClosed()) {
    await mkdir('test-results', { recursive: true })
    await page.screenshot({ path: 'test-results/last-page.png' })
    console.log(page.url(), issues.slice(0, 2), bad.slice(0, 2))
  }
  throw e
} finally {
  await browser?.close()
  server.close()
}
