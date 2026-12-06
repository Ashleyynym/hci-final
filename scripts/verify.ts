/**
 * End-to-end check of the two flows that matter, driven through the exact
 * state logic the screens use (src/logic.ts) with a JSON round-trip standing
 * in for a page refresh.
 *
 *   npm run verify
 */
import { L, queryRequests, queryListings, rating, otherParty, uid, inboxTab, tradeBadge } from '../src/logic'
import { migrateDemoConversationExamples, migrateDemoTradeOptions, seedState, SCHEMA_VERSION } from '../src/seed'
import type { AppState } from '../src/types'

let failures = 0
let checks = 0

function check(label: string, cond: boolean, detail = '') {
  checks++
  if (cond) {
    console.log(`  \x1b[32m✓\x1b[0m ${label}`)
  } else {
    failures++
    console.log(`  \x1b[31m✗ ${label}\x1b[0m ${detail}`)
  }
}

/** Stands in for closing and reopening the tab. */
function refresh(state: AppState): AppState {
  const raw = JSON.stringify(state)
  const parsed = JSON.parse(raw) as AppState
  if (parsed.version !== SCHEMA_VERSION) throw new Error('version mismatch on reload')
  return parsed
}

const iso = (daysFromNow: number) => new Date(Date.now() + daysFromNow * 864e5).toISOString().slice(0, 10)

/* ================================================================== */
console.log('\nFlow 1 — publish a request with a deadline, find it, and see it on the profile')
/* ================================================================== */

let s = seedState()
s.currentUserId = 'nina'

const deadline = iso(5)
const requestId = uid('r')
L.createPost(s, {
  kind: 'request', type: 'good', title: 'Looking for a desk chair',
  description: 'Any sturdy chair works, mine finally gave out.',
  category: 'Furniture', images: ['🪑'], tradeOptions: ['Custom cake', 'Posters'],
  openToOther: true, status: 'open', neededBy: deadline,
} as any, requestId)

s = refresh(s)
check('request persists across a refresh', !!s.posts.find(p => p.id === requestId))

// free-text search from the Requests screen
let found = queryRequests(s, { type: 'good', q: 'desk chair' })
check('search for "desk chair" finds it', found.some(p => p.id === requestId), `got ${found.map(p => p.title).join(', ')}`)

// deadline filter + sort
found = queryRequests(s, { type: 'good', needed: 'Within a week', sort: 'Soonest deadline' })
check('"Within a week" deadline filter includes it', found.some(p => p.id === requestId))
check('soonest-deadline sort puts earlier deadlines first', found.every((p, i) =>
  i === 0 || !found[i - 1].neededBy || !p.neededBy || found[i - 1].neededBy! <= p.neededBy!))

const noDeadline = queryRequests(s, { type: 'good', needed: 'No deadline' })
check('"No deadline" filter excludes it', !noDeadline.some(p => p.id === requestId))

// category filter
check('category filter narrows to Furniture',
  queryRequests(s, { type: 'good', category: 'Furniture' }).every(p => p.category === 'Furniture'))

// requests cannot be saved, while listings still can
const groupId = uid('g')
L.addGroup(s, groupId, 'Studio needs')
L.toggleSave(s, requestId)
check('request cannot be added to favorites', !s.userData['nina'].saved.some(x => x.postId === requestId))
L.toggleSave(s, 'p-lamp')
L.moveSaved(s, 'p-lamp', groupId)
s = refresh(s)

const saved = s.userData['nina'].saved.find(x => x.postId === 'p-lamp')
check('listing is saved into a favorites group, after a refresh', saved?.groupId === groupId)
check('the group exists by name', s.userData['nina'].groups.some(g => g.id === groupId && g.name === 'Studio needs'))

// Profile -> My requests
const myOpen = s.posts.filter(p => p.ownerId === 'nina' && p.kind === 'request' && p.status === 'open')
check('appears under Profile → My requests (Open)', myOpen.some(p => p.id === requestId))

// close it, and it moves to the Closed tab and out of browse
L.setStatus(s, requestId, 'closed')
check('closing it moves it out of browse', !queryRequests(s, { type: 'good', q: 'desk chair' }).some(p => p.id === requestId))
check('closed request shows under the Closed tab',
  s.posts.filter(p => p.ownerId === 'nina' && p.kind === 'request' && p.status === 'closed').some(p => p.id === requestId))
L.setStatus(s, requestId, 'open')

