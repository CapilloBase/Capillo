import { chromium } from 'playwright'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { createPreview } from '../serve.mjs'
import { socials, socialDestination } from '../src/socials.mjs'
// Isolated browser with two in-memory EIP-1193 test providers. No real wallet or RPC is used.
const server = createPreview().listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
let browser
const errors = []
const screenshot = async (p, id) => {
  if (process.env.WALLET_PROOFS)
    await p.screenshot({ path: process.env.WALLET_PROOFS + '/' + id + '.png' })
}
async function page(width, enabled = true) {
  const p = await browser.newPage({ viewport: { width, height: 828 }, reducedMotion: 'reduce' })
  p.setDefaultTimeout(4800)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await p.route('**/*', (r) => {
    if (new URL(r.request().url()).origin !== origin) {
      errors.push('Unexpected request ' + r.request().url())
      return r.abort()
    }
    return r.continue()
  })
  if (enabled)
    await p.addInitScript(() => {
      const log = []
      function mock(id, start, byte) {
        const handlers = {}
        const provider = {
          chain: start,
          account: '0x' + byte.repeat(20),
          reject: 0,
          slow: false,
          on(event, cb) {
            ;(handlers[event] ??= new Set()).add(cb)
          },
          removeListener(event, cb) {
            handlers[event]?.delete(cb)
          },
          emit(event, val) {
            handlers[event]?.forEach((cb) => cb(val))
          },
          async request({ method, params }) {
            log.push([id, method, params])
            if (provider.reject) {
              const code = provider.reject
              provider.reject = 0
              throw Object.assign(new Error('Test refusal'), { code })
            }
            if (provider.slow) {
              provider.slow = false
              await new Promise((ok) => {
                provider.release = ok
              })
            }
            if (method === 'eth_requestAccounts' || method === 'eth_accounts')
              return provider.account ? [provider.account] : []
            if (method === 'eth_chainId') return provider.chain
            if (method === 'wallet_switchEthereumChain' || method === 'wallet_addEthereumChain') {
              if (params[0].chainId !== '0x2105') throw new Error('Wrong target chain')
              provider.chain = '0x2105'
              provider.emit('chainChanged', provider.chain)
              return null
            }
            throw new Error('Unsupported provider operation')
          },
        }
        return provider
      }
      const meta = mock('metamask', '0x1', 'ab'),
        phantom = mock('phantom', '0x2105', 'cd')
      window.probe = { meta, phantom, log }
      const fire = (rdns, provider) =>
        window.dispatchEvent(
          new CustomEvent('eip6963:announceProvider', {
            detail: { info: { name: 'Unused', rdns }, provider },
          }),
        )
      window.addEventListener('eip6963:requestProvider', () => {
        fire('app.phantom', phantom)
        fire('io.metamask', meta)
      })
    })
  return p
}
const hit = (p, name) => p.getByRole('button', { name, exact: true }).click()
const choice = (p, name) => p.locator('.walletList button').filter({ hasText: name }).click()
const text = (p, name) => p.getByText(name, { exact: true }).first().waitFor()
const open = (p) => p.locator('.walletLaunch').click()
const close = (p) => p.keyboard.press('Escape')
const load = async (p, path) => {
  await p.goto(origin + path)
  await p.locator('.walletLaunch').waitFor()
  await p.evaluate(() => document.fonts.ready)
}
const inspect = async (p) => {
  const log = await p.evaluate(() => window.probe.log)
  const allowed = [
    'eth_chainId',
    'eth_requestAccounts',
    'eth_accounts',
    'wallet_switchEthereumChain',
    'wallet_addEthereumChain',
  ]
  assert(
    log.every(([, method]) => allowed.includes(method)),
    'Only account and network calls are allowed',
  )
  const state = await p.evaluate(() => JSON.stringify([localStorage, sessionStorage]))
  assert(!state.includes('0x' + 'ab'.repeat(20)) && !state.includes('0x' + 'cd'.repeat(20)))
}
try {
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
  const absent = await page(390, false)
  await load(absent, '/')
  await open(absent)
  for (const [label, host] of [
    ['MetaMask', 'metamask.io'],
    ['Phantom', 'phantom.com'],
  ]) {
    await choice(absent, label)
    const link = absent.getByRole('link', { name: 'Get ' + label })
    assert.equal(new URL(await link.getAttribute('href')).hostname, host)
    await hit(absent, 'Back to wallets')
  }
  await close(absent)
  for (const path of ['/', '/docs/privacy']) {
    await load(absent, path)
    for (const [i, social] of socials.entries()) {
      const href = socialDestination(social)
      const item = absent.locator('.footIcons button,.footIcons a').nth(i)
      if (href) {
        assert.equal(await item.getAttribute('href'), href)
        assert.equal(await item.getAttribute('target'), '_blank')
      } else {
        assert.equal(await item.getAttribute('href'), null)
        await item.click()
        await text(absent, social.label + ' · Coming soon')
        assert.equal(await item.getAttribute('aria-expanded'), 'true')
        await item.click()
        assert.equal(await item.getAttribute('aria-expanded'), 'false')
        await item.press('Enter')
        await close(absent)
        assert.equal(await item.getAttribute('aria-expanded'), 'false')
      }
    }
  }
  await absent.close()
  console.log('Install guidance, footer toggles and keyboard controls passed.')
  const p = await page(1280)
  await load(p, '/')
  assert.equal((await p.evaluate(() => window.probe.log)).length, 0)
  await open(p)
  assert.equal(await p.getByText('Detected', { exact: true }).count(), 2)
  await p.evaluate(() => {
    window.probe.meta.reject = 4001
  })
  await choice(p, 'MetaMask')
  await p.getByText(/Request declined/).waitFor()
  await p.evaluate(() => {
    window.probe.meta.slow = true
  })
  await choice(p, 'MetaMask')
  await hit(p, 'Cancel')
  await p.evaluate(() => window.probe.meta.release())
  await p.locator('.walletList').waitFor()
  await choice(p, 'MetaMask')
  await p.locator('.walletPrimary').waitFor()
  await screenshot(p, 'switch')
  assert.equal(await p.locator('.walletPrimary').innerText(), 'Switch to Base')
  await p.evaluate(() => {
    window.probe.meta.reject = 4902
  })
  await p.locator('.walletPrimary').click()
  await hit(p, 'Add Base')
  await text(p, 'Wallet connected')
  const add = await p.evaluate(
    () => window.probe.log.find(([, m]) => m === 'wallet_addEthereumChain')[2][0],
  )
  assert.equal(add.chainId, '0x2105')
  assert.equal(add.nativeCurrency.symbol, 'ETH')
  await hit(p, 'Done')
  await p.locator('.walletLaunch.isConnected').waitFor()
  assert.equal(await p.locator('.walletLaunch').innerText(), '0xabab…abab')
  await inspect(p)
  await load(p, '/trade')
  await p.locator('.walletLaunch.isConnected').waitFor()
  assert(!(await p.evaluate(() => window.probe.log)).some(([, m]) => m === 'eth_requestAccounts'))
  const stored = await p.evaluate(() => localStorage.getItem('capillo:desk:2'))
  await p.evaluate(() => {
    const w = window.probe.meta
    w.account = '0x' + '34'.repeat(20)
    w.emit('accountsChanged', [w.account])
  })
  // The test provider starts on Ethereum in every new document. The app must recheck.
  await p.locator('.walletLaunch.wrongNetwork').waitFor()
  await p.evaluate(() => {
    const w = window.probe.meta
    w.chain = '0x2105'
    w.emit('chainChanged', w.chain)
  })
  await text(p, '0x3434…3434')
  await p.evaluate(() => {
    const w = window.probe.meta
    w.chain = '0x1'
    w.emit('chainChanged', '0x1')
  })
  await p.locator('.walletLaunch.wrongNetwork').waitFor()
  await open(p)
  await p.locator('.walletPrimary').click()
  await text(p, 'Wallet connected')
  await hit(p, 'Disconnect')
  await p.locator('.walletList').waitFor()
  assert.equal(await p.evaluate(() => sessionStorage.getItem('capillo:wallet:provider')), null)
  await choice(p, 'Phantom')
  await text(p, 'Wallet connected')
  assert.equal(await p.locator('dialog code').innerText(), '0x' + 'cd'.repeat(20))
  assert.equal(await p.evaluate(() => localStorage.getItem('capillo:desk:2')), stored)
  await p.evaluate(() => {
    window.probe.meta.emit('disconnect', {})
  })
  await text(p, 'Wallet connected')
  await p.evaluate(() => {
    window.probe.phantom.emit('accountsChanged', [])
  })
  await p.locator('.walletList').waitFor()
  await inspect(p)
  await p.close()
  console.log(
    'Dual provider discovery, refusal, cancellation, add/switch Base, tab restore and isolated balances passed.',
  )
  const m = await page(320)
  await load(m, '/trade/ABCD')
  await hit(m, 'Dark mode')
  await open(m)
  await choice(m, 'Phantom')
  await text(m, 'Wallet connected')
  await screenshot(m, 'phoneConnected')
  assert(
    await m.evaluate(
      () =>
        document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth,
    ),
  )
  await m.evaluate(() => window.probe.phantom.emit('disconnect', {}))
  await m.locator('.walletList').waitFor()
  await close(m)
  assert.equal(await m.locator('.walletLaunch').getAttribute('aria-label'), 'Connect wallet')
  await inspect(m)
  await m.close()
  assert.deepEqual(errors, [])
  console.log('Phantom on phone, dark mode, disconnect event and allowed request list passed.')
} finally {
  await browser?.close()
  server.close()
}
