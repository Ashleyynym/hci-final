/**
 * Pure state logic. Every mutation the app performs lives here as a function
 * that takes a draft of the whole app state. The React store wraps these; the
 * verification script in scripts/ drives the same functions headlessly, so what
 * gets tested is exactly what the screens run.
 */
import { settleTradePosts } from './settle'
import type { AppState, Conversation, ConversationReport, ID, Post, Student, TradeItem, UserData } from './types'

export const uid = (prefix = 'x') => `${prefix}-${Math.random().toString(36).slice(2, 9)}`
export const nowISO = () => new Date().toISOString()

export const rating = (s: Student) => (s.ratingCount ? s.ratingSum / s.ratingCount : 0)

export function ensureUserData(d: AppState, id: ID): UserData {
  if (!d.userData[id]) d.userData[id] = { saved: [], groups: [] }
  return d.userData[id]
}

export const isSaved = (data: UserData, postId: ID) => data.saved.some(s => s.postId === postId)

export function otherParty(c: { participants: [ID, ID] }, meId: ID): ID {
  return c.participants[0] === meId ? c.participants[1] : c.participants[0]
}

export function unreadCount(c: { messages: { senderId: ID | 'system'; at: string }[]; readAt: Record<ID, string> }, meId: ID) {
  const read = c.readAt[meId] ? new Date(c.readAt[meId]).getTime() : 0
  return c.messages.filter(m => m.senderId !== meId && new Date(m.at).getTime() > read).length
}

export type InboxTab = 'active' | 'accepted' | 'archived'

/** Which inbox tab a conversation belongs to. */
export function inboxTab(c: Conversation): InboxTab {
  if (c.trade.status === 'completed' || c.trade.archiveReason) return 'archived'
  if (c.trade.proposal?.status === 'accepted') return 'accepted'
  return 'active'
}

/** Short status label shown on an inbox row, from one student's point of view. */
export function tradeBadge(c: Conversation, meId: ID): string {
  const t = c.trade
  if (t.status === 'completed') return 'Completed'
  if (t.archiveReason === 'declined') return 'Declined'
  if (t.archiveReason === 'cancelled') return 'Cancelled'
  const p = t.proposal
  if (!p) return ''
  if (p.status === 'accepted') {
    if (t.status === 'confirmed') return 'Confirmed'
    return t.meetup ? 'Suggested meetup' : 'Arrange meetup'
  }
  const isCounter = t.history.some(h => h.by !== p.by)
  if (p.by === meId) return isCounter ? 'Counter sent' : 'Offer sent'
  return isCounter ? 'Counter received' : 'Offer received'
}

export type Notice = { id: string; kind: 'counter' | 'unavailable' | 'relisted' | 'deleted'; text: string; at?: string; to: string }

/** What the bell shows for one student. Worked out from the current state, so
 *  a notice clears itself once it stops being true (the counter is answered,
 *  the favorite is removed). */
export function notificationsFor(state: AppState, meId: ID): Notice[] {
  const out: Notice[] = []
  for (const c of state.conversations) {
    if (!c.participants.includes(meId)) continue
    const otherId = otherParty(c, meId)
    if (blockedBetween(state, meId, otherId)) continue
    const p = c.trade.proposal
    if (p && p.status === 'pending' && p.by !== meId && c.trade.history.some(h => h.by === meId)) {
      const other = state.students.find(s => s.id === otherId)
      out.push({ id: `counter-${p.id}`, kind: 'counter', text: `${other?.name || 'Someone'} countered your offer`, at: p.at, to: `/c/${c.id}` })
    }
  }
  for (const saved of state.userData[meId]?.saved || []) {
    const post = state.posts.find(x => x.id === saved.postId)
    if (!post || post.kind !== 'listing' || blockedBetween(state, meId, post.ownerId)) continue
    if (post.status !== 'live') {
      out.push({ id: `gone-${post.id}`, kind: 'unavailable', text: `${post.title}, an item you liked, is no longer available`, to: `/p/${post.id}` })
    } else if (post.createdAt > saved.savedAt) {
      // relisting stamps the listing with a fresh date, later than when it was saved
      out.push({ id: `back-${post.id}-${post.createdAt}`, kind: 'relisted', text: `${post.title}, an item you favorited, has been relisted`, at: post.createdAt, to: `/p/${post.id}` })
    }
  }
  // a deleted listing is gone from the posts, so its notice is kept on the student's own data
  for (const gone of state.userData[meId]?.deletedNotices || []) {
    out.push({ id: gone.id, kind: 'deleted', text: `${gone.title}, an item you liked, has been deleted`, at: gone.at, to: '/favorites' })
  }
  return out.sort((a, b) => (b.at || '').localeCompare(a.at || ''))
}