/* ================================================================== */
console.log('\nFlow 2 — service listing → profile → propose → agree → meet → complete → rate')
/* ================================================================== */

s = seedState()
s.currentUserId = 'amber'

// open a service listing and its poster's profile
const service = queryListings(s, { type: 'service' }).find(p => p.id === 'p-gradphotos')!
check('Leo\'s grad photo session is live under Services', !!service)
const leo = s.students.find(x => x.id === service.ownerId)!
const leoLiveBefore = s.posts.filter(p => p.ownerId === 'leo' && p.kind === 'listing' && p.status === 'live').length
check('poster profile shows live listings', leoLiveBefore > 0)

// propose a trade from the listing
const convId = L.openConversation(s, service.id, 'leo', uid('c'))
check('messaging the poster opens a conversation tied to the listing',
  s.conversations.find(c => c.id === convId)?.postId === service.id)

L.sendMessage(s, convId, uid('m'), 'Would you trade a grad photo session for a gel set?')
L.setTradeItems(s, convId, 'amber', [{ id: uid('ti'), label: 'Gel manicures', postId: 'p-gel', detail: 'Listing · Recurring' }])
L.setTradeItems(s, convId, 'leo', [{ id: uid('ti'), label: 'Grad photo session', postId: 'p-gradphotos', detail: 'Listing · One-time' }])
L.sendProposal(s, convId, uid('pr'), uid('m'))
s = refresh(s)

let conv = s.conversations.find(c => c.id === convId)!
check('proposal is pending and names both sides', conv.trade.proposal?.status === 'pending'
  && !!conv.trade.proposal?.offers['amber']?.length && !!conv.trade.proposal?.offers['leo']?.length)
check('conversation sits under Negotiating', conv.trade.status === 'negotiating')

// the other side answers
L.switchUser(s, 'leo')
L.respondProposal(s, convId, true, uid('m'))
L.proposeMeetup(s, convId, 'Rotunda steps', iso(2), '15:00', uid('m'))
s = refresh(s)
conv = s.conversations.find(c => c.id === convId)!
check('Leo accepted the proposal', conv.trade.proposal?.status === 'accepted')
check('accepted trade moves to the Accepted tab, waiting on a meetup confirm', inboxTab(conv) === 'accepted' && tradeBadge(conv, 'amber') === 'Suggested meetup')
check('still negotiating until the meetup is confirmed by both', conv.trade.status === 'negotiating')

// back to Amber to confirm
L.switchUser(s, 'amber')
L.confirmMeetup(s, convId, uid('m'))
s = refresh(s)
conv = s.conversations.find(c => c.id === convId)!
check('trade is confirmed once both agreed to the meetup', conv.trade.status === 'confirmed')
check('meetup carries date, time and place',
  conv.trade.meetup?.location === 'Rotunda steps' && !!conv.trade.meetup?.date && conv.trade.meetup?.time === '15:00')

const confirmedInbox = s.conversations.filter(c => c.participants.includes('amber') && c.trade.status === 'confirmed')
check('shows under Inbox → Confirmed upcoming', confirmedInbox.some(c => c.id === convId))
check('no longer under Inbox → Negotiating',
  !s.conversations.filter(c => c.participants.includes('amber') && c.trade.status === 'negotiating').some(c => c.id === convId))

// complete it from both sides
const amberTradesBefore = s.students.find(x => x.id === 'amber')!.successfulTrades
const leoTradesBefore = s.students.find(x => x.id === 'leo')!.successfulTrades

L.markComplete(s, convId, uid('m'), uid('m'))
conv = s.conversations.find(c => c.id === convId)!
check('one side marking complete does not finish the trade', conv.trade.status === 'confirmed')

L.switchUser(s, 'leo')
L.markComplete(s, convId, uid('m'), uid('m'))
s = refresh(s)
conv = s.conversations.find(c => c.id === convId)!
check('trade completes when both sides mark it', conv.trade.status === 'completed')
check('completed trade moves to Archived', inboxTab(conv) === 'archived')

check('both students gained a successful trade',
  s.students.find(x => x.id === 'amber')!.successfulTrades === amberTradesBefore + 1 &&
  s.students.find(x => x.id === 'leo')!.successfulTrades === leoTradesBefore + 1)

check('the one-time service listing moved to Past listings',
  s.posts.find(p => p.id === 'p-gradphotos')!.status === 'traded')
check('the recurring listing stayed live for future exchanges',
  s.posts.find(p => p.id === 'p-gel')!.status === 'live')
