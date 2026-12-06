import { OpenToOtherOffers, SaveHeart } from '../components'
import { useState } from 'react'
import { Icon } from '../icons'
import { navigate, withReturnTo } from '../router'
import { blockedBetween, otherParty, rating, useActions, useStore } from '../store'
import type { Post } from '../types'
import { Avatar, Empty, Sheet, Thumb, cleanRequestTitle, deadlineLabel, fmtDate, relTime, requestTitle, useToast } from '../ui'

const ACCEPT_LABEL: Record<string, string> = {
  goods: 'Accepts goods only',
  services: 'Accepts services only',
  both: 'Accepts goods or services',
}

/**
 * One detail page, three arrangements taken from the wireframes:
 *  - service listing: poster, description, what they accept, their requests, then the two actions side by side
 *  - good listing:    details, actions stacked, seller, then their requests
 *  - request:         details and deadline, actions stacked, requester, then their listings
 */
/** "First trade with them" or "Traded 2× before"; the second opens the list
 *  of completed trades between you and this person. */
function TradeHistoryNote({ ownerId }: { ownerId: string }) {
  const { state } = useStore()
  const [open, setOpen] = useState(false)
  const me = state.currentUserId
  const owner = state.students.find(s => s.id === ownerId)
  if (!owner || ownerId === me) return null
  const past = state.conversations
    .filter(c => c.trade.status === 'completed' && c.participants.includes(me) && c.participants.includes(ownerId))
    .sort((a, b) => (b.trade.completedAt || b.createdAt).localeCompare(a.trade.completedAt || a.createdAt))
  if (past.length === 0) return <span className="trade-history-note">First trade with them</span>
  const first = owner.name.split(' ')[0]
  const labels = (c: typeof past[number], who: string) => {
    const offers = c.trade.proposal?.offers || c.trade.offers
    return (offers[who] || []).map(i => i.label).join(' + ') || 'Nothing'
  }
  return (
    <>
      <button className="trade-history-note" onClick={e => { e.stopPropagation(); setOpen(true) }}>
        Traded {past.length}× before
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Your trades with ${first}`}>
        <div className="sheet-list">
          {past.map(c => (
            <button key={c.id} className="item" onClick={() => { setOpen(false); navigate(`/c/${c.id}`) }}>
              <Icon name="swap" />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block' }}>{labels(c, me)} for {labels(c, otherParty(c, me))}</span>
                <span className="tiny muted" style={{ display: 'block', fontWeight: 400 }}>
                  You gave · you got{c.trade.completedAt ? ` · ${fmtDate(c.trade.completedAt.slice(0, 10))}` : ''}
                </span>
              </span>
              <Icon name="chevronRight" />
            </button>
          ))}
        </div>
        <div style={{ height: 8 }} />
      </Sheet>
    </>
  )
}

export default function PostDetail({ postId, returnTo }: { postId: string; returnTo?: string }) {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()

  const post = state.posts.find(p => p.id === postId)
  if (!post) {
    return (
      <>
        <div className="topbar"><button className="iconbtn" onClick={() => navigate('/listings', { replace: true })} aria-label="Back to listings"><Icon name="back" /></button><h1>Not found</h1></div>
        <Empty icon="alert" title="This post is gone" note="It may have been deleted." />
      </>
    )
  }

  const owner = state.students.find(s => s.id === post.ownerId)!
  if (blockedBetween(state, state.currentUserId, post.ownerId)) {
    return (
      <>
        <div className="topbar"><button className="iconbtn" onClick={() => navigate('/listings', { replace: true })} aria-label="Back to listings"><Icon name="back" /></button><h1>Unavailable</h1></div>
        <Empty icon="alert" title="This post is unavailable" />
      </>
    )
  }
  const firstName = owner.name.split(' ')[0]
  const tradeHistoryNote = <TradeHistoryNote ownerId={owner.id} />
  const mine = post.ownerId === state.currentUserId
  const isRequest = post.kind === 'request'
  const isService = post.kind === 'listing' && post.type === 'service'
  const profileLink = mine ? '/profile' : `/u/${owner.id}`
  const defaultDestination = isRequest ? '/requests' : '/listings'
  const backDestination = returnTo || defaultDestination
  const currentDetailPath = withReturnTo(`/p/${post.id}`, backDestination)
  const relatedTradePost = (option: string) => {
    const normalize = (value: string) => cleanRequestTitle(value).trim().toLocaleLowerCase()
    const targetKind = isRequest ? 'listing' : 'request'
    const candidates = state.posts.filter(p => p.ownerId === post.ownerId && p.kind === targetKind)
    const exact = candidates.find(p => normalize(p.title) === normalize(option))
    return exact || candidates.find(p =>
      normalize(p.title).includes(normalize(option)) || normalize(option).includes(normalize(p.title)))
  }

  const ownerListings = state.posts.filter(p => p.ownerId === owner.id && p.id !== post.id && p.kind === 'listing' && p.status === 'live')
  const ownerRequests = state.posts.filter(p => p.ownerId === owner.id && p.id !== post.id && p.kind === 'request' && p.status === 'open')

  const message = () => navigate(`/c/${actions.openConversation(post.id, owner.id)}`)
  const offer = () => {
    const convId = actions.openConversation(post.id, owner.id)
    navigate(post.kind === 'listing'
      ? `/c/${convId}/pick/${owner.id}?select=${encodeURIComponent(post.id)}`
      : `/c/${convId}/offer`)
  }

  const available = isRequest ? post.status === 'open' : post.status === 'live'
  const endedBanner = available ? null : (
    <div className="banner warn ended-banner" role="status">
      <Icon name="alert" />
      <span>
        <span className="strong">{isRequest ? 'Request closed' : 'Listing ended'}</span>
        <span style={{ display: 'block' }}>
          {mine
            ? (isRequest ? 'Nobody can reply to it while it is closed.' : 'Nobody can make an offer on it while it is ended.')
            : `${post.status === 'traded' ? 'It has already been traded. ' : ''}You can still message ${firstName}.`}
        </span>
      </span>
    </div>
  )

  const statusChip = isRequest
    ? (post.status === 'open' ? null : <span className="chip">Closed</span>)
    : post.status === 'live' ? null : <span className="chip">{post.status === 'traded' ? 'Traded' : 'Ended'}</span>

  /* ---- blocks ---- */

  const headline = (
    <>
      <Thumb post={post} size="hero" />
      <div className="between" style={{ marginTop: 12, alignItems: 'flex-start' }}>
        <h2 style={{ margin: 0, fontSize: 21, letterSpacing: '-.01em' }}>{isRequest ? requestTitle(post) : post.title}</h2>
        <div className="chips" style={{ justifyContent: 'flex-end' }}>
          {statusChip}
          {!isRequest && <span className="chip accent"><Icon name={post.frequency === 'recurring' ? 'repeat' : 'calendar'} /> {post.frequency === 'recurring' ? 'Recurring' : 'One-time'}</span>}
          {isRequest && (post.neededBy
            ? <span className="chip warn"><Icon name="calendar" /> {deadlineLabel(post.neededBy)}</span>
            : <span className="chip">No deadline</span>)}
        </div>
      </div>
    </>
  )

  const metaChips = (
    <div className="chips" style={{ marginTop: 8 }}>
      {post.condition && <span className="chip">{post.condition}</span>}
      <span className="chip">{post.category}</span>
      {(post.tags || []).map(tag => (
        <button key={tag} className="chip ghost tag-chip" aria-label={`Browse posts tagged ${tag}`}
          onClick={() => navigate(`/${post.kind === 'request' ? 'requests' : 'listings'}?tag=${encodeURIComponent(tag)}&type=${post.type}`)}>
          #{tag}
        </button>
      ))}
    </div>
  )

  const description = <p style={{ color: 'var(--ink-2)', whiteSpace: 'pre-wrap' }}>{post.description}</p>

  const accepts = (
    <>
      {!isRequest && post.acceptKind && (
        <div className="row" style={{ marginBottom: 10 }}>
          <span aria-hidden><Icon name="check" /></span><span className="strong">{ACCEPT_LABEL[post.acceptKind]}</span>
        </div>
      )}
      <div className={isRequest ? 'label' : 'label trade-options-heading'}>{isRequest ? 'Can offer in return' : 'Open to'}</div>
      <div className={`chips${isRequest ? '' : ' trade-options-list'}`} style={{ margin: '8px 0 4px' }}>
        {post.tradeOptions.length === 0 && <span className="tiny muted">Open to suggestions</span>}
        {post.tradeOptions.map(t => {
          const related = relatedTradePost(t)
          return (
            <button key={t} className="chip lg selectable" aria-label={`Open related post for ${t}`}
              onClick={() => navigate(related
                ? withReturnTo(`/p/${related.id}`, currentDetailPath)
                : `/listings?q=${encodeURIComponent(t)}`)}>
              {t} <Icon name="arrowRight" />
            </button>
          )
        })}
      </div>
      {post.openToOther && (
        <OpenToOtherOffers detail />
      )}
    </>
  )

  /** Service layout: compact poster line with the social link and a View profile link. */
  const posterLine = (
    <div className="row" style={{ marginTop: 12 }}>
      <Avatar student={owner} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="strong">{owner.name}</div>
        {post.social
          ? <a className="tiny linkbtn" href={`https://instagram.com/${post.social}`} target="_blank" rel="noreferrer"><Icon name="instagram" /> @{post.social} <Icon name="external" /></a>
          : <div className="tiny muted"><Icon name="star" fill /> {rating(owner).toFixed(1)}</div>}
        {tradeHistoryNote}
      </div>
      <button className="linkbtn tiny" onClick={() => navigate(profileLink)}>View profile <Icon name="arrowRight" /></button>
    </div>
  )

  /** Goods and request layout: poster block with rating. */
  const posterBlock = (
    <div className="row poster-block">
      <button className="poster-block-main" onClick={() => navigate(profileLink)} aria-label={`View ${owner.name}'s profile`}>
        <Avatar student={owner} size="lg" />
        <span>
          <span className="strong" style={{ fontSize: 17, display: 'block' }}>{owner.name}</span>
          <span className="muted" style={{ display: 'block' }}><Icon name="star" fill /> {rating(owner).toFixed(1)} ({owner.ratingCount})</span>
          <span className="tiny muted" style={{ display: 'block' }}>{owner.successfulTrades} trades</span>
        </span>
      </button>
      <span style={{ flex: 1 }} />
      {tradeHistoryNote}
    </div>
  )

  const row = (title: string, list: Post[], sub: (p: Post) => string) => list.length > 0 && (
    <>
      <div className="section-title">{title}</div>
      <div className="hscroll">
        {list.slice(0, 6).map(p => (
          <button key={p.id} className="hcard" onClick={() => navigate(withReturnTo(`/p/${p.id}`, currentDetailPath))}>
            <Thumb post={p} size="sm" />
            <div className="tiny strong">{p.kind === 'request' ? requestTitle(p) : p.title}</div>
            <div className="tiny muted">{sub(p)}</div>
          </button>
        ))}
      </div>
      <div style={{ textAlign: 'right' }}>
        <button className="linkbtn tiny" onClick={() => navigate(profileLink)}>View all</button>
      </div>
    </>
  )
  const requestsRow = row(`${firstName}'s requests`, ownerRequests, p => p.neededBy ? deadlineLabel(p.neededBy) : 'No deadline')
  const listingsRow = row(`${firstName}'s listings`, ownerListings,
    p => p.type === 'good' ? (p.condition || 'Good') : p.frequency === 'recurring' ? 'Recurring' : 'One-time')

  const ownerActions = (
    <div className="btnrow">
      <button className="btn" onClick={() => navigate(`/compose?edit=${post.id}`)}>Edit post</button>
      {!isRequest && post.status === 'live' && (
        <button className="btn danger" onClick={() => { actions.endListing(post.id); toast('Listing ended') }}>End listing</button>
      )}
      {!isRequest && post.status !== 'live' && (
        <button className="btn primary" onClick={() => { actions.relist(post.id); toast('Relisted') }}>Relist</button>
      )}
      {isRequest && post.status === 'open' && (
        <button className="btn danger" onClick={() => { actions.closeRequest(post.id); toast('Request closed') }}>Close request</button>
      )}
      {isRequest && post.status === 'closed' && (
        <button className="btn primary" onClick={() => { actions.reopenRequest(post.id); toast('Request reopened') }}>Reopen</button>
      )}
    </div>
  )

  const posted = (
    <div className="tiny muted" style={{ marginTop: 10 }}>
      Posted {relTime(post.createdAt)}{post.neededBy ? ` · needed by ${fmtDate(post.neededBy)}` : ''}
    </div>
  )

  const topbar = (title: string) => (
    <div className="topbar">
      <button className="iconbtn" onClick={() => navigate(backDestination, { replace: true })} aria-label="Back">
        <Icon name="back" />
      </button>
      <h1 style={{ fontSize: 18 }}>{title}</h1>
      <SaveHeart post={post} inline />
    </div>
  )

  if (isService) {
    return (
      <>
        {topbar(post.title)}
        {endedBanner}
        {headline}
        {posterLine}
        <div className="divider" />
        {description}
        {metaChips}
        <div className="divider" />
        {accepts}
        {requestsRow}
        {listingsRow}
        {posted}
        <div className="divider" />
        {mine ? ownerActions : (
          <div className="btnrow">
            {available && <button className="btn primary" onClick={offer}>Make trade offer</button>}
            <button className="btn" onClick={message}>Message</button>
          </div>
        )}
      </>
    )
  }

  return (
    <>
      {topbar(isRequest ? 'Request details' : 'Listing details')}
      {endedBanner}
      {headline}
      {metaChips}
      {description}
      {accepts}
      {posted}
      <div className="divider" />
      {mine ? ownerActions : (
        <div className="stack" style={{ gap: 8, padding: '0 28px' }}>
          <button className="btn block" onClick={message}>Message {firstName}</button>
          {available && <button className="btn primary block" onClick={offer}>Make trade offer</button>}
        </div>
      )}
      {posterBlock}
      {isRequest ? <>{listingsRow}{requestsRow}</> : <>{requestsRow}{listingsRow}</>}
    </>
  )
}
