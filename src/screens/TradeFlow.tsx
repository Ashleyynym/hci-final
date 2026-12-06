import { useState } from 'react'
import { Icon } from '../icons'
import { back, navigate } from '../router'
import { otherParty, useActions, useStore } from '../store'
import type { TradeItem } from '../types'
import { Avatar, Empty, Sheet, StarPicker, Thumb, fmtDateLong, fmtTime, useToast } from '../ui'

function useConv(convId: string) {
  const { state } = useStore()
  const me = state.currentUserId
  const conv = state.conversations.find(c => c.id === convId && c.participants.includes(me))
  const otherId = conv ? otherParty(conv, me) : ''
  const other = state.students.find(s => s.id === otherId)
  return { state, me, conv, otherId, other }
}

const Missing = () => (
  <>
    <div className="topbar"><button className="iconbtn" onClick={() => navigate('/inbox')} aria-label="Back"><Icon name="back" /></button></div>
    <Empty icon="alert" title="Trade not found" />
  </>
)

/* ----------------------- create offer ----------------------- */

export function CreateOffer({ convId }: { convId: string }) {
  const { state, me, conv, otherId, other } = useConv(convId)
  const actions = useActions()
  if (!conv || !other) return <Missing />

  const myItems = conv.trade.offers[me] || []
  const theirItems = conv.trade.offers[otherId] || []
  const p = conv.trade.proposal
  const settled = p?.status === 'accepted' || conv.trade.status === 'completed' || !!conv.trade.archiveReason
  const isCounter = p?.status === 'pending' && p.by !== me
  const isEdit = p?.status === 'pending' && p.by === me

  const Block = ({ title, items, userId, emptyNote }: { title: string; items: TradeItem[]; userId: string; emptyNote: string }) => (
    <div style={{ marginTop: 14 }}>
      <div className="between" style={{ marginBottom: 8 }}>
        <div className="strong" style={{ fontSize: 17 }}>{title}</div>
        {!settled && <button className="btn sm" onClick={() => navigate(`/c/${convId}/pick/${userId}`)}><Icon name="pencil" /> Edit</button>}
      </div>
      {items.length === 0 && (
        <button className="card tiny muted" style={{ width: '100%', textAlign: 'left' }}
          onClick={() => !settled && navigate(`/c/${convId}/pick/${userId}`)}>
          {emptyNote}
        </button>
      )}
      <div className="offer-items">
        {items.map(i => {
          const post = state.posts.find(x => x.id === i.postId)
          return (
            <div key={i.id} className="offer-item">
              {post ? <Thumb post={post} /> : <div className="thumb-img" aria-hidden><Icon name="gift" /></div>}
              <div className="tiny strong" style={{ padding: '6px 6px 2px' }}>{i.label}</div>
              {!settled && (
                <button className="tiny linkbtn" style={{ padding: '0 6px 8px' }}
                  onClick={() => actions.setTradeItems(convId, userId, items.filter(x => x.id !== i.id))}>
                  Remove
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => navigate(`/c/${convId}`)} aria-label="Back to conversation"><Icon name="back" /></button>
        <Avatar student={other} size="sm" />
        <h1 style={{ fontSize: 17 }}>{other.name}</h1>
      </div>

      <h2 style={{ margin: '4px 0 0', fontSize: 22 }}>{isCounter ? 'Counter offer' : isEdit ? 'Edit offer' : 'Create offer'}</h2>
      {settled && <div className="banner" style={{ marginTop: 10 }}>This trade has already been agreed, so the offer is locked.</div>}

      <Block title="You" items={myItems} userId={me} emptyNote="Nothing yet. Tap Edit to pick what you can offer." />
      <Block title="Them" items={theirItems} userId={otherId} emptyNote={`Nothing yet. Tap Edit to pick what you would like from ${other.name.split(' ')[0]}.`} />

      {!settled && (
        <>
          <button
            className="btn primary block"
            style={{ marginTop: 20 }}
            disabled={myItems.length === 0 || theirItems.length === 0}
            onClick={() => { actions.sendProposal(convId); navigate(`/c/${convId}/sent`, { replace: true }) }}
          >
            {isCounter ? 'Send counter offer' : 'Send trade offer'}
          </button>
          {(myItems.length === 0 || theirItems.length === 0) && (
            <div className="tiny muted" style={{ textAlign: 'center', marginTop: 8 }}>
              Choose at least one item for both sides of the swap.
            </div>
          )}
        </>
      )}
    </>
  )
}

/* ----------------------- confirmations ----------------------- */

export function OfferSent({ convId }: { convId: string }) {
  const { state, conv } = useConv(convId)
  if (!conv) return <Missing />
  const post = state.posts.find(p => p.id === conv.postId)
  const destination = post?.kind === 'request' ? '/requests' : '/listings'
  const destinationLabel = post?.kind === 'request' ? 'requests' : 'listings'

  return (
    <div className="center-screen flow-success">
      <div className="check-hero" aria-hidden><Icon name="check" /></div>
      <h1>Trade offer sent</h1>
      <p className="muted">You will see their answer in your inbox.</p>
      <div style={{ height: 14 }} />
      <button className="btn primary block" onClick={() => navigate(`/c/${convId}`)}>View in inbox</button>
      <div style={{ height: 14 }} />
      <button className="linkbtn" onClick={() => navigate(destination)}>Back to browsing {destinationLabel}</button>
    </div>
  )
}

export function TradeAccepted({ convId }: { convId: string }) {
  const { state, me, conv, otherId } = useConv(convId)
  if (!conv) return <Missing />
  const offers = conv.trade.proposal?.offers || conv.trade.offers

  const Side = ({ items }: { items: TradeItem[] }) => {
    const first = items[0]
    const post = first?.postId ? state.posts.find(p => p.id === first.postId) : undefined
    return (
      <div style={{ width: 104 }}>
        {post ? <Thumb post={post} /> : <div className="thumb-img" aria-hidden>{first ? <Icon name="gift" /> : '—'}</div>}
        <div className="tiny strong" style={{ marginTop: 5 }}>{items.map(i => i.label).join(' + ') || 'Nothing'}</div>
      </div>
    )
  }

  return (
      <div className="center-screen flow-success">
        <div className="check-hero" style={{ marginTop: 8 }} aria-hidden><Icon name="check" /></div>
        <h1>Trade accepted</h1>
        <div className="row" style={{ justifyContent: 'center', gap: 18, margin: '26px 0' }}>
          <Side items={offers[me] || []} />
          <span style={{ fontSize: 26 }} aria-label="for"><Icon name="swap" /></span>
          <Side items={offers[otherId] || []} />
        </div>
        <button className="btn primary block" onClick={() => navigate(`/c/${convId}/meetup`)}>Arrange meetup</button>
        <div style={{ height: 14 }} />
        <button className="linkbtn" onClick={() => navigate('/inbox')}>Back to inbox</button>
      </div>
  )
}

const PLACES = ['Library', 'Student union', 'Academic quad']

export function ArrangeMeetup({ convId }: { convId: string }) {
  const { conv } = useConv(convId)
  const actions = useActions()
  const toast = useToast()
  const m = conv?.trade.meetup
  const known = m && PLACES.includes(m.location)
  const [place, setPlace] = useState(m ? (known ? m.location : 'other') : PLACES[0])
  const [custom, setCustom] = useState(m && !known ? m.location : '')
  const [date, setDate] = useState(m?.date || '')
  const [time, setTime] = useState(m?.time || '')
  if (!conv) return <Missing />

  if (conv.trade.proposal?.status !== 'accepted') {
    return (
      <>
        <div className="topbar"><button className="iconbtn" onClick={() => navigate(`/c/${convId}`)} aria-label="Back"><Icon name="back" /></button><h1>Arrange meetup</h1></div>
        <Empty icon="swap" title="Agree on the trade first" note="A meetup can be arranged once an offer has been accepted." />
      </>
    )
  }

  const location = place === 'other' ? custom.trim() : place
  const ready = !!location && !!date && !!time

  return (
    <>
      <div className="topbar bordered">
        <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
        <h1 style={{ textAlign: 'center', marginRight: 36 }}>Arrange meetup</h1>
      </div>

      <div className="section-title">Public campus places</div>
      {PLACES.map(p => (
        <label key={p} className="radio">
          <input type="radio" name="place" checked={place === p} onChange={() => setPlace(p)} />
          {p}
        </label>
      ))}
      <label className="radio">
        <input type="radio" name="place" checked={place === 'other'} onChange={() => setPlace('other')} />
        Somewhere else
      </label>
      {place === 'other' && (
        <input type="text" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Name a public spot" aria-label="Other meetup place" />
      )}

      <div className="divider" />

      <div className="section-title" style={{ marginTop: 0 }}>Date and time</div>
      <div className="row">
        <span aria-hidden><Icon name="calendar" /></span>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Meetup date" style={{ flex: 2 }} />
        <input type="time" value={time} onChange={e => setTime(e.target.value)} aria-label="Meetup time" style={{ flex: 1 }} />
      </div>

      <div style={{ height: 40 }} />
      <button
        className="btn primary block"
        disabled={!ready}
        onClick={() => {
          actions.proposeMeetup(convId, location, date, time)
          navigate(`/c/${convId}/meetup-sent`, { replace: true })
        }}
      >
        Suggest meetup
      </button>
      {!ready && <div className="tiny muted" style={{ textAlign: 'center', marginTop: 8 }}>Choose a place, a date and a time.</div>}
    </>
  )
}

export function MeetupSent({ convId }: { convId: string }) {
  const { other } = useConv(convId)
  return (
      <div className="center-screen flow-success">
        <div className="check-hero" style={{ marginTop: 8 }} aria-hidden><Icon name="check" /></div>
        <h1>Meetup suggestion sent</h1>
        <p className="muted">Awaiting {other ? `${other.name.split(' ')[0]}'s` : "the other student's"} confirmation</p>
        <div style={{ height: 14 }} />
        <button className="linkbtn" onClick={() => navigate('/inbox')}>Back to inbox</button>
      </div>
  )
}

/* ----------------------- after the meetup is set ----------------------- */

function icsHref(title: string, location: string, date: string, time: string) {
  const start = `${date.replace(/-/g, '')}T${time.replace(':', '')}00`
  const [h, m] = time.split(':').map(Number)
  const endH = String((h + 1) % 24).padStart(2, '0')
  const end = `${date.replace(/-/g, '')}T${endH}${String(m).padStart(2, '0')}00`
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Campus Swap//EN', 'BEGIN:VEVENT',
    `UID:${Date.now()}@campus-swap`, `DTSTART:${start}`, `DTEND:${end}`,
    `SUMMARY:${title}`, `LOCATION:${location}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics)
}

export function MeetupConfirmed({ convId }: { convId: string }) {
  const { conv, other, me } = useConv(convId)
  if (!conv || !other) return <Missing />
  const m = conv.trade.meetup
  const done = conv.trade.completedBy.includes(me)
  const rated = conv.trade.ratings.some(r => r.by === me)

  return (
      <div className="center-screen flow-success">
        <div className="check-hero" style={{ marginTop: 8 }} aria-hidden><Icon name="check" /></div>
        <h1>Meetup confirmed</h1>
        {m && (
          <div className="card" style={{ textAlign: 'left', marginTop: 18 }}>
            <div className="row"><span aria-hidden><Icon name="calendar" /></span><span><span className="strong">Meetup:</span> {fmtDateLong(m.date)} · {fmtTime(m.time)}</span></div>
            <div className="row" style={{ marginTop: 8 }}><span aria-hidden><Icon name="pin" /></span><span>{m.location}</span></div>
            <div style={{ textAlign: 'right', marginTop: 8 }}>
              <a className="linkbtn tiny" download="campus-swap-meetup.ics"
                href={icsHref(`Campus Swap with ${other.name}`, m.location, m.date, m.time)}>+ Add to calendar</a>
            </div>
          </div>
        )}
        <button className="btn primary block" style={{ marginTop: 8 }}
          onClick={() => navigate(done ? (rated ? `/c/${convId}` : `/c/${convId}/rate`) : `/c/${convId}/receipt`)}>
          Confirm receipt &amp; rate
        </button>
        <div className="tiny muted" style={{ marginTop: 8 }}>Do this after you have met up and swapped.</div>
      </div>
  )
}

export function ConfirmReceipt({ convId }: { convId: string }) {
  const { state, conv, other, me, otherId } = useConv(convId)
  const actions = useActions()
  const toast = useToast()
  const [wrongOpen, setWrongOpen] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [reason, setReason] = useState<'spam' | 'harassment' | 'inappropriate' | 'other' | ''>('')
  if (!conv || !other) return <Missing />
  const offers = conv.trade.proposal?.offers || conv.trade.offers
  const first = other.name.split(' ')[0]

  const Side = ({ items }: { items: TradeItem[] }) => {
    const first = items[0]
    const post = first?.postId ? state.posts.find(p => p.id === first.postId) : undefined
    return (
      <div style={{ width: 104 }}>
        {post ? <Thumb post={post} /> : <div className="thumb-img" aria-hidden>{first ? <Icon name="gift" /> : '—'}</div>}
        <div className="tiny strong" style={{ marginTop: 5 }}>{items.map(i => i.label).join(' + ') || 'Nothing'}</div>
      </div>
    )
  }

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
        <h1>Confirm receipt</h1>
      </div>
      <div className="center-screen">
        <p className="muted">Did you receive what was agreed?</p>
        <div className="row" style={{ justifyContent: 'center', gap: 18, margin: '20px 0 28px' }}>
          <Side items={offers[me] || []} />
          <span style={{ fontSize: 26 }} aria-label="for"><Icon name="swap" /></span>
          <Side items={offers[otherId] || []} />
        </div>
        <button className="btn primary block" onClick={() => {
          actions.markComplete(convId)
          navigate(`/c/${convId}/rate`, { replace: true })
        }}><Icon name="check" /> Yes, I received everything</button>
        <div style={{ height: 10 }} />
        <button className="btn block" onClick={() => { setReporting(false); setReason(''); setWrongOpen(true) }}>Something is wrong</button>
      </div>
      <Sheet open={wrongOpen} onClose={() => setWrongOpen(false)} title="Something is wrong">
        <p className="tiny muted">The trade stays open either way. What would you like to do?</p>
        {!reporting
          ? (
            <div className="sheet-list">
              <button className="item" onClick={() => {
                actions.sendMessage(convId, 'Something was not right with our exchange. Can we sort it out?')
                toast(`Message sent to ${first} — the trade stays open`)
                navigate(`/c/${convId}`, { replace: true })
              }}>
                <Icon name="message" /> Message {first} and sort it out
              </button>
              <button className="item report-conversation-button" onClick={() => setReporting(true)}>
                <Icon name="alert" /> Report {first}
              </button>
            </div>
          )
          : (
            <>
              <div className="field">
                <label htmlFor="wrong-reason">Why are you reporting {first}?</label>
                <select id="wrong-reason" className="full" value={reason} onChange={e => setReason(e.target.value as typeof reason)}>
                  <option value="">Choose a reason</option>
                  <option value="spam">Spam or scam</option>
                  <option value="harassment">Harassment or bullying</option>
                  <option value="inappropriate">Inappropriate content</option>
                  <option value="other">Did not get what was agreed / something else</option>
                </select>
              </div>
              <div className="btnrow">
                <button className="btn" onClick={() => setReporting(false)}>Back</button>
                <button className="btn danger" disabled={!reason} onClick={() => {
                  if (!reason) return
                  actions.reportConversation(convId, reason)
                  toast(`Report saved — the trade stays open`)
                  navigate(`/c/${convId}`, { replace: true })
                }}>Submit report</button>
              </div>
            </>
          )}
        <div style={{ height: 8 }} />
      </Sheet>
    </>
  )
}

export function RateUser({ convId }: { convId: string }) {
  const { conv, other, me } = useConv(convId)
  const actions = useActions()
  const existing = conv?.trade.ratings.find(r => r.by === me)
  const [stars, setStars] = useState(existing?.stars || 0)
  const [text, setText] = useState(existing?.text || '')
  if (!conv || !other) return <Missing />

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={() => navigate(`/c/${convId}`)} aria-label="Back"><Icon name="back" /></button>
        <h1>Rate {other.name.split(' ')[0]}</h1>
      </div>
      <div className="center-screen">
        <p className="muted">How was your experience?</p>
        <StarPicker value={stars} onChange={setStars} />
        <textarea style={{ marginTop: 16, minHeight: 120 }} value={text} onChange={e => setText(e.target.value)}
          placeholder="Add a comment" aria-label="Rating comment" />
        <button className="btn primary block" style={{ marginTop: 14 }} disabled={!stars}
          onClick={() => { actions.rateTrade(convId, stars, text.trim()); navigate(`/c/${convId}/done`, { replace: true }) }}>
          Submit rating
        </button>
      </div>
    </>
  )
}

export function AllSet({ convId }: { convId: string }) {
  const { conv, other } = useConv(convId)
  const waiting = conv && conv.trade.status !== 'completed'
  return (
    <div className="center-screen flow-success">
      <div className="check-hero" aria-hidden><Icon name="check" /></div>
      <h1>All set</h1>
      <p className="muted">Thanks for completing the exchange and rating {other?.name.split(' ')[0] || 'them'}.</p>
      {waiting && <p className="tiny muted">The trade moves to Archived once {other?.name.split(' ')[0]} confirms receipt too.</p>}
      <div style={{ height: 14 }} />
      <button className="btn block" onClick={() => navigate('/inbox')}>Back to inbox</button>
    </div>
  )
}
