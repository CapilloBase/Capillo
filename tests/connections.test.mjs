import test from 'node:test'
import assert from 'node:assert/strict'
import {
  baseReady,
  baseChain,
  identify,
  legacyProviders,
  readAccount,
  listenWallet,
  changeNetwork,
  shortAddress,
  validAddress,
  walletMessage,
} from '../src/wallet.mjs'
import { socials, socialDestination } from '../src/socials.mjs'
const addr = '0x' + 'ab'.repeat(20)
test('Base mainnet is the only accepted connection', () => {
  assert.equal(baseChain.chainId, '0x2105')
  assert.equal(baseChain.nativeCurrency.symbol, 'ETH')
  for (const n of ['0x2105', 8453, '8453']) assert(baseReady(n))
  for (const n of ['0x1', 1, 84532, '0x14a34', null, undefined, '0x2105f']) assert(!baseReady(n))
})
test('Provider selection keeps Phantom separate when both legacy flags are present', () => {
  const phantom = { isMetaMask: true, isPhantom: true, request() {} }
  const metamask = { isMetaMask: true, request() {} }
  const all = legacyProviders({
    ethereum: { providers: [phantom, metamask] },
    phantom: { ethereum: phantom },
  })
  assert.equal(all.metamask, metamask)
  assert.equal(all.phantom, phantom)
  assert.equal(legacyProviders({ ethereum: phantom }).metamask, undefined)
  assert.equal(legacyProviders({ ethereum: { ...metamask, isRabby: true } }).metamask, undefined)
  assert.equal(identify({ info: { rdns: 'io.metamask' }, provider: metamask }), 'metamask')
  assert.equal(identify({ info: { rdns: 'app.phantom' }, provider: phantom }), 'phantom')
  assert.equal(identify({ info: { rdns: 'other.example' }, provider: phantom }), undefined)
  assert.equal(identify({ info: { rdns: 'io.metamask' }, provider: {} }), undefined)
})
test('Two explicit network commands target only Base and never sign a message', async () => {
  const calls = []
  const p = {
    async request(q) {
      calls.push(q)
      return [addr]
    },
  }
  assert.equal(await readAccount(p, true), addr)
  assert.equal(await readAccount(p), addr)
  await changeNetwork(p)
  await changeNetwork(p, true)
  assert.deepEqual(calls, [
    { method: 'eth_requestAccounts' },
    { method: 'eth_accounts' },
    { method: 'wallet_switchEthereumChain', params: [{ chainId: '0x2105' }] },
    { method: 'wallet_addEthereumChain', params: [baseChain] },
  ])
  assert.deepEqual(calls[3].params[0].rpcUrls, ['https://mainnet.base.org'])
})
test('Unsupported, missing and empty account states clear safely', async () => {
  assert.equal(shortAddress(addr), '0xabab…abab')
  for (const val of [
    '0x0000',
    '0x' + '00'.repeat(20),
    '',
    '0x' + 'zz'.repeat(20),
    null,
    {},
    undefined,
  ])
    assert.equal(validAddress(val), false)
  for (const ans of [undefined, [], {}, [null], ['0x0']])
    assert.equal(await readAccount({ request: async () => ans }), null)
  assert.match(walletMessage({ code: 4001 }), /declined/)
  assert.match(walletMessage({ code: -32002 }), /already/)
  assert.match(walletMessage({ code: 4200 }), /Switch to Base/)
})
test('Disconnect removes exactly the listeners registered by the site', () => {
  const handlers = new Map()
  const p = {
    on: (k, fn) => handlers.set(k, fn),
    removeListener: (k, fn) => {
      assert.equal(fn, handlers.get(k))
      handlers.delete(k)
    },
  }
  const stop = listenWallet(p, { chainChanged() {}, accountsChanged() {}, disconnect() {} })
  assert.equal(handlers.size, 3)
  stop()
  assert.equal(handlers.size, 0)
})
test('Each social flag and approved hostname control only its own link', () => {
  const valid = [
    'https://x.com/example',
    'https://t.me/example',
    'https://github.com/example/example',
  ]
  assert.deepEqual(
    socials.map((v) => v.id),
    ['x', 'telegram', 'github'],
  )
  for (const [i, item] of socials.entries()) {
    if (item.comingSoon === false)
      assert(socialDestination(item), 'Live social must have a valid URL')
    assert.equal(socialDestination({ ...item, url: valid[i], comingSoon: true }), null)
    assert.equal(socialDestination({ ...item, url: valid[i], comingSoon: false }), valid[i])
    for (const url of [
      '',
      valid[(i + 1) % 3],
      'https://x.com/',
      'javascript:void(0)',
      'http://x.com/example',
      'https://github.com.example.com/path',
      'https://wrong.example@github.com/page',
      'https://t.me:8080/page',
    ]) {
      assert.equal(socialDestination({ ...item, url, comingSoon: false }), null)
    }
  }
})
