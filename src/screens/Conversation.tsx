import { useEffect, useMemo, useRef, useState } from 'react'
import { back, navigate } from '../router'
import { otherParty, rating, uid, useActions, useStore } from '../store'
import type { Post, TradeItem } from '../types'
import {
  Avatar, Empty, Segment, Sheet, StarPicker, Thumb, fmtDateLong, fmtTime, relTime, useToast,
} from '../ui'

type Tab = 'trade' | 'chat'

export default function ConversationScreen({ convId, initialTab }: { convId: string; initialTab?: Tab }) {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const me = state.currentUserId
  const conv = state.conversations.find(c => c.id === convId)
  const [tab, setTab] = useState<Tab>(initialTab || 'chat')
  const [menu, setMenu] = useState(false)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => { if (conv) actions.markRead(conv.id) }, [convId, conv?.messages.length])
  useEffect(() => { if (tab === 'chat') bottom.current?.scrollIntoView({ block: 'end' }) }, [tab, conv?.messages.length])

  if (!conv) {
    return (
      <>
        <div className="topbar"><button className="iconbtn" onClick={back} aria-label="Back">‹</button><h1>Conversation</h1></div>
        <Empty icon="🫥" title="Conversation not found" />
      </>
    )
  }

  const otherId = otherParty(conv, me)
  const other = state.students.find(s => s.id === otherId)!
  const post = state.posts.find(p => p.id === conv.postId)

  return (
    <>
      <div className="topbar bordered">
        <button className="iconbtn" onClick={back} aria-label="Back">‹</button>
        <Avatar student={other} size="sm" />
        <h1 style={{ fontSize: 17 }}>{other.name}</h1>
        <button className="iconbtn" aria-label="Conversation options" onClick={() => setMenu(true)}>⋯</button>
      </div>

      {post && (
        <button className="card row" style={{ width: '100%', textAlign: 'left' }} onClick={() => navigate(`/p/${post.id}`)}>
          <Thumb post={post} size="xs" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="tiny label">About this {post.kind}</div>
            <div className="strong tiny">{post.title}</div>
          </div>
          <span className="muted" aria-hidden>›</span>
        </button>
      )}

      <Segment value={tab} onChange={(v: Tab) => setTab(v)}
        options={[{ value: 'trade', label: 'Trade' }, { value: 'chat', label: 'Chat' }]} />

      <div style={{ height: 12 }} />

      {tab === 'chat'
        ? <ChatView convId={conv.id} />
        : <TradeView convId={conv.id} />}

      <div ref={bottom} />

      <Sheet open={menu} onClose={() => setMenu(false)} title="Conversation">
        <div className="sheet-list">
          {post && <button className="item" onClick={() => { setMenu(false); navigate(`/p/${post.id}`) }}>📄 View the post</button>}
          <button className="item" onClick={() => { setMenu(false); navigate(`/u/${other.id}`) }}>
            👤 View {other.name}&apos;s profile
          </button>
          <button className="item" onClick={() => { actions.switchUser(other.id); setMenu(false); toast(`Now viewing as ${other.name}`) }}>
            🔄 Switch to {other.name} (test the other side)
          </button>
        </div>
      </Sheet>
    </>
  )
}

/* ------------------------------- chat ------------------------------- */

function ChatView({ convId }: { convId: string }) {
  const { state } = useStore()
  const actions = useActions()
  const conv = state.conversations.find(c => c.id === convId)!
  const me = state.currentUserId
  const [draft, setDraft] = useState('')

  const send = () => {
    const t = draft.trim()
    if (!t) return
    actions.sendMessage(conv.id, t)
    setDraft('')
  }

  return (
    <>
      <div className="stack" style={{ gap: 8 }}>
        {conv.messages.length === 0 && (
          <Empty icon="👋" title="Say hello" note="Ask if it is still available, or suggest a swap." />
        )}
        {conv.messages.map(m => (
          m.senderId === 'system'
            ? <div key={m.id} className="bubble sys">{m.text}</div>
            : (
              <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: m.senderId === me ? 'flex-end' : 'flex-start' }}>
                <div className={`bubble ${m.senderId === me ? 'me' : 'them'}`}>{m.text}</div>
                <div className="tiny muted" style={{ margin: '3px 6px' }}>{relTime(m.at)}</div>
              </div>
            )
        ))}
      </div>

      <div className="chips" style={{ margin: '12px 0' }}>
        {['Is this still available?', 'Want to meet at the library?', 'Does tomorrow afternoon work?'].map(s => (
          <button key={s} className="chip selectable" onClick={() => setDraft(s)}>{s}</button>
        ))}
      </div>

      <div className="composer">
        <textarea
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder="Message"
          aria-label="Message"
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
        />
        <button className="btn primary sm" style={{ height: 40, padding: '0 18px' }} onClick={send} disabled={!draft.trim()}>Send</button>
      </div>
    </>
  )
}

