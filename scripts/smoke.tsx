/**
 * Renders every screen with the seeded data and fails on any React error.
 * Catches crashes the state-level checks in verify.ts cannot see.
 *
 *   npm run smoke
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import App from '../src/App'
import { inboxTab } from '../src/logic'
import { seedState } from '../src/seed'
import { StoreProvider, useStore } from '../src/store'

function MigrationProbe() {
  const { state } = useStore()
  const amber = state.students.find(student => student.id === 'amber')
  const legacyWishlists = (state.userData.amber as typeof state.userData.amber & { wishlists?: unknown[] }).wishlists
  return (
    <span data-migration-probe>
      {`${state.version}|${amber?.classYear}|${amber?.major}|${legacyWishlists ? 'wishlist-retained' : 'wishlist-removed'}`}
    </span>
  )
}

const ROUTES = [
  '/listings', '/requests', '/compose', '/compose?kind=request&type=service', '/compose?edit=p-gel', '/compose?edit=r-chair-amber',
  '/inbox', '/profile', '/profile?tab=requests', '/profile?tab=liked',
  '/favorites', '/trades', '/settings',
  '/p/p-lamp', '/p/p-gel', '/p/p-gradphotos', '/p/r-chair-amber', '/p/r-tripod-leo', '/p/does-not-exist',
  '/u/max', '/u/leo', '/u/amber',
  '/c/c-max', '/c/c-nina', '/c/c-priya', '/c/c-jordan', '/c/c-leo', '/c/nope',
  '/c/c-leo/offer', '/c/c-max/offer', '/c/c-max/pick/amber', '/c/c-max/pick/max',
  '/c/c-max/sent', '/c/c-nina/accepted', '/c/c-nina/meetup', '/c/c-nina/meetup-sent',
  '/c/c-priya/confirmed', '/c/c-priya/receipt', '/c/c-priya/rate', '/c/c-priya/done',
  '/published/p-lamp', '/c/c-max/pick/amber?select=p-lamp', '/p/p-lamp?returnTo=%2Ffavorites',
]

let failures = 0
const SYSTEM_UPDATE_PREVIEW = 'Trade update: meetup confirmed at the Student Union entrance on Friday at 5 PM.'
for (const route of ROUTES) {
  ;(globalThis as any).window.location.hash = '#' + route
  let seededInbox = false
  let seededLegacyProfile = false
  try {
    if (route === '/inbox') {
      const state = seedState()
      const existing = state.conversations.find(c => inboxTab(c) === 'active')
      if (!existing) throw new Error('seed must include a conversation')
      state.conversations.push({ ...existing, id: 'empty-inbox-smoke', messages: [] })
      state.conversations.push({
        ...existing,
        id: 'system-update-smoke',
        messages: [{ id: 'system-update-message', senderId: 'system', text: SYSTEM_UPDATE_PREVIEW, at: existing.createdAt }],
      })
      globalThis.localStorage.setItem('campus-swap:v1', JSON.stringify(state))
      seededInbox = true
    }
    if (route === '/profile') {
      const state = seedState()
      state.version = 20
      state.students.forEach(student => {
        student.classYear = ''
        student.major = ''
      })
      const legacyStudent = state.students.find(student => student.id === 'amber') as typeof state.students[number] & { campus?: string }
      legacyStudent.campus = "UVA '28"
      const legacyUserData = state.userData.amber as typeof state.userData.amber & { wishlists?: unknown }
      legacyUserData.wishlists = [{ name: 'Old wishlist' }]
      globalThis.localStorage.setItem('campus-swap:v1', JSON.stringify(state))
      seededLegacyProfile = true
    }
    const html = renderToString(
      <StoreProvider>
        <App />
        {route === '/profile' && <MigrationProbe />}
      </StoreProvider>,
    )
    if (!html.includes('class="screen"')) throw new Error('screen did not render')
    if (route === '/inbox' && html.includes('No messages yet')) {
      throw new Error('empty conversations should not appear in the active inbox')
    }
    if (route === '/inbox' && (!html.includes('inbox-preview-update') || !html.includes(SYSTEM_UPDATE_PREVIEW))) {
      throw new Error('system update previews should not truncate their message')
    }
    if (route === '/favorites' && (
      !html.includes('class="underline-tabs"') ||
      !html.includes('>Goods</button>') ||
      !html.includes('>Services</button>') ||
      !html.includes('favorite-goods') ||
      html.includes('favorite-service')
    )) {
      throw new Error('favorites should separate goods and services into tabs')
    }
    if ((route === '/requests' || route === '/profile?tab=requests') &&
      (!html.includes('class="grid2"') || !html.includes('class="gcard"'))) {
      throw new Error('goods requests should render as vertical tiles')
    }
    if (route === '/requests' && (
      !html.includes('class="underline-tabs"') ||
      html.includes('<h1>Requests</h1>') ||
      html.includes('aria-label="Favorites"') ||
      html.includes('placeholder="Can offer"')
    )) {
      throw new Error('requests should match the listings header and tabs without the Can offer filter')
    }
    if (route === '/u/max' && (!html.includes('Likes') || !html.includes('class="profile-tabs"'))) {
      throw new Error('public profiles should use the same icon tabs and include likes')
    }
    if (route === '/profile' && (
      html.includes('Not verified') ||
      !html.includes('class="avatar lg"') ||
      !html.includes('Change profile picture') ||
      !html.includes('profile-offers-button') ||
      !html.includes('profile-stats-sticky') ||
      !html.includes('profile-tabs-sticky') ||
      !html.includes('Class of 2028') ||
      !html.includes('Nails and campus swaps') ||
      html.includes("UVA '28") ||
      !html.includes('data-migration-probe') ||
      !html.includes('23|2028|Undeclared|wishlist-removed') ||
      !html.includes('<span class="tiny strong">Listings</span>') ||
      !html.includes('<span class="tiny strong">Requests</span>') ||
      !html.includes('<span class="tiny strong">Likes</span>') ||
      html.includes('Listings (')
    )) {
      throw new Error('legacy profiles should migrate, and profile tabs should keep plain labels visible')
    }
    if (route === '/profile?tab=requests' && !html.includes('reply-count-button')) {
      throw new Error('request replies should be actionable from the profile')
    }
    if (route === '/settings' && !html.includes('Choose picture')) {
      throw new Error('settings should allow a profile picture to be selected')
    }
    if (route === '/compose?kind=request&type=service' &&
      (!html.includes('Choose from your live listings') || !html.includes('Desk lamp') || !html.includes('Gel manicures'))) {
      throw new Error('request exchange suggestions should come from existing live listings')
    }
    if (route === '/compose?edit=r-chair-amber' &&
      (!html.includes('Choose from your live listings') || !html.includes('Desk lamp') || !html.includes('Gel manicures'))) {
      throw new Error('editing a request should retain its existing offers and show live listing suggestions')
    }
    if (route === '/profile' &&
      html.indexOf('<h1>Amber S.</h1>') < html.indexOf('class="avatar lg"')) {
      throw new Error('the own profile should center its avatar above the name')
    }
    if (route === '/u/max' && (
      html.includes('Not verified') ||
      html.includes('Verified account') ||
      !html.includes('profile-public-stats-sticky') ||
      !html.includes('public-profile-tabs-sticky') ||
      html.includes("UVA '27")
    )) {
      throw new Error('public profiles should not show verification status or campus metadata')
    }
    if (route === '/u/leo' && (
      !html.includes('class="underline-tabs"') ||
      !html.includes('>Goods</button>') ||
      !html.includes('>Services</button>')
    )) {
      throw new Error('public listings and requests should provide Goods and Services tabs')
    }
    if (route === '/settings' && (!html.includes('Class year') || !html.includes('Major') || !html.includes('Bio') || html.includes('Wishlists'))) {
      throw new Error('settings should edit class year, major, and bio and omit wishlists')
    }
    if (route === '/p/p-lamp' && html.includes('Seller:')) {
      throw new Error('listing details should show the poster name without a Seller label')
    }
    if (route === '/p/r-chair-amber' && html.includes('Requester:')) {
      throw new Error('request details should show the poster name without a Requester label')
    }
    if (route === '/c/c-leo' && !html.includes('thread-offer-button')) {
      throw new Error('a conversation without an offer should show the offer action in its header')
    }
    if (route === '/c/c-leo' && !html.includes('thread-user-button')) {
      throw new Error('the conversation header should center a clickable profile name')
    }
    if (route === '/c/c-max' && !html.includes('proposal-toggle')) {
      throw new Error('trade proposals should have a collapse control')
    }
    if (route === '/c/c-leo' && !html.includes('btn sm thread-offer-button')) {
      throw new Error('the make-offer action should use its distinct raised style')
    }
    if (route === '/c/c-max' && html.includes('thread-offer-button')) {
      throw new Error('a conversation with a pending offer should not show the offer action')
    }
    if (route === '/c/c-max' && !html.includes('thread-proposal-card')) {
      throw new Error('a pending proposal should keep its details and actions in the conversation header')
    }
    if (route === '/c/c-max' && (!html.includes('You give') || !html.includes('Counter') || !html.includes('Decline'))) {
      throw new Error('the sticky proposal card should include its details and actions')
    }
    if (route === '/c/c-max' && !html.includes('class="bubble sys"')) {
      throw new Error('system trade updates should render in full-width-wrapping bubbles')
    }
    if (route === '/c/c-max/pick/amber' && !html.includes('Something else')) {
      throw new Error('own listings picker should allow custom offer items')
    }
    if (route === '/c/c-max/pick/max' && html.includes('Something else')) {
      throw new Error('other listings picker should only allow listed items')
    }
    console.log(`  \x1b[32m✓\x1b[0m ${route}  (${html.length} chars)`)
  } catch (e) {
    failures++
    console.log(`  \x1b[31m✗ ${route}\x1b[0m ${(e as Error).message}`)
  } finally {
    if (seededInbox) globalThis.localStorage.removeItem('campus-swap:v1')
    if (seededLegacyProfile) globalThis.localStorage.removeItem('campus-swap:v1')
  }
}

console.log(`\n${failures ? '\x1b[31m' : '\x1b[32m'}${ROUTES.length - failures}/${ROUTES.length} screens rendered\x1b[0m\n`)
process.exit(failures ? 1 : 0)