check('the traded listing is gone from browse',
  !queryListings(s, { type: 'service' }).some(p => p.id === 'p-gradphotos'))

// ratings
const amberRatingBefore = rating(s.students.find(x => x.id === 'amber')!)
L.rateTrade(s, convId, 5, 'Showed up early, great shots.')   // leo rates amber
L.switchUser(s, 'amber')
L.rateTrade(s, convId, 4, 'Photos took a while but worth it.') // amber rates leo
s = refresh(s)
conv = s.conversations.find(c => c.id === convId)!

check('both ratings are recorded on the trade', conv.trade.ratings.length === 2)
check("the rated student's average moved", rating(s.students.find(x => x.id === 'amber')!) !== amberRatingBefore)
check('a rating can be revised without double counting', (() => {
  const before = s.students.find(x => x.id === 'leo')!.ratingCount
  L.rateTrade(s, convId, 2, 'changed my mind')
  return s.students.find(x => x.id === 'leo')!.ratingCount === before
})())

const history = s.conversations.filter(c => c.participants.includes('amber') && c.trade.status === 'completed')
check('appears in Profile → Trades history', history.some(c => c.id === convId))
check('conversation is out of both inbox tabs',
  !s.conversations.filter(c => c.participants.includes('amber') && ['negotiating', 'confirmed'].includes(c.trade.status))
    .some(c => c.id === convId))
check('the other party resolves correctly from either side',
  otherParty(conv, 'amber') === 'leo' && otherParty(conv, 'leo') === 'amber')

/* ================================================================== */
console.log('\nExtras — seeded state, favorites, listing lifecycle')
/* ================================================================== */

s = seedState()
check('seed has students, posts and conversations',
  s.students.length >= 5 && s.posts.length >= 15 && s.conversations.length >= 5)
check('seed has a negotiating and a confirmed conversation',
  s.conversations.some(c => c.trade.status === 'negotiating') && s.conversations.some(c => c.trade.status === 'confirmed'))
check('seed has a completed trade with ratings',
  s.conversations.some(c => c.trade.status === 'completed' && c.trade.ratings.length === 2))
check('goods and services both have live listings',
  queryListings(s, { type: 'good' }).length > 0 && queryListings(s, { type: 'service' }).length > 0)
check('seeded good listings are one-time only',
  s.posts.filter(p => p.kind === 'listing' && p.type === 'good').every(p => p.frequency === 'one-time'))
check('sample live listing trade options match the owner\'s open requests',
  s.posts.filter(p => p.kind === 'listing' && p.status === 'live').every(post => {
    const requestTitles = new Set(s.posts
      .filter(p => p.kind === 'request' && p.ownerId === post.ownerId && p.status === 'open')
      .map(p => p.title.trim().toLowerCase()))
    return post.tradeOptions.every(option => requestTitles.has(option.trim().toLowerCase()))
  }))
check('sample request options link to the owner\'s live listings',
  s.posts.filter(p => p.kind === 'request' && p.status === 'open').every(post => {
    const listingTitles = new Set(s.posts
      .filter(p => p.kind === 'listing' && p.ownerId === post.ownerId && p.status === 'live')
      .map(p => p.title.trim().toLowerCase()))
    return post.tradeOptions.every(option => listingTitles.has(option.trim().toLowerCase()))
  }))
check('trade options contain no coffee, meal-swipe, or snack examples',
  s.posts.every(post => post.tradeOptions.every(option =>
    !/coffee|meal swipe|snacks/i.test(option))))
check('seeded favorites contain no requests',
  Object.values(s.userData).every(data => data.saved.every(saved => s.posts.find(p => p.id === saved.postId)?.kind !== 'request')))
const legacySeed = seedState()
legacySeed.posts.find(p => p.id === 'p-lamp')!.tradeOptions = ['Meal swipe', 'Coffee']
migrateDemoTradeOptions(legacySeed.posts)
check('legacy demo listing options migrate to profile requests',
  legacySeed.posts.find(p => p.id === 'p-lamp')!.tradeOptions.join(',') === 'Desk chair')
legacySeed.posts.find(p => p.id === 'p-lamp')!.tradeOptions = ['Custom swap']
migrateDemoTradeOptions(legacySeed.posts)
check('migration preserves customized demo listing options',
  legacySeed.posts.find(p => p.id === 'p-lamp')!.tradeOptions.join(',') === 'Custom swap')
