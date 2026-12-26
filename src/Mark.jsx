export const geometry = 'M0 30H30V60A30 30 0 0 1 60 90H0ZM90 60H60V30A30 30 0 0 1 30 0H90Z'
export function Mark({ size = 32 }) {
  return (
    <svg viewBox="0 0 90 90" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d={geometry} />
    </svg>
  )
}
export function Logo() {
  return (
    <a className="wordmark" href="/" aria-label="Capillo home">
      <Mark />
      Capillo
    </a>
  )
}
