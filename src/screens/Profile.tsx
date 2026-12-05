import { useMemo, useState } from 'react'
import { ListingCard, RequestCard } from '../components'
import { back, navigate } from '../router'
import { otherParty, rating, useActions, useMyData, useStore } from '../store'
import type { ItemType, Post } from '../types'
import {
  Avatar, Empty, Segment, Sheet, Thumb, deadlineLabel, fmtDateLong, fmtTime, relTime, useToast,
} from '../ui'
import { FavoritesView } from './Favorites'

type Tab = 'listings' | 'requests' | 'liked' | 'wishlists' | 'trades'

const TABS: { value: Tab; label: string }[] = [
  { value: 'listings', label: 'Listings' },
  { value: 'requests', label: 'My requests' },
  { value: 'liked', label: 'Liked' },
  { value: 'wishlists', label: 'Wishlists' },
  { value: 'trades', label: 'Trades' },
]

export default function Profile({ tab: initialTab }: { tab?: Tab }) {
  const { state, me } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>(initialTab || 'listings')

  const share = async () => {
    const url = `${location.origin}${location.pathname}#/u/${me.id}`
    try {
      await navigator.clipboard.writeText(url)
      toast('Profile link copied')
    } catch {
      toast(url)
    }
  }

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" aria-label="Settings" onClick={() => navigate('/settings')}>⚙️</button>
        <div className="spacer" />
        <button className="iconbtn" aria-label="Share profile" onClick={share}>🔗</button>
        <button className="iconbtn" aria-label="Inbox" onClick={() => navigate('/inbox')}>🔔</button>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}><Avatar student={me} size="lg" /></div>
        <h1 style={{ margin: '8px 0 2px', fontSize: 24 }}>{me.name}</h1>
        <div className="tiny muted">{me.campus} · {me.bio.split('.')[0]}</div>
        {me.instagram && (
          <a className="tiny linkbtn" href={`https://instagram.com/${me.instagram}`} target="_blank" rel="noreferrer">
            📷 @{me.instagram}
          </a>
        )}
        <div className="statbar">
          <div className="stat"><div className="n">{me.successfulTrades}</div><div className="l">Successful trades</div></div>
          <div className="statdivider" />
          <div className="stat"><div className="n">★ {rating(me).toFixed(1)}</div><div className="l">Rating</div></div>
        </div>
        <button className="btn sm" style={{ marginTop: 8 }} onClick={() => navigate('/settings')}>Edit profile</button>
      </div>

      <div style={{ height: 10 }} />
      <div className="underline-tabs" role="tablist">
        {TABS.map(t => (
          <button key={t.value} role="tab" aria-pressed={tab === t.value} onClick={() => setTab(t.value)}>{t.label}</button>
        ))}
      </div>

      {tab === 'listings' && <MyListings />}
      {tab === 'requests' && <MyRequests />}
      {tab === 'liked' && <FavoritesView />}
      {tab === 'wishlists' && <Wishlists />}
      {tab === 'trades' && <TradeHistory />}
    </>
  )
}

/* ---------------------------- listings ---------------------------- */

function MyListings() {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const [live, setLive] = useState<'live' | 'past'>('live')
  const [type, setType] = useState<'' | ItemType>('')

  const list = state.posts.filter(p =>
    p.ownerId === state.currentUserId && p.kind === 'listing' &&
    (live === 'live' ? p.status === 'live' : p.status !== 'live') &&
    (!type || p.type === type))

  const tradeFor = (postId: string) => state.conversations.find(c =>
    c.trade.status === 'completed' && c.participants.includes(state.currentUserId) &&
    (c.postId === postId || Object.values(c.trade.offers).flat().some(i => i.postId === postId)))

  return (
    <>
      <Segment value={live} onChange={(v: 'live' | 'past') => setLive(v)}
        options={[{ value: 'live', label: 'Live listings' }, { value: 'past', label: 'Past listings' }]} />
      <div className="chips" style={{ margin: '10px 0 12px' }}>
        {[{ v: '', l: 'All' }, { v: 'good', l: 'Goods' }, { v: 'service', l: 'Services' }].map(o => (
          <button key={o.l} className={`chip lg selectable ${type === o.v ? 'selected' : ''}`}
            onClick={() => setType(o.v as any)}>{o.l}</button>
        ))}
      </div>

      {list.length === 0 && (
        <Empty icon={live === 'live' ? '📦' : '🗂'} title={live === 'live' ? 'No live listings' : 'Nothing here yet'}
          note={live === 'live' ? 'Post something you no longer need.' : 'Traded and ended listings show up here.'} />
      )}

      {list.map(p => {
        const t = p.status === 'traded' ? tradeFor(p.id) : undefined
        return (
          <div key={p.id} className="card">
            <div className="rowcard">
              <button onClick={() => navigate(`/p/${p.id}`)}><Thumb post={p} size="sm" /></button>
              <div className="grow">
                <div className="between">
                  <button className="strong" style={{ textAlign: 'left' }} onClick={() => navigate(`/p/${p.id}`)}>{p.title}</button>
                  <span className={`chip ${p.status === 'live' ? 'accent' : ''}`}>
                    {p.status === 'live' ? 'Live' : p.status === 'traded' ? 'Traded' : 'Ended'}
                  </span>
                </div>
                <div className="tiny muted" style={{ marginTop: 3 }}>
                  {p.type === 'good' ? `Good · ${p.condition}` : 'Service'} · {p.frequency === 'recurring' ? 'Recurring' : 'One-time'}
                </div>
                <div className="tiny muted">Posted {relTime(p.createdAt)}</div>
              </div>
            </div>
            <div className="btnrow" style={{ marginTop: 10 }}>
              {p.status === 'live' ? (
                <>
                  <button className="btn sm" onClick={() => navigate(`/compose?edit=${p.id}`)}>Edit</button>
                  <button className="btn sm danger" onClick={() => { actions.endListing(p.id); toast('Listing ended') }}>End listing</button>
                </>
              ) : (
                <>
                  {t && <button className="btn sm" onClick={() => navigate(`/c/${t.id}?tab=trade`)}>View trade</button>}
                  <button className="btn sm primary" onClick={() => { actions.relist(p.id); toast('Relisted — it is live again') }}>Relist</button>
                </>
              )}
            </div>
          </div>
        )
      })}

      <button className="btn dashed block" style={{ marginTop: 6 }} onClick={() => navigate('/compose')}>+ Add listing</button>
    </>
  )
}

