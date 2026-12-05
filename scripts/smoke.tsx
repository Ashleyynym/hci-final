/**
 * Renders every screen with the seeded data and fails on any React error.
 * Catches crashes the state-level checks in verify.ts cannot see.
 *
 *   npm run smoke
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import App from '../src/App'
import { StoreProvider } from '../src/store'

const ROUTES = [
  '/listings', '/requests', '/compose', '/compose?kind=request', '/compose?edit=p-gel',
  '/inbox', '/profile', '/profile?tab=requests', '/profile?tab=liked', '/profile?tab=wishlists',
  '/profile?tab=trades', '/favorites', '/trades', '/settings',
  '/p/p-lamp', '/p/p-gel', '/p/r-chair-amber', '/p/does-not-exist',
  '/u/max', '/u/leo', '/u/amber',
  '/c/c-max', '/c/c-max?tab=trade', '/c/c-priya?tab=trade', '/c/c-jordan?tab=trade', '/c/nope',
]

let failures = 0
for (const route of ROUTES) {
  ;(globalThis as any).window.location.hash = '#' + route
  try {
    const html = renderToString(<StoreProvider><App /></StoreProvider>)
    if (!html.includes('tabbar')) throw new Error('no tab bar rendered')
    console.log(`  \x1b[32m✓\x1b[0m ${route}  (${html.length} chars)`)
  } catch (e) {
    failures++
    console.log(`  \x1b[31m✗ ${route}\x1b[0m ${(e as Error).message}`)
  }
}

console.log(`\n${failures ? '\x1b[31m' : '\x1b[32m'}${ROUTES.length - failures}/${ROUTES.length} screens rendered\x1b[0m\n`)
process.exit(failures ? 1 : 0)