/** Bell updates this student has not opened the bell on yet. */
export function unseenNotices(state: AppState, meId: ID): Notice[] {
  const seen = new Set(state.userData[meId]?.seenNotices || [])
  return notificationsFor(state, meId).filter(n => !seen.has(n.id))
}

/* ------------------------------------------------------------------ */
/* browse queries                                                      */
/* ------------------------------------------------------------------ */

/** True when either student has blocked the other. Blocking hides posts both ways. */
export function blockedBetween(state: AppState, a: ID, b: ID) {
  return !!state.userData[a]?.blocked?.includes(b) || !!state.userData[b]?.blocked?.includes(a)
}

export function matchesText(p: Post, q: string) {
  if (!q.trim()) return true
  const hay = [p.title, p.description, p.category, ...(p.tags || []), ...(p.tradeOptions || [])].join(' ').toLowerCase()
  return q.toLowerCase().split(/\s+/).filter(Boolean).every(t => hay.includes(t))
}

export function daysUntil(d: string) {
  const dt = new Date(d + 'T12:00:00').getTime()
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  return Math.round((dt - today.getTime()) / 864e5)
}

export function sortPosts(list: Post[], sort: string) {
  const out = [...list]
  if (sort === 'Oldest first') out.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  else if (sort === 'A to Z') out.sort((a, b) => a.title.localeCompare(b.title))
  else if (sort === 'Soonest deadline') {
    out.sort((a, b) => {
      if (!a.neededBy && !b.neededBy) return b.createdAt.localeCompare(a.createdAt)
      if (!a.neededBy) return 1
      if (!b.neededBy) return -1
      return a.neededBy.localeCompare(b.neededBy)
    })
  } else out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return out
}

export function postedOk(p: Post, filter: string) {
  if (!filter) return true
  const days = (Date.now() - new Date(p.createdAt).getTime()) / 864e5
  if (filter === 'Today') return days < 1
  if (filter === 'This week') return days <= 7
  if (filter === 'This month') return days <= 31
  return true
}

export function neededOk(p: Post, filter: string) {
  if (!filter) return true
  if (filter === 'No deadline') return !p.neededBy
  if (!p.neededBy) return false
  if (filter === 'Has a deadline') return true
  const n = daysUntil(p.neededBy)
  if (filter === 'Within 3 days') return n <= 3
  if (filter === 'Within a week') return n <= 7
  if (filter === 'Within a month') return n <= 31
  return true
}

export const hasTag = (p: Post, tag?: string) =>
  !tag || (p.tags || []).some(t => t.toLocaleLowerCase() === tag.toLocaleLowerCase())

export type ListingQuery = { type: Post['type']; tag?: string; q?: string; category?: string; condition?: string; frequency?: string; exchange?: string; sort?: string }

export function queryListings(state: AppState, f: ListingQuery): Post[] {
  const list = state.posts.filter(p =>
    p.kind === 'listing' && p.status === 'live' && p.type === f.type &&
    !blockedBetween(state, state.currentUserId, p.ownerId) &&
    hasTag(p, f.tag) &&
    matchesText(p, f.q || '') &&
    (!f.category || p.category === f.category) &&
    (!f.condition || p.condition === f.condition) &&
    (!f.frequency || p.frequency === f.frequency) &&
    (!f.exchange || p.tradeOptions.includes(f.exchange)))
  return sortPosts(list, f.sort || 'Newest first')
}