/* ---------------------------- requests ---------------------------- */

function MyRequests() {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const [status, setStatus] = useState<'open' | 'closed'>('open')

  const list = state.posts.filter(p =>
    p.ownerId === state.currentUserId && p.kind === 'request' && p.status === status)

  const replies = (postId: string) =>
    state.conversations.filter(c => c.postId === postId && c.participants.includes(state.currentUserId)).length

  return (
    <>
      <Segment value={status} onChange={(v: 'open' | 'closed') => setStatus(v)}
        options={[{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }]} />
      <div style={{ height: 12 }} />

      {list.length === 0 && (
        <Empty icon="📝" title={status === 'open' ? 'No open requests' : 'No closed requests'}
          note={status === 'open' ? 'Ask for what you need and say what you can offer.' : undefined} />
      )}

      {list.map(p => (
        <div key={p.id} className="card">
          <div className="rowcard">
            <button onClick={() => navigate(`/p/${p.id}`)}><Thumb post={p} size="sm" /></button>
            <div className="grow">
              <button className="strong" style={{ textAlign: 'left' }} onClick={() => navigate(`/p/${p.id}`)}>{p.title}</button>
              <div style={{ marginTop: 5 }}>
                {p.neededBy
                  ? <span className="chip warn">🗓 {deadlineLabel(p.neededBy)}</span>
                  : <span className="chip ghost">No deadline</span>}
                <span className="chip ghost" style={{ marginLeft: 6 }}>
                  💬 {replies(p.id)} {replies(p.id) === 1 ? 'reply' : 'replies'}
                </span>
              </div>
              <div className="tiny muted" style={{ marginTop: 5 }}>
                Can offer: {p.tradeOptions.join(', ') || '—'}
              </div>
            </div>
          </div>
          <div className="btnrow" style={{ marginTop: 10 }}>
            <button className="btn sm" onClick={() => navigate(`/compose?edit=${p.id}`)}>Edit</button>
            {status === 'open'
              ? <button className="btn sm danger" onClick={() => { actions.closeRequest(p.id); toast('Request closed') }}>Close</button>
              : <button className="btn sm primary" onClick={() => { actions.reopenRequest(p.id); toast('Request reopened') }}>Reopen</button>}
          </div>
        </div>
      ))}

      <button className="btn dashed block" style={{ marginTop: 6 }} onClick={() => navigate('/compose?kind=request')}>+ Create a request</button>
    </>
  )
}

/* ---------------------------- wishlists ---------------------------- */

function Wishlists() {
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

      {data.wishlists.length === 0 && <Empty icon="⭐" title="No wishlists yet" note="Keep a list of what you are hunting for." />}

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
                <button className="iconbtn" aria-label={`Remove ${i.text}`} onClick={() => actions.removeWishlistItem(w.id, i.id)}>✕</button>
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
              <button key={c.id} className="card row" style={{ width: '100%', textAlign: 'left' }} onClick={() => navigate(`/c/${c.id}?tab=trade`)}>
                <Avatar student={other} size="sm" />
                <div style={{ flex: 1 }}>
                  <div className="strong tiny">{other?.name}</div>
                  <div className="tiny muted">
                    📍 {c.trade.meetup?.location} · {fmtDateLong(c.trade.meetup?.date || '')}, {fmtTime(c.trade.meetup?.time || '')}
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
      {done.length === 0 && <Empty icon="🤝" title="No completed trades yet" note="Finish an exchange and it shows up here." />}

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
                {myRating ? `You rated ${'★'.repeat(myRating.stars)}` : 'Not rated yet'}
              </span>
              <button className="btn sm" onClick={() => navigate(`/c/${c.id}?tab=trade`)}>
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

  if (!student) return <Empty icon="🫥" title="Student not found" />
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
        <button className="iconbtn" onClick={back} aria-label="Back">‹</button>
        <h1 style={{ fontSize: 17 }}>{student.name}</h1>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}><Avatar student={student} size="lg" /></div>
        <h2 style={{ margin: '8px 0 2px' }}>{student.name}</h2>
        <div className="tiny muted">{student.campus} · {student.homeArea}</div>
        {student.instagram && (
          <a className="tiny linkbtn" href={`https://instagram.com/${student.instagram}`} target="_blank" rel="noreferrer">
            📷 @{student.instagram}
          </a>
        )}
        <p className="muted" style={{ fontSize: 14 }}>{student.bio}</p>
        <div className="statbar">
          <div className="stat"><div className="n">{student.successfulTrades}</div><div className="l">Successful trades</div></div>
          <div className="statdivider" />
          <div className="stat"><div className="n">★ {rating(student).toFixed(1)}</div><div className="l">Rating</div></div>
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
          ? <Empty icon="📦" title="No live listings" />
          : <div className="grid2">{live.map(p => <ListingCard key={p.id} post={p} />)}</div>
      )}
      {tab === 'requests' && (
        reqs.length === 0
          ? <Empty icon="📝" title="No open requests" />
          : reqs.map(p => (
            <RequestCard key={p.id} post={p} action={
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