legacySeed.userData['amber'].saved.push({ postId: 'r-bike-jordan', groupId: null, savedAt: iso(0) })
L.removeRequestFavorites(legacySeed)
check('migration removes previously saved requests',
  !legacySeed.userData['amber'].saved.some(saved => saved.postId === 'r-bike-jordan'))
const jordanHaircut = legacySeed.posts.find(p => p.id === 'p-haircuts')!
jordanHaircut.tradeOptions = ['Bike', 'Haircut before formal']
const jordanRequest = legacySeed.posts.find(p => p.id === 'r-haircut-jordan')!
jordanRequest.tradeOptions = ['Snacks', 'Laundry pods']
jordanRequest.status = 'open'
migrateDemoTradeOptions(legacySeed.posts)
check('Jordan no longer offers a haircut in exchange for his own haircut request',
  jordanHaircut.tradeOptions.join(',') === 'Chemistry tutor' && jordanRequest.status === 'closed')
const kettleRequest = legacySeed.posts.find(p => p.id === 'r-coffee-sam')!
kettleRequest.title = 'Coffee maker'
migrateDemoTradeOptions(legacySeed.posts)
check('legacy coffee-maker example becomes an electric-kettle request',
  kettleRequest.title === 'Electric kettle')
legacySeed.conversations.find(c => c.id === 'c-max')!.messages[1].text = 'It is! I am open to a meal swipe or coffee for it.'
migrateDemoConversationExamples(legacySeed.conversations)
check('legacy conversation examples no longer mention removed trade options',
  !legacySeed.conversations.find(c => c.id === 'c-max')!.messages[1].text.toLowerCase().includes('coffee'))
check('exchange filter works on listings',
  queryListings(s, { type: 'good', exchange: 'Textbooks' }).every(p => p.tradeOptions.includes('Textbooks')))
check('condition filter works on listings',
  queryListings(s, { type: 'good', condition: 'Like new' }).every(p => p.condition === 'Like new'))

// inbox tabs and badges on the seeded conversations
const seeded = (id: string) => s.conversations.find(c => c.id === id)!
check('seed: Max has an offer waiting under Active', inboxTab(seeded('c-max')) === 'active' && tradeBadge(seeded('c-max'), 'amber') === 'Offer received')
check('seed: the same offer reads Offer sent for Max', tradeBadge(seeded('c-max'), 'max') === 'Offer sent')
check('seed: accepted with a suggested meetup', inboxTab(seeded('c-nina')) === 'accepted' && tradeBadge(seeded('c-nina'), 'amber') === 'Suggested meetup')
check('seed: confirmed meetup under Accepted', inboxTab(seeded('c-priya')) === 'accepted' && tradeBadge(seeded('c-priya'), 'amber') === 'Confirmed')
check('seed: a completed trade retires the typed-in item the giver had listed',
  s.posts.find(p => p.id === 'p-fridge')!.status === 'traded')
check('seed: a completed trade closes the receiver\'s matching request',
  s.posts.find(p => p.id === 'r-bike-jordan')!.status === 'closed')
check('seed: a recurring service stays live after a completed trade',
  s.posts.find(p => p.id === 'p-gel')!.status === 'live')
check('seed: completed trade under Archived', inboxTab(seeded('c-jordan')) === 'archived')
check('seed: plain chat has no badge', tradeBadge(seeded('c-leo'), 'amber') === '')

// counter, then cancel
L.switchUser(s, 'amber')
L.setTradeItems(s, 'c-max', 'max', [{ id: uid('ti'), label: 'Over-ear headphones', postId: 'p-headphones', detail: 'Listing · One-time' }])
L.sendProposal(s, 'c-max', uid('pr'), uid('m'))
check('a counter replaces the pending offer', seeded('c-max').trade.proposal?.by === 'amber' && seeded('c-max').trade.proposal?.offers['max'][0].postId === 'p-headphones')
check('badges read Counter sent / Counter received',
  tradeBadge(seeded('c-max'), 'amber') === 'Counter sent' && tradeBadge(seeded('c-max'), 'max') === 'Counter received')
L.withdrawProposal(s, 'c-max', uid('m'))
check('the sender can cancel a pending offer', seeded('c-max').trade.proposal === null)
check('earlier offers are kept in the history', seeded('c-max').trade.history.length === 2)
check('canceled offers move to Archived', inboxTab(seeded('c-max')) === 'archived' &&
  tradeBadge(seeded('c-max'), 'amber') === 'Cancelled' &&
  seeded('c-max').trade.history.at(-1)?.status === 'cancelled')

