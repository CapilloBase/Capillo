import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './base.css'
import Home from './Home.jsx'
import Workspace from './Workspace.jsx'
import Docs, { NotFound } from './Docs.jsx'
import { markets, paths } from './markets.mjs'
import { topic } from './guide.mjs'
const path = location.pathname.split('/').filter(Boolean)
const app = paths.slice(0, -1).some(([, href]) => href === '/' + path[0]) || path[0] === 'dashboard'
const isTrading = ['trade', 'dashboard'].includes(path[0])
const validRoute =
  app &&
  (!path[1] ||
    (isTrading && path.length === 2 && markets.some((m) => m.symbol === path[1].toUpperCase())))
function Root() {
  useEffect(() => {
    if (import.meta.env.PROD && path[0]) {
      const title = validRoute
        ? isTrading
          ? (path[1]?.toUpperCase() || 'ABCD') + ' perpetual'
          : paths.find((p) => p[1] === '/' + path[0])?.[0]
        : path[0] === 'docs'
          ? topic(path[1] || '')?.[2]
          : 'Page not found'
      document.title = (title || 'Page not found') + ' · Capillo'
    }
    const navigate = () => {
      if (location.hash.length > 1)
        document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
    }
    if (location.hash) document.fonts.ready.then(() => requestAnimationFrame(navigate))
  }, [])
  if (!path.length) return <Home />
  if (validRoute) return <Workspace path={path} />
  if (path[0] === 'docs') return <Docs path={path} />
  return <NotFound />
}
createRoot(document.getElementById('root')).render(<Root />)
