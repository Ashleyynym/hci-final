import React from 'react'
import { Icon } from './icons'
import { navigate, withReturnTo } from './router'
import { isSaved, useActions, useMyData, useStore } from './store'
import type { Post } from './types'
import { Heart, Thumb, deadlineLabel, relTime } from './ui'
import { useToast } from './ui'

export function SaveHeart({ post, inline }: { post: Post; inline?: boolean }) {
  const data = useMyData()
  const actions = useActions()
  const toast = useToast()
  const on = isSaved(data, post.id)
  return (
    <Heart
      inline={inline}
      on={on}
      onClick={() => {
        actions.toggleSave(post.id)
        toast(on ? 'Removed from favorites' : 'Saved to favorites · Ungrouped')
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
      {post.openToOther && <span className="chip ghost">Open to others</span>}
    </div>
  )
}

/** Grid card used in the Listings browse views. */
export function ListingCard({ post, returnTo = '/listings' }: { post: Post; returnTo?: string }) {
  const { state } = useStore()
  const owner = state.students.find(s => s.id === post.ownerId)
  const target = withReturnTo(`/p/${post.id}`, returnTo)
  return (
    <div className="gcard" onClick={() => navigate(target)} role="button" tabIndex={0}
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
        <div className="meta">
          <span className="label">Open to</span><br />
          {post.tradeOptions.join(' · ') || 'Any fair offer'}{post.openToOther && post.tradeOptions.length ? ' · or other offers' : ''}
        </div>
        <div className="tiny muted" style={{ marginTop: 'auto', paddingTop: 4 }}>{owner?.name} · {relTime(post.createdAt)}</div>
      </div>
    </div>
  )
}

/** Wide row card used for service listings (image sample left, details right). */
export function ServiceRowCard({ post, returnTo = '/listings' }: { post: Post; returnTo?: string }) {
  const { state } = useStore()
  const owner = state.students.find(s => s.id === post.ownerId)
  const target = withReturnTo(`/p/${post.id}`, returnTo)
  return (
    <div className="card rowcard srow" role="button" tabIndex={0}
      onClick={() => navigate(target)}
      onKeyDown={e => { if (e.key === 'Enter') navigate(target) }}>
      <Thumb post={post} size="sample" />
      <div className="grow">
        <div className="between" style={{ alignItems: 'flex-start' }}>
          <div className="strong" style={{ fontSize: 16 }}>{post.title}</div>
          <SaveHeart post={post} inline />
        </div>
        <div style={{ margin: '4px 0 7px' }}>
          <span className="chip accent"><Icon name={post.frequency === 'recurring' ? 'repeat' : 'calendar'} /> {post.frequency === 'recurring' ? 'Recurring' : 'One-time'}</span>
        </div>
        <div className="label" style={{ marginBottom: 4 }}>Open to</div>
        <TradeChips post={post} max={3} />
        <div className="tiny muted" style={{ marginTop: 7 }}>{owner?.name} · {relTime(post.createdAt)}</div>
      </div>
    </div>
  )
}

/** Wide card used in the Requests browse views. */
export function RequestCard({ post, action, returnTo = '/requests' }: { post: Post; action?: React.ReactNode; returnTo?: string }) {
  const { state } = useStore()
  const owner = state.students.find(s => s.id === post.ownerId)
  const target = withReturnTo(`/p/${post.id}`, returnTo)
  return (
    <div className="card">
      <div className="rowcard" onClick={() => navigate(target)} role="button" tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter') navigate(target) }} style={{ cursor: 'pointer' }}>
        <div style={{ position: 'relative' }}><Thumb post={post} size="sm" /></div>
        <div className="grow">
          <div className="between" style={{ alignItems: 'flex-start' }}>
            <div className="strong" style={{ fontSize: 15 }}>{post.title}</div>
          </div>
          <div style={{ marginTop: 5 }}>
            {post.neededBy
              ? <span className="chip warn"><Icon name="calendar" /> {deadlineLabel(post.neededBy)}</span>
              : <span className="chip ghost">No deadline</span>}
          </div>
          <div className="tiny muted" style={{ marginTop: 6 }}>{owner?.name} · {relTime(post.createdAt)}</div>
        </div>
        <SaveHeart post={post} inline />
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