/* ------------------------------- trade ------------------------------ */

function TradeView({ convId }: { convId: string }) {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const conv = state.conversations.find(c => c.id === convId)!
  const me = state.currentUserId
  const otherId = otherParty(conv, me)
  const other = state.students.find(s => s.id === otherId)!
  const trade = conv.trade
  const myItems = trade.offers[me] || []
  const theirItems = trade.offers[otherId] || []
  const [picking, setPicking] = useState<null | string>(null)

  const proposal = trade.proposal
  const pendingFromMe = proposal?.status === 'pending' && proposal.by === me
  const pendingForMe = proposal?.status === 'pending' && proposal.by !== me
  const agreed = proposal?.status === 'accepted'
  const locked = trade.status === 'completed'

  const setItems = (userId: string, items: TradeItem[]) => {
    actions.setTradeItems(convId, userId, items)
  }

  const canSend = (myItems.length > 0 || theirItems.length > 0) && !locked

  return (
    <>
      {trade.status === 'completed' && <CompletedCard convId={convId} />}

      {pendingForMe && (
        <div className="banner">
          <div className="strong">{other.name} sent a trade offer</div>
          <div className="tiny" style={{ marginTop: 2 }}>Accept it, decline it, or change the items and counter.</div>
        </div>
      )}
      {pendingFromMe && (
        <div className="banner">Trade offer sent. Waiting for {other.name} to respond.</div>
      )}
      {agreed && trade.status === 'negotiating' && (
        <div className="banner">Both of you agreed on the trade. Set the meetup details to confirm it.</div>
      )}
      {trade.status === 'confirmed' && (
        <div className="banner">This trade is confirmed and shows under Confirmed upcoming.</div>
      )}

      <OfferBlock
        title="You offer"
        items={myItems}
        ownerName="you"
        editable={!locked}
        onEdit={() => setPicking(me)}
        onRemove={id => setItems(me, myItems.filter(i => i.id !== id))}
      />
      <OfferBlock
        title={`${other.name} offers`}
        items={theirItems}
        ownerName={other.name}
        editable={!locked}
        onEdit={() => setPicking(otherId)}
        onRemove={id => setItems(otherId, theirItems.filter(i => i.id !== id))}
      />

      {!locked && (
        <>
          {pendingForMe ? (
            <div className="btnrow" style={{ marginTop: 14 }}>
              <button className="btn primary" onClick={() => { actions.respondProposal(convId, true); toast('Trade accepted — now set a meetup') }}>Accept</button>
              <button className="btn danger" onClick={() => { actions.respondProposal(convId, false); toast('Trade declined') }}>Decline</button>
            </div>
          ) : null}

          {(!agreed) && (
            <button
              className="btn primary block"
              style={{ marginTop: 10 }}
              disabled={!canSend}
              onClick={() => { actions.sendProposal(convId); toast(pendingForMe ? 'Counter offer sent' : 'Trade offer sent') }}
            >
              {pendingForMe ? 'Send counter offer' : pendingFromMe ? 'Resend updated offer' : 'Send trade offer'}
            </button>
          )}
        </>
      )}

      {agreed && <MeetupBlock convId={convId} />}

      <Sheet open={!!picking} onClose={() => setPicking(null)} title={picking === me ? 'What will you give?' : `What will ${other.name} give?`}>
        <ItemPicker
          forUser={picking || me}
          onAdd={item => {
            const list = trade.offers[picking || me] || []
            setItems(picking || me, [...list, item])
            setPicking(null)
          }}
        />
      </Sheet>
    </>
  )
}

