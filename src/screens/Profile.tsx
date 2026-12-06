import React, { useState } from 'react'
import { Icon, StarRow } from '../icons'
import { ListingCard, RequestCard } from '../components'
import { back, navigate, withReturnTo } from '../router'
import { otherParty, rating, useActions, useMyData, useStore } from '../store'
import type { ItemType } from '../types'
import {
  Avatar, Empty, Segment, Sheet, Thumb, deadlineLabel, fmtDateLong, fmtTime, relTime, useToast,
} from '../ui'
import { FavoritesView } from './Favorites'

type Tab = 'listings' | 'requests' | 'liked'

const TYPE_OPTIONS: { value: ItemType; label: React.ReactNode }[] = [
  { value: 'good', label: <><Icon name="box" /> Goods</> },
  { value: 'service', label: <><Icon name="scissors" /> Services</> },
]

export default function Profile({ tab: initialTab }: { tab?: string }) {
  const { me } = useStore()
  const [tab, setTab] = useState<Tab>(initialTab === 'requests' || initialTab === 'liked' ? initialTab : 'listings')

  return (
    <>
      <div className="topbar profile-head">
        <div className="profile-id">
          <h1>{me.name}</h1>
          <Avatar student={me} />
        </div>
        <button className="iconbtn profile-gear" aria-label="Settings" onClick={() => navigate('/settings')}><Icon name="settings" /></button>
      </div>

      <div style={{ textAlign: 'center' }}>
        {me.instagram
          ? (
            <a className="linkbtn" href={`https://instagram.com/${me.instagram}`} target="_blank" rel="noreferrer">
              Instagram @{me.instagram} <Icon name="arrowRight" />
            </a>
          )
          : <button className="linkbtn tiny" onClick={() => navigate('/settings')}>Add your Instagram <Icon name="arrowRight" /></button>}
        <div className="tiny muted" style={{ marginTop: 4 }}>{me.campus} · {me.bio.split('.')[0]}</div>
        <div className="statline">
          <span><span className="strong">{me.successfulTrades}</span> successful trades</span>
          <span className="statdivider" />
          <span><Icon name="star" fill /> <span className="strong">{rating(me).toFixed(1)}</span> rating</span>
        </div>
      </div>

      <div style={{ maxWidth: 300, margin: '12px auto 14px' }}>
        <Segment value={tab} onChange={(v: Tab) => setTab(v)}
          options={[{ value: 'listings', label: 'Listings' }, { value: 'requests', label: 'Requests' }, { value: 'liked', label: 'Likes' }]} />
      </div>

      {tab === 'listings' && <MyListings />}
      {tab === 'requests' && <MyRequests />}
      {tab === 'liked' && <FavoritesView />}
    </>
  )
}

/* ---------------------------- listings ---------------------------- */

