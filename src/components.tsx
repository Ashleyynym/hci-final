import React from 'react'
import { Icon } from './icons'
import { navigate, withReturnTo } from './router'
import { isSaved, useActions, useMyData, useStore } from './store'
import type { Post } from './types'
import { Heart, Sheet, Thumb, deadlineLabel, relTime, requestTitle } from './ui'
import { useToast } from './ui'

/**
 * The "add to group" sheet offered from the saved-to-favorites toast. It is
 * mounted once at the app root, so it is not inside a clickable card, and
 * SaveHeart opens it through this module-level handle.
 */
let openGroupPrompt: (postId: string) => void = () => {}

export function FavoriteGroupPrompt() {
  const { state } = useStore()
  const data = useMyData()
  const actions = useActions()
  const toast = useToast()
  const [postId, setPostId] = React.useState<string | null>(null)
  const [name, setName] = React.useState('')
  React.useEffect(() => {
    openGroupPrompt = id => { setName(''); setPostId(id) }
    return () => { openGroupPrompt = () => {} }
  }, [])
  const post = state.posts.find(p => p.id === postId)
  const close = () => setPostId(null)
  const moveTo = (groupId: string, groupName: string) => {
    if (postId) actions.moveSaved(postId, groupId)
    close()
    toast(`Added to ${groupName}`)
  }
  const createAndMove = () => {
    const n = name.trim()
    if (!n) return
    const existing = data.groups.find(g => g.name.toLocaleLowerCase() === n.toLocaleLowerCase())
    moveTo(existing ? existing.id : actions.addGroup(n), existing ? existing.name : n)
  }
  return (
    <Sheet open={!!postId && !!post} onClose={close} title="Add to a group">
      {post && <div className="tiny muted" style={{ marginBottom: 6 }}>{post.title}</div>}
      <div className="sheet-list">
        {data.groups.map(g => (
          <button key={g.id} className="item" onClick={() => moveTo(g.id, g.name)}>
            <Icon name="folder" /> {g.name}
          </button>
        ))}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="New group name" aria-label="New group name"
          onKeyDown={e => { if (e.key === 'Enter') createAndMove() }} />
        <button className="btn primary sm" onClick={createAndMove} disabled={!name.trim()}>Create</button>
      </div>
      <button className="btn block" style={{ marginTop: 10 }} onClick={close}>Keep ungrouped</button>
      <div style={{ height: 8 }} />
    </Sheet>
  )
}

export function SaveHeart({ post, inline }: { post: Post; inline?: boolean }) {
  const data = useMyData()
  const actions = useActions()
  const toast = useToast()
  if (post.kind === 'request') return null
  const on = isSaved(data, post.id)
  return (
    <Heart
      inline={inline}
      on={on}
      onClick={() => {
        actions.toggleSave(post.id)
        if (on) toast('Removed from favorites')
        else toast('Saved to favorites', { label: 'Add to group', onClick: () => openGroupPrompt(post.id) })
      }}
    />
  )
}

export function TradeChips({ post, max = 3 }: { post: Post; max?: number }) {
  const shown = post.tradeOptions.slice(0, max)
  const extra = post.tradeOptions.length - shown.length
  return (
    <div className="chips">
      {shown.map(t => <span key={t} className="chip">{t}</span>)}
      {extra > 0 && <span className="chip ghost">+{extra}</span>}
      {post.openToOther && (
        <span className="chip accent open-offers-chip">
          <Icon name="swap" />
          <span>Open to other offers</span>
        </span>
      )}
    </div>
  )
}

export function OpenToOtherOffers({ detail = false }: { detail?: boolean }) {
  return (
    <div className={`open-offers${detail ? ' open-offers-detail' : ''}`}>
      <span className="open-offers-icon" aria-hidden><Icon name="swap" /></span>
      <span className="open-offers-copy">
        <span className="open-offers-label">Open to other offers</span>
        {detail && <span className="open-offers-note">Have a different swap in mind? Send a proposal.</span>}
      </span>
    </div>
  )
}