function OfferBlock({ title, items, editable, onEdit, onRemove, ownerName }: {
  title: string
  items: TradeItem[]
  editable: boolean
  onEdit: () => void
  onRemove: (id: string) => void
  ownerName: string
}) {
  return (
    <div style={{ marginTop: 14 }}>
      <div className="between" style={{ marginBottom: 7 }}>
        <div className="strong" style={{ fontSize: 16 }}>{title}</div>
        {editable && <button className="btn sm" onClick={onEdit}>✎ Add item</button>}
      </div>
      {items.length === 0 && <div className="card tiny muted">Nothing added yet for {ownerName}.</div>}
      {items.map(i => (
        <div key={i.id} className="card row">
          <div style={{ flex: 1 }}>
            <div className="strong">{i.label}</div>
            <div className="tiny muted">{i.detail || 'Custom offer'}</div>
          </div>
          {editable && <button className="btn sm danger" onClick={() => onRemove(i.id)}>Remove</button>}
        </div>
      ))}
    </div>
  )
}

function ItemPicker({ forUser, onAdd }: { forUser: string; onAdd: (i: TradeItem) => void }) {
  const { state } = useStore()
  const [custom, setCustom] = useState('')
  const theirPosts = state.posts.filter(p => p.ownerId === forUser && p.kind === 'listing' && p.status === 'live')

  const fromPost = (p: Post): TradeItem => ({
    id: uid('ti'),
    label: p.title,
    postId: p.id,
    detail: `Listing · ${p.frequency === 'recurring' ? 'Recurring' : 'One-time'}`,
  })

  return (
    <>
      <div className="label" style={{ marginBottom: 6 }}>Live listings</div>
      {theirPosts.length === 0 && <div className="tiny muted" style={{ marginBottom: 10 }}>No live listings to pick from.</div>}
      <div className="sheet-list">
        {theirPosts.map(p => (
          <button key={p.id} className="item" onClick={() => onAdd(fromPost(p))}>
            <Thumb post={p} size="xs" />
            <span style={{ flex: 1 }}>{p.title}</span>
            <span className="tiny muted">{p.frequency === 'recurring' ? 'Recurring' : 'One-time'}</span>
          </button>
        ))}
      </div>
      <div className="label" style={{ margin: '16px 0 6px' }}>Something else</div>
      <div className="row">
        <input type="text" value={custom} onChange={e => setCustom(e.target.value)} placeholder="e.g. Meal swipe" aria-label="Custom trade item" />
        <button className="btn sm primary" disabled={!custom.trim()}
          onClick={() => onAdd({ id: uid('ti'), label: custom.trim(), detail: 'Custom offer' })}>Add</button>
      </div>
      <div style={{ height: 10 }} />
    </>
  )
}

