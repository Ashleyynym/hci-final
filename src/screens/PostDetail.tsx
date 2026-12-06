import { OpenToOtherOffers, SaveHeart } from '../components'
import { Icon } from '../icons'
import { navigate, withReturnTo } from '../router'
import { rating, useActions, useStore } from '../store'
import type { Post } from '../types'
import { Avatar, Empty, Thumb, cleanRequestTitle, deadlineLabel, fmtDate, relTime, requestTitle, useToast } from '../ui'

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
  const firstName = owner.name.split(' ')[0]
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
      </div>
      <button className="linkbtn tiny" onClick={() => navigate(profileLink)}>View profile <Icon name="arrowRight" /></button>
    </div>
  )

  /** Goods and request layout: poster block with rating. */
  const posterBlock = (
    <button className="row poster-block" onClick={() => navigate(profileLink)}>
      <Avatar student={owner} size="lg" />
      <div style={{ textAlign: 'left' }}>
        <div className="strong" style={{ fontSize: 17 }}>{owner.name}</div>
        <div className="muted"><Icon name="star" fill /> {rating(owner).toFixed(1)} ({owner.ratingCount})</div>
        <div className="tiny muted">{owner.successfulTrades} trades</div>
      </div>
    </button>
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
            <button className="btn primary" onClick={offer}>Make trade offer</button>
            <button className="btn" onClick={message}>Message</button>
          </div>
        )}
      </>
    )
  }

  return (
    <>
      {topbar(isRequest ? 'Request details' : 'Listing details')}
      {headline}
      {metaChips}
      {description}
      {accepts}
      {posted}
      <div className="divider" />
      {mine ? ownerActions : (
        <div className="stack" style={{ gap: 8, padding: '0 28px' }}>
          <button className="btn block" onClick={message}>Message {firstName}</button>
          <button className="btn primary block" onClick={offer}>Make trade offer</button>
        </div>
      )}
      {posterBlock}
      {isRequest ? <>{listingsRow}{requestsRow}</> : <>{requestsRow}{listingsRow}</>}
    </>
  )
}
