// Browser account access only. Calls here never enter the demo ledger or trade engine.
export const wallets = [
  { key: 'metamask', name: 'MetaMask', download: 'https://metamask.io/download/' },
  { key: 'phantom', name: 'Phantom', download: 'https://phantom.com/download' },
]
export const baseChain = {
  chainId: '0x2105',
  chainName: 'Base',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: ['https://mainnet.base.org'],
  blockExplorerUrls: ['https://basescan.org'],
}
export const baseReady = (chain) =>
  String(chain).toLowerCase() === '0x2105' || String(chain) === '8453'
export const validAddress = (value) =>
  typeof value === 'string' && /^0x[0-9a-f]{40}$/i.test(value) && !/^0x0{40}$/i.test(value)
export const shortAddress = (addr) => addr.slice(0, 6) + '…' + addr.slice(-4)
const canRequest = (p) => typeof p?.request === 'function'
const knownKey = (id) => wallets.some((w) => w.key === id)
export function identify({ info, provider } = {}) {
  if (!canRequest(provider)) return
  const rdns = info?.rdns?.toLowerCase?.()
  if (rdns === 'app.phantom' || rdns === 'com.phantom') return 'phantom'
  if (rdns === 'io.metamask' && !provider.isPhantom) return 'metamask'
}
export function legacyProviders(win) {
  const found = {}
  try {
    const eth = win.ethereum
    const known = win.phantom?.ethereum
    const list = Array.isArray(eth?.providers) ? [...eth.providers, eth] : [eth]
    const phantom = canRequest(known) ? known : list.find((p) => canRequest(p) && p.isPhantom)
    const metamask = list.find(
      (p) =>
        canRequest(p) &&
        p !== phantom &&
        p.isMetaMask &&
        !p.isPhantom &&
        !p.isBraveWallet &&
        !p.isRabby &&
        !p.isCoinbaseWallet &&
        !p.isTrust &&
        !p.isFrame,
    )
    if (metamask) found.metamask = metamask
    if (phantom) found.phantom = phantom
  } catch {
    /* Some browsers restrict access to extension objects. */
  }
  return found
}
export function watchProviders(win, onUpdate) {
  const announced = {}
  const refresh = () => {
    const merged = { ...legacyProviders(win), ...announced }
    if (merged.phantom && merged.phantom === merged.metamask) delete merged.metamask
    onUpdate(merged)
  }
  function receive(event) {
    try {
      const key = identify(event.detail)
      if (key && !announced[key]) {
        announced[key] = event.detail.provider
        refresh()
      }
    } catch {
      /* Ignore invalid announcements. Never display a provider's arbitrary HTML or icon. */
    }
  }
  win.addEventListener('eip6963:announceProvider', receive)
  win.addEventListener('ethereum#initialized', refresh)
  win.addEventListener('focus', refresh)
  win.dispatchEvent(new Event('eip6963:requestProvider'))
  refresh()
  const checks = [300, 1600].map((ms) => win.setTimeout(refresh, ms))
  return () => {
    checks.forEach((t) => win.clearTimeout(t))
    win.removeEventListener('eip6963:announceProvider', receive)
    win.removeEventListener('ethereum#initialized', refresh)
    win.removeEventListener('focus', refresh)
  }
}
export function walletMessage(error) {
  switch (Number(error?.code)) {
    case 4001:
      return 'Request declined. You can try again when you’re ready.'
    case 4100:
      return 'Unlock your wallet and allow this site to view the selected account.'
    case -32002:
      return 'A request is already open. Check your wallet, then try again.'
    case 4200:
    case -32601:
      return 'Switch to Base in your wallet, then check the network again.'
    case 4900:
    case 4901:
      return 'The wallet is offline. Reconnect it, then try again.'
    default:
      return 'Couldn’t confirm the account and network. Unlock your wallet, check Base and try again.'
  }
}
export const readAccount = async (provider, ask = false) => {
  const addresses = await provider.request({ method: ask ? 'eth_requestAccounts' : 'eth_accounts' })
  if (!Array.isArray(addresses) || !validAddress(addresses[0])) return null
  return addresses[0]
}
export async function changeNetwork(provider, add = false) {
  // Each call follows an explicit user action in the network step.
  if (add) await provider.request({ method: 'wallet_addEthereumChain', params: [baseChain] })
  else
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: baseChain.chainId }],
    })
}
export function listenWallet(provider, handlers) {
  const bound = []
  for (const [name, fn] of Object.entries(handlers)) {
    if (typeof provider?.on === 'function') {
      provider.on(name, fn)
      bound.push([name, fn])
    }
  }
  return () =>
    bound.forEach(([name, fn]) => (provider.removeListener ?? provider.off)?.call(provider, name, fn))
}
const slot = 'capillo:wallet:provider'
export function rememberWallet(key) {
  try {
    if (knownKey(key)) sessionStorage.setItem(slot, key)
    else sessionStorage.removeItem(slot)
  } catch {}
}
export function preferredWallet() {
  try {
    const item = sessionStorage.getItem(slot)
    if (knownKey(item)) return item
  } catch {}
  return null
}