function MeetupBlock({ convId }: { convId: string }) {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const conv = state.conversations.find(c => c.id === convId)!
  const me = state.currentUserId
  const other = state.students.find(s => s.id === otherParty(conv, me))!
  const m = conv.trade.meetup
  const [location, setLocation] = useState(m?.location || '')
  const [date, setDate] = useState(m?.date || '')
  const [time, setTime] = useState(m?.time || '')
  const [editing, setEditing] = useState(!m)

  const confirmedByMe = !!m?.confirmedBy.includes(me)
  const bothConfirmed = conv.trade.status === 'confirmed' || conv.trade.status === 'completed'

  if (conv.trade.status === 'completed') return null

  return (
    <div style={{ marginTop: 18 }}>
      <div className="section-title" style={{ marginTop: 0 }}>Meetup</div>

      {m && !editing && (
        <div className="card">
          <div className="strong">📍 {m.location}</div>
          <div className="muted" style={{ marginTop: 2 }}>{fmtDateLong(m.date)} · {fmtTime(m.time)}</div>
          <div className="tiny muted" style={{ marginTop: 6 }}>
            {bothConfirmed
              ? 'Confirmed by both of you.'
              : confirmedByMe
                ? `Waiting for ${other.name} to confirm.`
                : `${other.name} suggested this.`}
          </div>
          <div className="btnrow" style={{ marginTop: 10 }}>
            {!confirmedByMe && (
              <button className="btn primary" onClick={() => { actions.confirmMeetup(convId); toast('Meetup confirmed') }}>
                Confirm meetup
              </button>
            )}
            <button className="btn" onClick={() => setEditing(true)}>Change details</button>
          </div>
        </div>
      )}

      {editing && (
        <div className="card">
          <div className="field">
            <label htmlFor="mt-loc">Where</label>
            <input id="mt-loc" type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="Library lobby" />
            <div className="chips" style={{ marginTop: 8 }}>
              {['Library lobby', 'Student Union Main Entrance', 'Newcomb Hall', 'Lambeth Field lot'].map(s => (
                <button key={s} className="chip selectable" onClick={() => setLocation(s)}>{s}</button>
              ))}
            </div>
          </div>
          <div className="row">
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="mt-date">Date</label>
              <input id="mt-date" type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="mt-time">Time</label>
              <input id="mt-time" type="time" value={time} onChange={e => setTime(e.target.value)} />
            </div>
          </div>
          <button
            className="btn primary block"
            disabled={!location.trim() || !date || !time}
            onClick={() => {
              actions.proposeMeetup(convId, location.trim(), date, time)
              setEditing(false)
              toast(`Sent to ${other.name} to confirm`)
            }}
          >
            {m ? 'Send updated details' : 'Send meetup details'}
          </button>
        </div>
      )}

      {bothConfirmed && (
        <div style={{ marginTop: 12 }}>
          <div className="tiny muted" style={{ marginBottom: 8 }}>
            {conv.trade.completedBy.includes(me)
              ? `You marked this complete. Waiting for ${other.name}.`
              : 'Met up already? Mark the exchange complete.'}
          </div>
          <button
            className="btn primary block"
            disabled={conv.trade.completedBy.includes(me)}
            onClick={() => { actions.markComplete(convId); toast('Marked complete') }}
          >
            ✅ Mark exchange complete
          </button>
        </div>
      )}
    </div>
  )
}

function CompletedCard({ convId }: { convId: string }) {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const conv = state.conversations.find(c => c.id === convId)!
  const me = state.currentUserId
  const other = state.students.find(s => s.id === otherParty(conv, me))!
  const existing = conv.trade.ratings.find(r => r.by === me)
  const [stars, setStars] = useState(existing?.stars || 0)
  const [text, setText] = useState(existing?.text || '')
  const theirs = conv.trade.ratings.find(r => r.of === me)

  return (
    <div className="card" style={{ background: 'var(--accent-soft)', borderColor: '#c3ded5' }}>
      <div className="strong">🎉 Trade completed</div>
      <div className="tiny muted" style={{ marginTop: 2 }}>
        {conv.trade.completedAt ? relTime(conv.trade.completedAt) : ''} · {other.name} is now at ★ {rating(other).toFixed(1)}
      </div>

      <div className="divider" style={{ margin: '12px -12px' }} />

      <div className="fieldlabel">{existing ? 'Your rating' : `How did it go with ${other.name}?`}</div>
      <StarPicker value={stars} onChange={setStars} />
      <textarea
        style={{ marginTop: 8 }}
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Anything worth telling other students?"
        aria-label="Rating comment"
      />
      <button
        className="btn primary block"
        style={{ marginTop: 8 }}
        disabled={!stars}
        onClick={() => { actions.rateTrade(convId, stars, text.trim()); toast(existing ? 'Rating updated' : 'Thanks for the rating') }}
      >
        {existing ? 'Update rating' : 'Leave rating'}
      </button>

      {theirs && (
        <div className="card" style={{ marginTop: 12, marginBottom: 0 }}>
          <div className="tiny label">{other.name} rated you</div>
          <div className="strong">{'★'.repeat(theirs.stars)}</div>
          {theirs.text && <div className="tiny muted">“{theirs.text}”</div>}
        </div>
      )}
    </div>
  )
}
