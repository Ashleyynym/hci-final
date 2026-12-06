import { useEffect, useState } from 'react'

export type Route = { parts: string[]; query: URLSearchParams; raw: string }

function parse(): Route {
  const raw = window.location.hash.replace(/^#/, '') || '/listings'
  const [path, qs] = raw.split('?')
  const parts = path.split('/').filter(Boolean)
  return { parts, query: new URLSearchParams(qs || ''), raw }
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  const hash = '#' + (to.startsWith('/') ? to : '/' + to)
  if (opts.replace) window.history.replaceState(null, '', hash)
  else window.location.hash = hash
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

export function withReturnTo(to: string, returnTo: string) {
  return `${to}${to.includes('?') ? '&' : '?'}returnTo=${encodeURIComponent(returnTo)}`
}

export function back() {
  if (window.history.length > 1) window.history.back()
  else navigate('/listings')
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parse)
  useEffect(() => {
    const onChange = () => setRoute(parse())
    window.addEventListener('hashchange', onChange)
    window.addEventListener('popstate', onChange)
    return () => {
      window.removeEventListener('hashchange', onChange)
      window.removeEventListener('popstate', onChange)
    }
  }, [])
  useEffect(() => {
    if (!window.location.hash) window.location.hash = '#/listings'
  }, [])
  return route
}
