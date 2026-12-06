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
  '/listings', '/requests', '/compose', '/compose?kind=request&type=service', '/compose?edit=p-gel',
  '/inbox', '/profile', '/profile?tab=requests', '/profile?tab=liked',
  '/favorites', '/trades', '/wishlists', '/settings',
  '/p/p-lamp', '/p/p-gel', '/p/p-gradphotos', '/p/r-chair-amber', '/p/r-tripod-leo', '/p/does-not-exist',
  '/u/max', '/u/leo', '/u/amber',
  '/c/c-max', '/c/c-nina', '/c/c-priya', '/c/c-jordan', '/c/c-leo', '/c/nope',
  '/c/c-leo/offer', '/c/c-max/offer', '/c/c-max/pick/amber', '/c/c-max/pick/max',
  '/c/c-max/sent', '/c/c-nina/accepted', '/c/c-nina/meetup', '/c/c-nina/meetup-sent',
  '/c/c-priya/confirmed', '/c/c-priya/receipt', '/c/c-priya/rate', '/c/c-priya/done',
  '/published/p-lamp', '/c/c-max/pick/amber?select=p-lamp', '/p/p-lamp?returnTo=%2Ffavorites',
]

let failures = 0
for (const route of ROUTES) {
  ;(globalThis as any).window.location.hash = '#' + route
  try {
    const html = renderToString(<StoreProvider><App /></StoreProvider>)
    if (!html.includes('class="screen"')) throw new Error('screen did not render')
    console.log(`  \x1b[32m✓\x1b[0m ${route}  (${html.length} chars)`)
  } catch (e) {
    failures++
    console.log(`  \x1b[31m✗ ${route}\x1b[0m ${(e as Error).message}`)
  }
}

console.log(`\n${failures ? '\x1b[31m' : '\x1b[32m'}${ROUTES.length - failures}/${ROUTES.length} screens rendered\x1b[0m\n`)
process.exit(failures ? 1 : 0)
