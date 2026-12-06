import type { Conversation, Post } from './types'

const norm = (title: string) => title.trim().replace(/^looking\s+for\s+/i, '').toLocaleLowerCase()

/**
 * Tidies posts once a trade is complete, so nobody keeps offering something
 * they have handed over or asking for something they have received.
 *
 * For every item that changed hands:
 *  - the giver's listing for it leaves browse (status "traded"), unless it is a
 *    recurring service, which stays live for the next exchange;
 *  - the receiver's open request for it is closed.
 * Items are matched by the post they point at, or by title for typed-in offers.
 */
export function settleTradePosts(posts: Post[], c: Conversation) {
  const retire = (p: Post | undefined) => {
    if (!p) return
    if (p.kind === 'request') { if (p.status === 'open') p.status = 'closed'; return }
    if ((p.type === 'good' || p.frequency === 'one-time') && p.status === 'live') p.status = 'traded'
  }

  // the post the conversation started from
  retire(posts.find(p => p.id === c.postId))

  const offers = c.trade.proposal ? c.trade.proposal.offers : c.trade.offers
  for (const [giver, items] of Object.entries(offers)) {
    const receiver = c.participants.find(p => p !== giver)
    for (const item of items) {
      const linked = item.postId ? posts.find(p => p.id === item.postId) : undefined
      retire(linked)
      const title = norm(linked?.title || item.label)
      if (!linked) {
        retire(posts.find(p => p.ownerId === giver && p.kind === 'listing' && p.status === 'live' && norm(p.title) === title))
      }
      for (const p of posts) {
        if (p.ownerId === receiver && p.kind === 'request' && p.status === 'open' && norm(p.title) === title) retire(p)
      }
    }
  }
}
