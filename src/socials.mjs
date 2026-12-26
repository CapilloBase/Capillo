// Before release, verify each official Capillo page URL with the owner.
// Set url and change only that row's comingSoon to false after confirmation.
export const socials = [
  { id: 'x', label: 'X', url: '', comingSoon: true },
  { id: 'telegram', label: 'Telegram', url: '', comingSoon: true },
  { id: 'github', label: 'GitHub', url: '', comingSoon: true },
]
const domains = {
  x: ['x.com', 'www.x.com'],
  telegram: ['t.me', 'telegram.me'],
  github: ['github.com', 'www.github.com'],
}
export function socialDestination({ id, url, comingSoon }) {
  if (comingSoon !== false || !url) return null
  try {
    const dest = new URL(url)
    if (
      dest.protocol !== 'https:' ||
      !domains[id]?.includes(dest.hostname) ||
      dest.username ||
      dest.password ||
      dest.port ||
      !dest.pathname.slice(1).trim() ||
      dest.pathname.startsWith('//')
    )
      return null
    return dest.href
  } catch {
    return null
  }
}
