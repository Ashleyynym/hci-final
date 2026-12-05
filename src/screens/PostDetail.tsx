import { ListingCard, SaveHeart } from '../components'
import { back, navigate } from '../router'
import { isSaved, rating, useActions, useMyData, useStore } from '../store'
import type { Post } from '../types'
import { Avatar, Empty, Thumb, deadlineLabel, fmtDate, relTime, useToast } from '../ui'

const ACCEPT_LABEL: Record<string, string> = {
  goods: 'Accepts goods only',
  services: 'Accepts services only',
  both: 'Accepts goods or services',
}

export default function PostDetail({ postId }: { postId: string }) {
  const { state } = useStore()
  const actions = useActions()
  const data = useMyData()
  const toast = useToast()

  const post = state.posts.find(p => p.id === postId)
  if (!post) {
    return (
      <>
        <div className="topbar"><button className="iconbtn" onClick={back} aria-label="Back">‹</button><h1>Not found</h1></div>
        <Empty icon="🫥" title="This post is gone" note="It may have been deleted." />
      </>
    )
  }

  const owner = state.students.find(s => s.id === post.ownerId)!
  const mine = post.ownerId === state.currentUserId
  const saved = isSaved(data, post.id)
  const otherLive = state.posts.filter(p =>
    p.ownerId === owner.id && p.id !== post.id && p.kind === 'listing' && p.status === 'live')

  const message = (tab?: 'trade') => {
    const id = actions.openConversation(post.id, owner.id)
    navigate(`/c/${id}${tab ? '?tab=trade' : ''}`)
  }

  const statusChip = post.kind === 'request'
    ? (post.status === 'open' ? null : <span className="chip">Closed</span>)
    : post.status === 'live' ? null
      : <span className="chip">{post.status === 'traded' ? 'Traded' : 'Ended'}</span>

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back">‹</button>
        <h1 style={{ fontSize: 17 }}>{post.title}</h1>
        <SaveHeart post={post} inline />
      </div>

      <Thumb post={post} size="hero" />

      <div className="between" style={{ marginTop: 12, alignItems: 'flex-start' }}>
        <h2 style={{ margin: 0, fontSize: 21, letterSpacing: '-.01em' }}>{post.title}</h2>
        <div className="chips" style={{ justifyContent: 'flex-end' }}>
          {statusChip}
          {post.kind === 'listing' && (
            <span className="chip accent">{post.frequency === 'recurring' ? '🔁 Recurring' : '📅 One-time'}</span>
          )}
          {post.kind === 'request' && (
            post.neededBy
              ? <span className="chip warn">🗓 {deadlineLabel(post.neededBy)}</span>
              : <span className="chip">No deadline</span>
          )}
        </div>
      </div>

      <div className="chips" style={{ marginTop: 8 }}>
        <span className="chip">{post.kind === 'request' ? 'Request' : 'Listing'}</span>
        <span className="chip">{post.category}</span>
        {post.condition && <span className="chip">{post.condition}</span>}
        {post.pickupArea && <span className="chip">📍 {post.pickupArea}</span>}
      </div>

      {/* poster */}
      <div className="card" style={{ marginTop: 12 }}>
        <div className="row">
          <Avatar student={owner} />
          <div className="grow" style={{ flex: 1 }}>
            <div className="strong">{owner.name}</div>
            <div className="tiny muted">
              {owner.campus} · ★ {rating(owner).toFixed(1)} · {owner.successfulTrades} trades
            </div>
            {post.social && (
              <a className="tiny linkbtn" href={`https://instagram.com/${post.social}`} target="_blank" rel="noreferrer">
                📷 @{post.social}
              </a>
            )}
          </div>
          <button className="btn sm" onClick={() => navigate(mine ? '/profile' : `/u/${owner.id}`)}>View profile</button>
        </div>
      </div>

      <p style={{ color: 'var(--ink-2)', whiteSpace: 'pre-wrap' }}>{post.description}</p>

      <div className="divider" />

      {post.kind === 'listing' && post.acceptKind && (
        <div className="row" style={{ marginBottom: 10 }}>
          <span aria-hidden>✅</span><span className="strong">{ACCEPT_LABEL[post.acceptKind]}</span>
        </div>
      )}

      <div className="label">{post.kind === 'request' ? 'They can offer in return' : 'Trade options'}</div>
      <div className="chips" style={{ margin: '8px 0 4px' }}>
        {post.tradeOptions.length === 0 && <span className="tiny muted">Open to suggestions</span>}
        {post.tradeOptions.map(t => <span key={t} className="chip lg">{t}</span>)}
      </div>
      {post.openToOther && <div className="tiny muted">…and open to other offers</div>}

      <div className="tiny muted" style={{ marginTop: 12 }}>
        Posted {relTime(post.createdAt)}{post.neededBy ? ` · needed by ${fmtDate(post.neededBy)}` : ''}
      </div>

      <div style={{ height: 16 }} />

      {mine ? (
        <div className="btnrow">
          <button className="btn" onClick={() => navigate(`/compose?edit=${post.id}`)}>Edit post</button>
          {post.kind === 'listing' && post.status === 'live' && (
            <button className="btn danger" onClick={() => { actions.endListing(post.id); toast('Listing ended') }}>End listing</button>
          )}
          {post.kind === 'listing' && post.status !== 'live' && (
            <button className="btn primary" onClick={() => { actions.relist(post.id); toast('Relisted') }}>Relist</button>
          )}
          {post.kind === 'request' && post.status === 'open' && (
            <button className="btn danger" onClick={() => { actions.closeRequest(post.id); toast('Request closed') }}>Close request</button>
          )}
          {post.kind === 'request' && post.status === 'closed' && (
            <button className="btn primary" onClick={() => { actions.reopenRequest(post.id); toast('Request reopened') }}>Reopen</button>
          )}
        </div>
      ) : (
        <div className="btnrow">
          <button className="btn primary" onClick={() => message('trade')}>
            {post.kind === 'request' ? 'Offer a trade' : 'Propose a swap'}
          </button>
          <button className="btn" onClick={() => message()}>Message</button>
        </div>
      )}

      <button
        className="btn block"
        style={{ marginTop: 8 }}
        onClick={() => { actions.toggleSave(post.id); toast(saved ? 'Removed from favorites' : 'Saved to favorites') }}
      >
        {saved ? '❤️ Saved' : '🤍 Save to favorites'}
      </button>

      {otherLive.length > 0 && (
        <>
          <div className="section-title">More from {owner.name.split(' ')[0]}</div>
          <div className="grid2">
            {otherLive.slice(0, 4).map(p => <ListingCard key={p.id} post={p} />)}
          </div>
        </>
      )}
    </>
  )
}
