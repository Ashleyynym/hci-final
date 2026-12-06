import { useMemo, useState } from 'react'
import { Icon } from '../icons'
import { back, navigate } from '../router'
import { uid, useActions, useStore } from '../store'
import type { ItemType, Post, TradeItem } from '../types'
import { Empty, Segment, Thumb, useToast } from '../ui'

/**
 * Full-screen picker for one side of a trade: "select what you can offer" for
 * your own listings, "select what you would like" for theirs.
 */
export default function OfferPicker({ convId, userId, preselectId }: { convId: string; userId: string; preselectId?: string }) {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const me = state.currentUserId
  const mine = userId === me
  const conv = state.conversations.find(c => c.id === convId)
  const owner = state.students.find(s => s.id === userId)

  const current = conv?.trade.offers[userId] || []
  const preselected = preselectId && state.posts.some(p => p.id === preselectId && p.ownerId === userId && p.status === 'live')
    ? [preselectId]
    : []
  const [selected, setSelected] = useState<string[]>([
    ...new Set([...(current.map(i => i.postId).filter(Boolean) as string[]), ...preselected]),
  ])
  const [custom, setCustom] = useState('')
  const [extras, setExtras] = useState<TradeItem[]>(mine ? current.filter(i => !i.postId) : [])
  const [type, setType] = useState<ItemType>(() => state.posts.find(p => p.id === preselectId)?.type || 'good')
  const [q, setQ] = useState('')

  const listings = useMemo(() => state.posts.filter(p =>
    p.ownerId === userId && p.kind === 'listing' && p.status === 'live' && p.type === type &&
    (!q.trim() || p.title.toLowerCase().includes(q.toLowerCase()))), [state.posts, userId, type, q])

  if (!conv || !owner) return <Empty icon="alert" title="Nothing to pick from" />
  if (conv.trade.status === 'completed' || conv.trade.archiveReason) {
    return (
      <>
        <div className="topbar">
          <button className="iconbtn" onClick={() => navigate(`/c/${convId}`)} aria-label="Back to conversation"><Icon name="back" /></button>
          <h1 style={{ fontSize: 18 }}>Offer archived</h1>
        </div>
        <Empty icon="folder" title="This offer is archived" note="Archived offers can no longer be changed." />
      </>
    )
  }

  const toggle = (p: Post) =>
    setSelected(prev => prev.includes(p.id) ? prev.filter(x => x !== p.id) : [...prev, p.id])

  const save = () => {
    const fromListings: TradeItem[] = selected.map(id => {
      const existing = current.find(i => i.postId === id)
      if (existing) return existing
      const p = state.posts.find(x => x.id === id)!
      return { id: uid('ti'), label: p.title, postId: p.id, detail: `Listing · ${p.frequency === 'recurring' ? 'Recurring' : 'One-time'}` }
    })
    actions.setTradeItems(convId, userId, [...fromListings, ...(mine ? extras : [])])
    toast(`Added to the offer`)
    navigate(`/c/${convId}/offer`, { replace: true })
  }

  const total = selected.length + extras.length

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
        <h1 style={{ fontSize: 18 }}>{mine ? 'My listings' : `${owner.name.split(' ')[0]}'s listings`}</h1>
      </div>

      <div className="muted" style={{ marginBottom: 10 }}>
        {mine ? 'Select what you can offer' : 'Select what you would like'}
      </div>

      <div className="search" style={{ marginBottom: 10 }}>
        <span aria-hidden><Icon name="search" /></span>
        <input
          type="text" value={q} onChange={e => setQ(e.target.value)}
          placeholder={mine ? 'Search your listings' : `Search ${owner.name.split(' ')[0]}'s listings`}
          aria-label="Search listings"
        />
      </div>

      <Segment value={type} onChange={(v: ItemType) => setType(v)}
        options={[{ value: 'good', label: 'Goods' }, { value: 'service', label: 'Services' }]} />

      <div style={{ height: 12 }} />

      <div className="pickgrid">
        {listings.map(p => {
          const on = selected.includes(p.id)
          return (
            <button key={p.id} className={`pickcard ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggle(p)}>
              <span className="tick" aria-hidden>{on && <Icon name="check" />}</span>
              <Thumb post={p} />
              <div className="tiny strong" style={{ padding: '6px 8px 8px' }}>{p.title}</div>
            </button>
          )
        })}
        {mine && (
          <button
            className="pickcard add"
            onClick={() => navigate(`/compose?kind=listing&returnTo=${encodeURIComponent(`/c/${convId}/pick/${userId}`)}`)}
          >
            <span style={{ fontSize: 26 }} aria-hidden><Icon name="plus" /></span>
            <span className="tiny strong">Add listing</span>
          </button>
        )}
      </div>

      {listings.length === 0 && !mine && (
        <Empty icon="box" title={`No live ${type === 'good' ? 'goods' : 'services'}`} note="Try the other tab or check back when they have more listings." />
      )}

      {mine && (
        <>
          <div className="section-title">Something else</div>
          <div className="tiny muted" style={{ marginBottom: 8 }}>
            For a custom offer that does not have its own listing yet.
          </div>
          <div className="chips" style={{ marginBottom: 8 }}>
            {extras.map(e => (
              <span key={e.id} className="chip accent">
                {e.label}
                <button aria-label={`Remove ${e.label}`} onClick={() => setExtras(extras.filter(x => x.id !== e.id))}><Icon name="x" /></button>
              </span>
            ))}
          </div>
          <div className="row">
            <input type="text" value={custom} onChange={e => setCustom(e.target.value)} placeholder="e.g. Desk lamp" aria-label="Custom trade item"
              onKeyDown={e => {
                if (e.key === 'Enter' && custom.trim()) {
                  setExtras([...extras, { id: uid('ti'), label: custom.trim(), detail: 'Custom offer' }]); setCustom('')
                }
              }} />
            <button className="btn sm" disabled={!custom.trim()}
              onClick={() => { setExtras([...extras, { id: uid('ti'), label: custom.trim(), detail: 'Custom offer' }]); setCustom('') }}>
              Add
            </button>
          </div>
        </>
      )}

      <div style={{ height: 16 }} />
      <button className="btn primary block" onClick={save}>
        Add to offer{total ? ` (${total})` : ''}
      </button>
      <div style={{ height: 20 }} />
    </>
  )
}