/** Grid card used in the Listings browse views. */
export function ListingCard({ post, returnTo = '/listings' }: { post: Post; returnTo?: string }) {
  const { state } = useStore()
  const owner = state.students.find(s => s.id === post.ownerId)
  const target = withReturnTo(`/p/${post.id}`, returnTo)
  return (
    <div className="gcard listing-card" onClick={() => navigate(target)} role="button" tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter') navigate(target) }}>
      <div className="thumb">
        <Thumb post={post} />
        <SaveHeart post={post} />
      </div>
      <div className="body">
        <div className="title">{post.title}</div>
        <div className="chips">
          {post.type === 'good'
            ? <span className="chip">{post.condition}</span>
            : <span className="chip accent"><Icon name={post.frequency === 'recurring' ? 'repeat' : 'calendar'} /> {post.frequency === 'recurring' ? 'Recurring' : 'One-time'}</span>}
        </div>
        <div className="label">Open to</div>
        <TradeChips post={post} max={3} />
        <div className="tiny muted" style={{ marginTop: 'auto', paddingTop: 4 }}>{owner?.name} · {relTime(post.createdAt)}</div>
      </div>
    </div>
  )
}

/** Wide row card used for service listings (image sample left, details right). */
export function ServiceRowCard({ post, returnTo = '/listings', editable = false, footer }: {
  post: Post
  returnTo?: string
  editable?: boolean
  footer?: React.ReactNode
}) {
  const { state } = useStore()
  const owner = state.students.find(s => s.id === post.ownerId)
  const target = withReturnTo(`/p/${post.id}`, returnTo)
  return (
    <div className="card rowcard srow listing-card" role="button" tabIndex={0}
      onClick={() => navigate(target)}
      onKeyDown={e => { if (e.key === 'Enter') navigate(target) }}>
      <Thumb post={post} size="sample" />
      <div className="grow">
        <div className="between" style={{ alignItems: 'flex-start' }}>
          <div className="strong" style={{ fontSize: 16 }}>{post.title}</div>
          {editable && (
            <button className="iconbtn" aria-label={`Edit ${post.title}`}
              onClick={e => { e.stopPropagation(); navigate(`/compose?edit=${post.id}`) }}>
              <Icon name="pencil" />
            </button>
          )}
        </div>
        <div style={{ margin: '4px 0 7px' }}>
          <span className="chip accent"><Icon name={post.frequency === 'recurring' ? 'repeat' : 'calendar'} /> {post.frequency === 'recurring' ? 'Recurring' : 'One-time'}</span>
        </div>
        <div className="label" style={{ marginBottom: 4 }}>Open to</div>
        <TradeChips post={post} max={3} />
        <div className="tiny muted" style={{ marginTop: 7 }}>{owner?.name} · {relTime(post.createdAt)}</div>
        {footer && <div className="service-row-footer">{footer}</div>}
      </div>
    </div>
  )
}

/** Wide card used in the Requests browse views. */
export function RequestCard({ post, action, returnTo = '/requests' }: { post: Post; action?: React.ReactNode; returnTo?: string }) {
  const { state } = useStore()
  const owner = state.students.find(s => s.id === post.ownerId)
  const target = withReturnTo(`/p/${post.id}`, returnTo)
  if (post.type === 'good') {
    return (
      <div className="gcard">
        <button className="thumb" onClick={() => navigate(target)}><Thumb post={post} /></button>
        <div className="body">
          <button className="title" style={{ textAlign: 'left' }} onClick={() => navigate(target)}>{requestTitle(post)}</button>
          <div className="chips">
            {post.neededBy
              ? <span className="chip warn"><Icon name="calendar" /> {deadlineLabel(post.neededBy)}</span>
              : <span className="chip ghost">No deadline</span>}
          </div>
          <div className="tiny muted">{owner?.name} · {relTime(post.createdAt)}</div>
          <div className="label" style={{ marginBottom: 4 }}>Can offer</div>
          <TradeChips post={post} max={2} />
          {action && <div style={{ marginTop: 'auto' }}>{action}</div>}
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="rowcard" onClick={() => navigate(target)} role="button" tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter') navigate(target) }} style={{ cursor: 'pointer' }}>
        <div style={{ position: 'relative' }}><Thumb post={post} size="sm" /></div>
        <div className="grow">
          <div className="between" style={{ alignItems: 'flex-start' }}>
            <div className="strong" style={{ fontSize: 15 }}>{requestTitle(post)}</div>
          </div>
          <div style={{ marginTop: 5 }}>
            {post.neededBy
              ? <span className="chip warn"><Icon name="calendar" /> {deadlineLabel(post.neededBy)}</span>
              : <span className="chip ghost">No deadline</span>}
          </div>
          <div className="tiny muted" style={{ marginTop: 6 }}>{owner?.name} · {relTime(post.createdAt)}</div>
        </div>
      </div>
      <div className="divider" style={{ margin: '10px -12px' }} />
      <div className="between" style={{ alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <div className="label" style={{ marginBottom: 4 }}>Can offer</div>
          <TradeChips post={post} max={2} />
        </div>
        {action}
      </div>
    </div>
  )
}
