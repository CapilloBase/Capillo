export function Asset({ name = 'USDC', size = 17, label = true }) {
  return (
    <span className="unitBadge">
      <img
        src={'/art/' + name.toLowerCase() + '.svg'}
        width={size}
        height={size}
        alt={label ? '' : name}
      />
      {label && name}
    </span>
  )
}
// Fictional issuers have individual symbols, shared across all market views.
const artwork = [
  'M2 20 10 4h5L7 20zm7.5 0 5.2-10.4 2.5 5.1-2.6 5.3zm8 0 1.1-2.4 1.3 2.4z',
  'M2.8 19V5H7l7 9V5h3.3v14H13L6 10v9zm16-14H21v14h-2.2z',
  'M11.9 2a9.4 9.4 0 1 0 3.1 18.3l-3.6-4.7a4.3 4.3 0 1 1 4.7-3.5l4 5A9.4 9.4 0 0 0 11.9 2zM13 13h4l5 7h-4z',
  'M2 5h5l5 9 5-9h5l-8 15h-4zM9 5h6l-3 5z',
  'M9 2h6v7h7v6h-7v7H9v-7H2V9h7zm1 8v4h4v-4z',
  'M4 4H21L18 8H4zM4 10H16L13 14H4zM4 16H11L8 20H4z',
  'M11 4H5v6h6a3 3 0 0 0 0-6zm4 8H5v8h10a4 4 0 0 0 0-8zM18 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4',
  'M3 5h18v4H3zm3 6h12v3H6zm4 5h4v5h-4z',
  'M12 2 22 12 12 22 2 12zm0 5-5 5 5 5 5-5zM10 12l2-2 2 2-2 2z',
  'M2 20 8 4h4l-6 16zM9 20l6-16h4l-6 16zm7 0 4-10 2 5-2 5z',
]
export function Insignia({ m }) {
  return (
    <span className="symbol" style={{ background: m.color }} aria-hidden="true">
      <svg width="72%" height="72%" viewBox="0 0 24 24">
        <path d={artwork[m.index]} fill="white" fillRule="evenodd" />
      </svg>
    </span>
  )
}