function MyListings() {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const [live, setLive] = useState<'live' | 'past'>('live')
  const [type, setType] = useState<ItemType>('good')

  const list = state.posts.filter(p =>
    p.ownerId === state.currentUserId && p.kind === 'listing' && p.type === type &&
    (live === 'live' ? p.status === 'live' : p.status !== 'live'))

  const tradeFor = (postId: string) => state.conversations.find(c =>
    c.trade.status === 'completed' && c.participants.includes(state.currentUserId) &&
    (c.postId === postId || Object.values(c.trade.offers).flat().some(i => i.postId === postId)))

  const noun = type === 'good' ? 'goods' : 'services'
  const single = type === 'good' ? 'good' : 'service'

  return (
    <>
      <Segment value={live} onChange={(v: 'live' | 'past') => setLive(v)}
        options={[{ value: 'live', label: 'Live' }, { value: 'past', label: 'Past' }]} />
      <div style={{ height: 8 }} />
      <Segment value={type} onChange={(v: ItemType) => setType(v)} options={TYPE_OPTIONS} />

      <div className="section-title">My {noun}{live === 'past' ? ' (past)' : ''} ({list.length})</div>

      {live === 'live' ? (
        <div className="grid2">
          {list.map(p => (
            <div key={p.id} className="gcard" role="button" tabIndex={0} onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}
              onKeyDown={e => { if (e.key === 'Enter') navigate(withReturnTo(`/p/${p.id}`, '/profile')) }}>
              <div className="thumb">
                <Thumb post={p} />
                <button className="heart" aria-label={`Edit ${p.title}`}
                  onClick={e => { e.stopPropagation(); navigate(`/compose?edit=${p.id}`) }}><Icon name="pencil" /></button>
              </div>
              <div className="body">
                <div className="title">{p.title}</div>
                <div className="meta">{p.type === 'good' ? p.condition : p.frequency === 'recurring' ? 'Recurring' : 'One-time'}</div>
              </div>
            </div>
          ))}
          <button className="addtile" onClick={() => navigate(`/compose?kind=listing&type=${type}`)}>
            <span style={{ fontSize: 26 }} aria-hidden><Icon name="plus" /></span>
            Add {single}
          </button>
        </div>
      ) : (
        <>
          {list.length === 0 && <Empty icon="folder" title={`No past ${noun}`} note="Traded and ended listings show up here." />}
          {list.map(p => {
            const t = p.status === 'traded' ? tradeFor(p.id) : undefined
            return (
              <div key={p.id} className="card rowcard">
                <button onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}><Thumb post={p} size="sample" /></button>
                <div className="grow">
                  <button className="strong" style={{ textAlign: 'left' }} onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}>{p.title}</button>
                  <div className="tiny muted clamp2" style={{ margin: '3px 0 8px' }}>{p.description}</div>
                  <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                    <span className="chip">{p.status === 'traded' ? 'Traded' : 'Ended'}</span>
                    <button className="btn sm" onClick={() => { actions.relist(p.id); toast('Relisted — it is live again') }}>Relist</button>
                    {t && <button className="btn sm" onClick={() => navigate(`/c/${t.id}`)}>View trade</button>}
                  </div>
                </div>
              </div>
            )
          })}
        </>
      )}
    </>
  )
}

/* ---------------------------- requests ---------------------------- */

function MyRequests() {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const [status, setStatus] = useState<'open' | 'closed'>('open')
  const [type, setType] = useState<ItemType>('good')

  const list = state.posts.filter(p =>
    p.ownerId === state.currentUserId && p.kind === 'request' && p.status === status && p.type === type)

  const replies = (postId: string) =>
    state.conversations.filter(c => c.postId === postId && c.participants.includes(state.currentUserId)).length

  return (
    <>
      <Segment value={status} onChange={(v: 'open' | 'closed') => setStatus(v)}
        options={[{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }]} />
      <div style={{ height: 8 }} />
      <Segment value={type} onChange={(v: ItemType) => setType(v)} options={TYPE_OPTIONS} />
      <div style={{ height: 12 }} />

      {list.length === 0 && (
        <Empty icon="file" title={`No ${status} ${type === 'good' ? 'goods' : 'service'} requests`}
          note={status === 'open' ? 'Ask for what you need and say what you can offer.' : undefined} />
      )}

      {list.map(p => (
        <div key={p.id} className="card rowcard">
          <button onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}><Thumb post={p} size="sample" /></button>
          <div className="grow">
            <div className="between" style={{ alignItems: 'flex-start' }}>
              <button className="strong" style={{ textAlign: 'left' }} onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}>{p.title}</button>
              <button className="iconbtn" aria-label={`Edit ${p.title}`} onClick={() => navigate(`/compose?edit=${p.id}`)}><Icon name="pencil" /></button>
            </div>
            <div className="chips" style={{ margin: '2px 0 8px' }}>
              {p.neededBy
                ? <span className="chip warn"><Icon name="calendar" /> {deadlineLabel(p.neededBy)}</span>
                : <span className="chip ghost">No deadline</span>}
              <span className="chip"><Icon name="swap" /> {replies(p.id)} {replies(p.id) === 1 ? 'reply' : 'replies'}</span>
            </div>
            <div className="tiny muted" style={{ marginBottom: 8 }}>Can offer: {p.tradeOptions.join(', ') || '—'}</div>
            {status === 'open'
              ? <button className="btn sm danger" onClick={() => { actions.closeRequest(p.id); toast('Request closed') }}>Close</button>
              : <button className="btn sm" onClick={() => { actions.reopenRequest(p.id); toast('Request reopened') }}>Reopen</button>}
          </div>
        </div>
      ))}

      <button className="btn block" style={{ marginTop: 8 }} onClick={() => navigate(`/compose?kind=request&type=${type}`)}>
        + New request
      </button>
    </>
  )
}

/* ---------------------------- wishlists ---------------------------- */