// decline a separate pending offer
const declineConvId = L.openConversation(s, 'p-decline-test', 'max', uid('c'))
L.setTradeItems(s, declineConvId, 'amber', [{ id: uid('ti'), label: 'Desk lamp', postId: 'p-lamp' }])
L.setTradeItems(s, declineConvId, 'max', [{ id: uid('ti'), label: 'Over-ear headphones', postId: 'p-headphones' }])
L.sendProposal(s, declineConvId, uid('pr'), uid('m'))
L.switchUser(s, 'max')
L.respondProposal(s, declineConvId, false, uid('m'))
const declined = s.conversations.find(c => c.id === declineConvId)!
check('declined offers move to Archived', inboxTab(declined) === 'archived' &&
  tradeBadge(declined, 'amber') === 'Declined' &&
  declined.trade.history.at(-1)?.status === 'declined')

L.switchUser(s, 'amber')
L.toggleSave(s, 'p-headphones')
check('a new save lands in Ungrouped', s.userData['amber'].saved.find(x => x.postId === 'p-headphones')?.groupId === null)
L.toggleSave(s, 'p-headphones')
check('tapping the heart again unsaves it', !s.userData['amber'].saved.some(x => x.postId === 'p-headphones'))
L.deleteGroup(s, 'g-dorm')
check('deleting a group keeps its posts in Ungrouped',
  s.userData['amber'].saved.some(x => x.postId === 'p-chair' && x.groupId === null))

L.setStatus(s, 'p-lamp', 'ended')
check('ending a listing removes it from browse', !queryListings(s, { type: 'good' }).some(p => p.id === 'p-lamp'))
L.setStatus(s, 'p-lamp', 'live', true)
check('relisting brings it back', queryListings(s, { type: 'good' }).some(p => p.id === 'p-lamp'))

// Custom accepted items publish matching open requests on the same profile.
const customRequestId = uid('r')
const customListingId = uid('p')
L.createPost(s, {
  kind: 'listing', type: 'good', title: 'Desk organizer', description: 'Wooden desk organizer.',
  category: 'Dorm decor', images: ['photos/lamp.jpg'], condition: 'Good', frequency: 'recurring',
  acceptKind: 'both', tradeOptions: ['Coffee grinder'], openToOther: true, status: 'live',
}, customListingId, [{
  id: customRequestId,
  post: {
    kind: 'request', type: 'good', title: 'Coffee grinder', description: 'Looking for Coffee grinder.',
    category: 'Other', images: [], tradeOptions: [], openToOther: true, status: 'open', neededBy: null,
  },
}])
check('custom accepted items create open profile requests',
  s.posts.some(p => p.id === customRequestId && p.kind === 'request' && p.ownerId === 'amber' && p.status === 'open'))
check('goods are normalized to one-time even when created as recurring',
  s.posts.find(p => p.id === customListingId)?.frequency === 'one-time')
L.createPost(s, {
  kind: 'listing', type: 'service', title: 'Tutoring', description: 'Math tutoring.',
  category: 'Tutoring', images: [], frequency: 'one-time', acceptKind: 'both',
  tradeOptions: ['Coffee grinder'], openToOther: true, status: 'live',
}, uid('p'), [{
  id: uid('r'),
  post: {
    kind: 'request', type: 'good', title: 'Coffee grinder', description: 'Looking for Coffee grinder.',
    category: 'Other', images: [], tradeOptions: [], openToOther: true, status: 'open', neededBy: null,
  },
}])
check('reusing an open request does not create a duplicate',
  s.posts.filter(p => p.ownerId === 'amber' && p.kind === 'request' &&
    p.title.toLowerCase() === 'coffee grinder' && p.status === 'open').length === 1)

const reportState = seedState()
L.reportConversation(reportState, {
  id: uid('report'), conversationId: 'c-max', reporterId: 'amber', reason: 'spam', createdAt: new Date().toISOString(),
})
check('a conversation report is saved for its participant',
  reportState.reports?.some(report => report.conversationId === 'c-max' && report.reporterId === 'amber' && report.reason === 'spam') === true)

console.log(`\n${failures ? '\x1b[31m' : '\x1b[32m'}${checks - failures}/${checks} checks passed\x1b[0m\n`)
process.exit(failures ? 1 : 0)