export type RequestQuery = { type: Post['type']; tag?: string; q?: string; category?: string; offer?: string; posted?: string; needed?: string; sort?: string }

export function queryRequests(state: AppState, f: RequestQuery): Post[] {
  const list = state.posts.filter(p =>
    p.kind === 'request' && p.status === 'open' && p.type === f.type &&
    !blockedBetween(state, state.currentUserId, p.ownerId) &&
    hasTag(p, f.tag) &&
    matchesText(p, f.q || '') &&
    (!f.category || p.category === f.category) &&
    (!f.offer || p.tradeOptions.includes(f.offer)) &&
    postedOk(p, f.posted || '') && neededOk(p, f.needed || ''))
  return sortPosts(list, f.sort || 'Soonest deadline')
}

/* ------------------------------------------------------------------ */
/* mutations                                                           */
/* ------------------------------------------------------------------ */

export const L = {
  switchUser(d: AppState, id: ID) { d.currentUserId = id },

  saveProfile(d: AppState, patch: Partial<Student>) {
    const s = d.students.find(x => x.id === d.currentUserId)
    if (s) Object.assign(s, patch)
  },

  reportConversation(d: AppState, report: ConversationReport) {
    const conversation = d.conversations.find(c =>
      c.id === report.conversationId && c.participants.includes(d.currentUserId))
    if (!conversation) throw new Error('Cannot report a conversation you do not participate in.')
    ;(d.reports ||= []).push(report)
  },

  createPost(
    d: AppState,
    post: Omit<Post, 'id' | 'ownerId' | 'createdAt'>,
    id: ID,
    autoRequests: { id: ID; post: Omit<Post, 'id' | 'ownerId' | 'createdAt'> }[] = [],
    autoListings: { id: ID; post: Omit<Post, 'id' | 'ownerId' | 'createdAt'> }[] = [],
  ) {
    const now = nowISO()
    const listing = post.kind === 'listing' && post.type === 'good'
      ? { ...post, frequency: 'one-time' as const }
      : post
    const created = [{ ...listing, id, ownerId: d.currentUserId, createdAt: now } as Post]
    for (const request of autoRequests) {
      const title = request.post.title.trim().replace(/^looking\s+for\s+/i, '').toLocaleLowerCase()
      const alreadyOpen = d.posts.some(p =>
        p.ownerId === d.currentUserId && p.kind === 'request' && p.status === 'open' &&
        p.title.trim().replace(/^looking\s+for\s+/i, '').toLocaleLowerCase() === title)
      if (!alreadyOpen) created.push({ ...request.post, id: request.id, ownerId: d.currentUserId, createdAt: now } as Post)
    }
    for (const listing of autoListings) {
      const title = listing.post.title.trim().toLocaleLowerCase()
      const alreadyLive = d.posts.some(p =>
        p.ownerId === d.currentUserId && p.kind === 'listing' && p.status === 'live' &&
        p.title.trim().toLocaleLowerCase() === title)
      if (!alreadyLive) {
        const normalizedListing = listing.post.type === 'good'
          ? { ...listing.post, frequency: 'one-time' as const }
          : listing.post
        created.push({ ...normalizedListing, id: listing.id, ownerId: d.currentUserId, createdAt: now } as Post)
      }
    }
    d.posts.unshift(...created)
  },

  updatePost(
    d: AppState,
    id: ID,
    patch: Partial<Post>,
    autoRequests: { id: ID; post: Omit<Post, 'id' | 'ownerId' | 'createdAt'> }[] = [],
    autoListings: { id: ID; post: Omit<Post, 'id' | 'ownerId' | 'createdAt'> }[] = [],
  ) {
    const p = d.posts.find(x => x.id === id)
    if (p) {
      const next = { ...p, ...patch }
      const normalizedPatch = next.kind === 'listing' && next.type === 'good'
        ? { ...patch, frequency: 'one-time' as const }
        : patch
      Object.assign(p, normalizedPatch)
    }
    const now = nowISO()
    for (const request of autoRequests) {
      const title = request.post.title.trim().replace(/^looking\s+for\s+/i, '').toLocaleLowerCase()
      const alreadyOpen = d.posts.some(x =>
        x.ownerId === d.currentUserId && x.kind === 'request' && x.status === 'open' &&
        x.title.trim().replace(/^looking\s+for\s+/i, '').toLocaleLowerCase() === title)
      if (!alreadyOpen) {
        d.posts.unshift({ ...request.post, id: request.id, ownerId: d.currentUserId, createdAt: now } as Post)
      }
    }
    for (const listing of autoListings) {
      const title = listing.post.title.trim().toLocaleLowerCase()
      const alreadyLive = d.posts.some(x =>
        x.ownerId === d.currentUserId && x.kind === 'listing' && x.status === 'live' &&
        x.title.trim().toLocaleLowerCase() === title)
      if (!alreadyLive) {
        const normalizedListing = listing.post.type === 'good'
          ? { ...listing.post, frequency: 'one-time' as const }
          : listing.post
        d.posts.unshift({ ...normalizedListing, id: listing.id, ownerId: d.currentUserId, createdAt: now } as Post)
      }
    }
  },

  setStatus(d: AppState, id: ID, status: Post['status'], touch = false) {
    const p = d.posts.find(x => x.id === id)
    if (!p) return
    p.status = status
    if (touch) p.createdAt = nowISO()
  },

  deletePost(d: AppState, id: ID) {
    const post = d.posts.find(p => p.id === id)
    if (post?.kind === 'listing') {
      // tell everyone who had it in their favorites, before it disappears from them
      for (const [userId, u] of Object.entries(d.userData)) {
        if (userId === post.ownerId || !u.saved.some(s => s.postId === id)) continue
        u.deletedNotices = [{ id: `deleted-${id}`, title: post.title, at: nowISO() }, ...(u.deletedNotices || [])].slice(0, 20)
      }
    }
    d.posts = d.posts.filter(p => p.id !== id)
    for (const u of Object.values(d.userData)) u.saved = u.saved.filter(s => s.postId !== id)
  },

  toggleSave(d: AppState, postId: ID, groupId: ID | null = null) {
    const u = ensureUserData(d, d.currentUserId)
    const i = u.saved.findIndex(s => s.postId === postId)
    if (d.posts.find(p => p.id === postId)?.kind === 'request') {
      if (i >= 0) u.saved.splice(i, 1)
      return
    }
    if (i >= 0) u.saved.splice(i, 1)
    else u.saved.unshift({ postId, groupId, savedAt: nowISO() })
  },

  removeRequestFavorites(d: AppState) {
    for (const u of Object.values(d.userData)) {
      u.saved = u.saved.filter(saved => d.posts.find(p => p.id === saved.postId)?.kind !== 'request')
    }
  },

  moveSaved(d: AppState, postId: ID, groupId: ID | null) {
    const s = ensureUserData(d, d.currentUserId).saved.find(x => x.postId === postId)
    if (s) s.groupId = groupId
  },

  removeSaved(d: AppState, postId: ID) {
    const u = ensureUserData(d, d.currentUserId)
    u.saved = u.saved.filter(s => s.postId !== postId)
  },

  /** Opening the bell marks everything currently in it as seen. */
  markNoticesSeen(d: AppState) {
    ensureUserData(d, d.currentUserId).seenNotices = notificationsFor(d, d.currentUserId).map(n => n.id)
  },

  blockUser(d: AppState, userId: ID) {
    if (userId === d.currentUserId) return
    const u = ensureUserData(d, d.currentUserId)
    u.blocked ||= []
    if (!u.blocked.includes(userId)) u.blocked.push(userId)
  },

  unblockUser(d: AppState, userId: ID) {
    const u = ensureUserData(d, d.currentUserId)
    u.blocked = (u.blocked || []).filter(id => id !== userId)
  },

  addGroup(d: AppState, id: ID, name: string) { ensureUserData(d, d.currentUserId).groups.push({ id, name }) },

  renameGroup(d: AppState, id: ID, name: string) {
    const g = ensureUserData(d, d.currentUserId).groups.find(x => x.id === id)
    if (g) g.name = name
  },

  deleteGroup(d: AppState, id: ID) {
    const u = ensureUserData(d, d.currentUserId)
    u.groups = u.groups.filter(g => g.id !== id)
    u.saved.forEach(s => { if (s.groupId === id) s.groupId = null })
  },

  /** Returns the id of the conversation tied to this post, creating it if new. */
  openConversation(d: AppState, postId: ID, withUser: ID, newId: ID): ID {
    const existing = d.conversations.find(
      c => c.postId === postId && c.participants.includes(d.currentUserId) && c.participants.includes(withUser))
    if (existing) return existing.id
    d.conversations.unshift({
      id: newId,
      postId,
      participants: [d.currentUserId, withUser],
      messages: [],
      readAt: { [d.currentUserId]: nowISO() },
      trade: { offers: { [d.currentUserId]: [], [withUser]: [] }, proposal: null, history: [], meetup: null, status: 'negotiating', completedBy: [], ratings: [] },
      createdAt: nowISO(),
    })
    return newId
  },

  sendMessage(d: AppState, convId: ID, msgId: ID, text: string) {
    const c = d.conversations.find(x => x.id === convId)
    if (!c) return
    c.messages.push({ id: msgId, senderId: d.currentUserId, text, at: nowISO() })
    c.readAt[d.currentUserId] = nowISO()
  },

  markRead(d: AppState, convId: ID) {
    const c = d.conversations.find(x => x.id === convId)
    if (c) c.readAt[d.currentUserId] = nowISO()
  },

  setTradeItems(d: AppState, convId: ID, userId: ID, items: TradeItem[]) {
    const c = d.conversations.find(x => x.id === convId)
    if (c && c.trade.status !== 'completed' && !c.trade.archiveReason) c.trade.offers[userId] = items
  },

  sendProposal(d: AppState, convId: ID, proposalId: ID, msgId: ID) {
    const c = d.conversations.find(x => x.id === convId)
    if (!c) return
    const me = d.students.find(s => s.id === d.currentUserId)
    if (c.trade.archiveReason || c.trade.status === 'completed') return
    if (c.trade.proposal) c.trade.history.push(c.trade.proposal)
    c.trade.proposal = {
      id: proposalId, by: d.currentUserId, at: nowISO(), status: 'pending',
      offers: JSON.parse(JSON.stringify(c.trade.offers)),
    }
    c.messages.push({ id: msgId, senderId: 'system', text: `${me?.name} proposed a trade.`, at: nowISO() })
  },

  respondProposal(d: AppState, convId: ID, accept: boolean, msgId: ID) {
    const c = d.conversations.find(x => x.id === convId)
    if (!c || !c.trade.proposal || c.trade.status === 'completed' || c.trade.archiveReason) return
    const me = d.students.find(s => s.id === d.currentUserId)
    c.trade.proposal.status = accept ? 'accepted' : 'declined'
    c.messages.push({ id: msgId, senderId: 'system', text: `${me?.name} ${accept ? 'accepted' : 'declined'} the trade.`, at: nowISO() })
    if (!accept) {
      c.trade.history.push(c.trade.proposal)
      c.trade.proposal = null
      c.trade.archiveReason = 'declined'
    }
  },

  /** The sender pulls back an offer that has not been answered yet. */
  withdrawProposal(d: AppState, convId: ID, msgId: ID) {
    const c = d.conversations.find(x => x.id === convId)
    if (!c || !c.trade.proposal || c.trade.proposal.status !== 'pending' || c.trade.archiveReason) return
    const me = d.students.find(s => s.id === d.currentUserId)
    c.trade.proposal.status = 'cancelled'
    c.trade.history.push(c.trade.proposal)
    c.trade.proposal = null
    c.trade.archiveReason = 'cancelled'
    c.messages.push({ id: msgId, senderId: 'system', text: `${me?.name} cancelled the trade offer.`, at: nowISO() })
  },

  proposeMeetup(d: AppState, convId: ID, location: string, date: string, time: string, msgId: ID) {
    const c = d.conversations.find(x => x.id === convId)
    if (!c) return
    const me = d.students.find(s => s.id === d.currentUserId)
    c.trade.meetup = { location, date, time, proposedBy: d.currentUserId, confirmedBy: [d.currentUserId] }
    c.messages.push({
      id: msgId, senderId: 'system',
      text: `${me?.name} suggested meeting at ${location} on ${date} at ${time}.`, at: nowISO(),
    })
  },

  confirmMeetup(d: AppState, convId: ID, msgId: ID) {
    const c = d.conversations.find(x => x.id === convId)
    if (!c || !c.trade.meetup) return
    if (!c.trade.meetup.confirmedBy.includes(d.currentUserId)) c.trade.meetup.confirmedBy.push(d.currentUserId)
    const both = c.participants.every(p => c.trade.meetup!.confirmedBy.includes(p))
    if (both && c.trade.proposal?.status === 'accepted' && c.trade.status === 'negotiating') {
      c.trade.status = 'confirmed'
      c.messages.push({
        id: msgId, senderId: 'system',
        text: `Meetup confirmed: ${c.trade.meetup.location}, ${c.trade.meetup.date} at ${c.trade.meetup.time}.`, at: nowISO(),
      })
    }
  },

  clearMeetup(d: AppState, convId: ID) {
    const c = d.conversations.find(x => x.id === convId)
    if (!c) return
    c.trade.meetup = null
    if (c.trade.status === 'confirmed') c.trade.status = 'negotiating'
  },

  /** Marks complete for the current user; settles everything once both have. */
  markComplete(d: AppState, convId: ID, msgIdA: ID, msgIdB: ID) {
    const c = d.conversations.find(x => x.id === convId)
    if (!c || c.trade.status === 'completed') return
    const me = d.students.find(s => s.id === d.currentUserId)
    if (!c.trade.completedBy.includes(d.currentUserId)) c.trade.completedBy.push(d.currentUserId)
    c.messages.push({ id: msgIdA, senderId: 'system', text: `${me?.name} marked the exchange complete.`, at: nowISO() })

    if (!c.participants.every(p => c.trade.completedBy.includes(p))) return

    c.trade.status = 'completed'
    c.trade.completedAt = nowISO()
    c.messages.push({ id: msgIdB, senderId: 'system', text: 'Trade completed. Leave a rating when you get a chance.', at: nowISO() })

    for (const pid of c.participants) {
      const s = d.students.find(x => x.id === pid)
      if (s) s.successfulTrades += 1
    }

    // one-time listings move to Past and fulfilled requests close; recurring services stay live
    settleTradePosts(d.posts, c)
  },

  rateTrade(d: AppState, convId: ID, stars: number, text: string) {
    const c = d.conversations.find(x => x.id === convId)
    if (!c) return
    const of = otherParty(c, d.currentUserId)
    const target = d.students.find(s => s.id === of)
    if (!target) return
    const existing = c.trade.ratings.find(r => r.by === d.currentUserId)
    if (existing) {
      target.ratingSum += stars - existing.stars
      existing.stars = stars
      existing.text = text
      existing.at = nowISO()
    } else {
      c.trade.ratings.push({ by: d.currentUserId, of, stars, text, at: nowISO() })
      target.ratingSum += stars
      target.ratingCount += 1
    }
  },
}