export function Wishlists() {
  const data = useMyData()
  const actions = useActions()
  const toast = useToast()
  const [adding, setAdding] = useState<string | null>(null)
  const [newList, setNewList] = useState(false)
  const [text, setText] = useState('')
  const [name, setName] = useState('')

  return (
    <>
      <div className="between" style={{ margin: '12px 0' }}>
        <span className="tiny muted">Things you are hoping to find</span>
        <button className="btn sm" onClick={() => setNewList(true)}>+ New list</button>
      </div>

      {data.wishlists.length === 0 && <Empty icon="star" title="No wishlists yet" note="Keep a list of what you are hunting for." />}

      {data.wishlists.map(w => (
        <div key={w.id} className="card">
          <div className="between">
            <div className="strong">{w.name}</div>
            <button className="btn sm danger" onClick={() => { actions.deleteWishlist(w.id); toast('List deleted') }}>Delete</button>
          </div>
          <div style={{ marginTop: 8 }}>
            {w.items.length === 0 && <div className="tiny muted">Nothing on this list yet.</div>}
            {w.items.map(i => (
              <div key={i.id} className="row" style={{ padding: '6px 0' }}>
                <input type="checkbox" checked={i.done} onChange={() => actions.toggleWishlistItem(w.id, i.id)}
                  aria-label={`Mark ${i.text} as found`} style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ textDecoration: i.done ? 'line-through' : 'none', color: i.done ? 'var(--ink-3)' : undefined }}>{i.text}</div>
                  {i.note && <div className="tiny muted">{i.note}</div>}
                </div>
                <button className="iconbtn" aria-label={`Remove ${i.text}`} onClick={() => actions.removeWishlistItem(w.id, i.id)}><Icon name="x" /></button>
              </div>
            ))}
          </div>
          <button className="btn sm dashed block" style={{ marginTop: 8 }} onClick={() => setAdding(w.id)}>+ Add item</button>
        </div>
      ))}

      <Sheet open={!!adding} onClose={() => setAdding(null)} title="Add to wishlist">
        <div className="row">
          <input type="text" value={text} onChange={e => setText(e.target.value)} placeholder="Standing mirror" aria-label="Wishlist item" />
          <button className="btn primary sm" disabled={!text.trim()}
            onClick={() => { actions.addWishlistItem(adding!, text.trim()); setText(''); setAdding(null); toast('Added') }}>Add</button>
        </div>
        <div style={{ height: 12 }} />
      </Sheet>

      <Sheet open={newList} onClose={() => setNewList(false)} title="New wishlist">
        <div className="row">
          <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Dorm glow-up" aria-label="Wishlist name" />
          <button className="btn primary sm" disabled={!name.trim()}
            onClick={() => { actions.addWishlist(name.trim()); setName(''); setNewList(false); toast('List created') }}>Create</button>
        </div>
        <div style={{ height: 12 }} />
      </Sheet>
    </>
  )
}

/* ---------------------------- trades ---------------------------- */

export function TradeHistory() {
  const { state } = useStore()
  const me = state.currentUserId
  const done = state.conversations
    .filter(c => c.participants.includes(me) && c.trade.status === 'completed')
    .sort((a, b) => (b.trade.completedAt || '').localeCompare(a.trade.completedAt || ''))
  const upcoming = state.conversations.filter(c => c.participants.includes(me) && c.trade.status === 'confirmed')

  return (
    <div style={{ marginTop: 12 }}>
      {upcoming.length > 0 && (
        <>
          <div className="label" style={{ marginBottom: 8 }}>Confirmed upcoming</div>
          {upcoming.map(c => {
            const other = state.students.find(s => s.id === otherParty(c, me))
            return (
              <button key={c.id} className="card row" style={{ width: '100%', textAlign: 'left' }} onClick={() => navigate(`/c/${c.id}`)}>
                <Avatar student={other} size="sm" />
                <div style={{ flex: 1 }}>
                  <div className="strong tiny">{other?.name}</div>
                  <div className="tiny muted">
                    <Icon name="pin" /> {c.trade.meetup?.location} · {fmtDateLong(c.trade.meetup?.date || '')}, {fmtTime(c.trade.meetup?.time || '')}
                  </div>
                </div>
                <span className="chip accent">Confirmed</span>
              </button>
            )
          })}
          <div className="divider" />
        </>
      )}

      <div className="label" style={{ marginBottom: 8 }}>Completed trades</div>
      {done.length === 0 && <Empty icon="swap" title="No completed trades yet" note="Finish an exchange and it shows up here." />}

      {done.map(c => {
        const other = state.students.find(s => s.id === otherParty(c, me))
        const mine = c.trade.offers[me] || []
        const theirs = c.trade.offers[otherParty(c, me)] || []
        const myRating = c.trade.ratings.find(r => r.by === me)
        return (
          <div key={c.id} className="card">
            <div className="row">
              <Avatar student={other} size="sm" />
              <div style={{ flex: 1 }}>
                <div className="strong">{other?.name}</div>
                <div className="tiny muted">{c.trade.completedAt ? relTime(c.trade.completedAt) : ''}</div>
              </div>
              <span className="chip accent">Completed</span>
            </div>
            <div className="tiny" style={{ marginTop: 8 }}>
              <span className="muted">You gave</span> <span className="strong">{mine.map(i => i.label).join(', ') || '—'}</span><br />
              <span className="muted">You got</span> <span className="strong">{theirs.map(i => i.label).join(', ') || '—'}</span>
            </div>
            <div className="between" style={{ marginTop: 10 }}>
              <span className="tiny muted">
                {myRating ? <>You rated <StarRow n={myRating.stars} /></> : 'Not rated yet'}
              </span>
              <button className="btn sm" onClick={() => navigate(`/c/${c.id}`)}>
                {myRating ? 'View trade' : 'Leave a rating'}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ---------------------------- public profile ---------------------------- */

export function PublicProfile({ userId }: { userId: string }) {
  const { state } = useStore()
  const actions = useActions()
  const student = state.students.find(s => s.id === userId)
  const [tab, setTab] = useState<'listings' | 'requests'>('listings')

  if (!student) return <Empty icon="alert" title="Student not found" />
  if (student.id === state.currentUserId) return <Profile />

  const live = state.posts.filter(p => p.ownerId === userId && p.kind === 'listing' && p.status === 'live')
  const reqs = state.posts.filter(p => p.ownerId === userId && p.kind === 'request' && p.status === 'open')

  const message = () => {
    const target = live[0] || reqs[0]
    if (!target) return
    const id = actions.openConversation(target.id, userId)
    navigate(`/c/${id}`)
  }

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
        <h1 style={{ fontSize: 17 }}>{student.name}</h1>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}><Avatar student={student} size="lg" /></div>
        <h2 style={{ margin: '8px 0 2px' }}>{student.name}</h2>
        <div className="tiny muted">{student.campus} · {student.homeArea}</div>
        {student.instagram && (
          <a className="tiny linkbtn" href={`https://instagram.com/${student.instagram}`} target="_blank" rel="noreferrer">
            <Icon name="instagram" /> @{student.instagram}
          </a>
        )}
        <p className="muted" style={{ fontSize: 14 }}>{student.bio}</p>
        <div className="statbar">
          <div className="stat"><div className="n">{student.successfulTrades}</div><div className="l">Successful trades</div></div>
          <div className="statdivider" />
          <div className="stat"><div className="n"><Icon name="star" fill /> {rating(student).toFixed(1)}</div><div className="l">Rating</div></div>
        </div>
        <button className="btn sm primary" style={{ marginTop: 10 }} onClick={message} disabled={!live.length && !reqs.length}>
          Message {student.name.split(' ')[0]}
        </button>
      </div>

      <div style={{ height: 14 }} />
      <Segment value={tab} onChange={(v: 'listings' | 'requests') => setTab(v)}
        options={[{ value: 'listings', label: `Live listings (${live.length})` }, { value: 'requests', label: `Requests (${reqs.length})` }]} />
      <div style={{ height: 12 }} />

      {tab === 'listings' && (
        live.length === 0
          ? <Empty icon="box" title="No live listings" />
          : <div className="grid2">{live.map(p => <ListingCard key={p.id} post={p} returnTo={`/u/${userId}`} />)}</div>
      )}
      {tab === 'requests' && (
        reqs.length === 0
          ? <Empty icon="file" title="No open requests" />
          : reqs.map(p => (
            <RequestCard key={p.id} post={p} returnTo={`/u/${userId}`} action={
              <button className="btn sm primary" onClick={() => {
                const id = actions.openConversation(p.id, userId)
                navigate(`/c/${id}`)
              }}>Reply</button>
            } />
          ))
      )}
    </>
  )
}
