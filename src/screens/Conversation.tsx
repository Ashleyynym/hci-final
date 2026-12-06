import { useEffect, useRef, useState } from 'react'
import { Icon, StarRow } from '../icons'
import { back, navigate, withReturnTo } from '../router'
import { otherParty, rating, useActions, useStore } from '../store'
import type { TradeItem } from '../types'
import {
  Avatar, Empty, Sheet, StarPicker, Thumb, fmtDateLong, fmtTime, relTime, useToast,
} from '../ui'

/** One thread per conversation: the trade's current state is pinned at the
 *  top (proposal, accepted trade and meetup, or the completed card), the
 *  messages follow, and the composer sits at the bottom. */
export default function ConversationScreen({ convId, hidePostTitle = false }: { convId: string; hidePostTitle?: boolean }) {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const me = state.currentUserId
  const conv = state.conversations.find(c => c.id === convId)
  const [menu, setMenu] = useState<{ top: number; right: number } | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState<'spam' | 'harassment' | 'inappropriate' | 'other' | ''>('')
  const [draft, setDraft] = useState('')
  const bottom = useRef<HTMLDivElement>(null)
  const composerInput = useRef<HTMLTextAreaElement>(null)
  const count = conv?.messages.length

  useEffect(() => { if (conv) actions.markRead(conv.id) }, [convId, count])
  useEffect(() => {
    const input = composerInput.current
    if (!input) return
    input.style.height = 'auto'
    input.style.height = `${Math.min(input.scrollHeight, 110)}px`
  }, [draft])
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [convId, count])

  if (!conv || !conv.participants.includes(me)) {
    return (
      <>
        <div className="topbar"><button className="iconbtn" onClick={() => navigate('/inbox')} aria-label="Back"><Icon name="back" /></button><h1>Conversation</h1></div>
        <Empty icon="alert" title="Conversation not found" note="It may belong to a different account." />
      </>
    )
  }

  const otherId = otherParty(conv, me)
  const other = state.students.find(s => s.id === otherId)!
  const post = state.posts.find(p => p.id === conv.postId)
  const trade = conv.trade
  const offers = trade.proposal?.offers || trade.offers
  const give = offers[me] || []
  const get = offers[otherId] || []
  // every item in the header opens its own post, not just the one the chat started from
  const itemLinks = (items: TradeItem[]) => items.length === 0 ? '—' : items.map((i, n) => (
    <span key={i.id}>
      {n > 0 && ' + '}
      {i.postId && state.posts.some(p => p.id === i.postId)
        ? <button className="trade-summary-item" onClick={() => navigate(withReturnTo(`/p/${i.postId}`, `/c/${convId}`))}>{i.label}</button>
        : <span>{i.label}</span>}
    </span>
  ))
  const summary = give.length || get.length
    ? <>{itemLinks(give)} <Icon name="swap" /> {itemLinks(get)}</>
    : null

  const send = () => {
    const t = draft.trim()
    if (!t) return
    actions.sendMessage(conv.id, t)
    setDraft('')
  }

  return (
    <div className="thread">
      <div className="topbar bordered thread-topbar">
        <div className="thread-header-row">
          <button className="iconbtn" onClick={() => navigate('/inbox')} aria-label="Back to inbox"><Icon name="back" /></button>
          <h1 className="thread-header-heading">
            <button className="thread-user-button" onClick={() => navigate(`/u/${other.id}`)} aria-label={`View ${other.name}'s profile`}>
              <Avatar student={other} size="sm" />
              <span>{other.name}</span>
            </button>
          </h1>
          <button className="iconbtn" aria-label="Conversation options" aria-haspopup="menu" aria-expanded={!!menu} onClick={e => {
            // anchor the dropdown to the three dots
            const r = e.currentTarget.getBoundingClientRect()
            setMenu({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) })
          }}><Icon name="more" /></button>
        </div>
        {!hidePostTitle && summary && (
          <div className="trade-summary items">{summary}</div>
        )}
        {!hidePostTitle && !summary && post && (
          <button className="trade-summary" onClick={() => navigate(withReturnTo(`/p/${post.id}`, `/c/${convId}`))} aria-label="Open the post this conversation is about">
            {post.title}
          </button>
        )}
        {!trade.proposal && trade.status !== 'completed' && !trade.archiveReason && (
          <button className="btn sm thread-offer-button" onClick={() => navigate(`/c/${convId}/offer`)}>
            <Icon name="swap" /> Make trade offer
          </button>
        )}
        {trade.status !== 'completed' && trade.proposal?.status === 'pending' && (
          <ProposalCard convId={convId} />
        )}
        {trade.status !== 'completed' && trade.proposal?.status === 'accepted' && trade.meetup && (
          <MeetupCard convId={convId} />
        )}
      </div>

      {trade.status === 'completed' && <CompletedCard convId={convId} />}
      {trade.archiveReason && (
        <div className="banner" style={{ marginBottom: 12 }}>
          This offer was {trade.archiveReason} and has been moved to Archived.
        </div>
      )}
      {trade.status !== 'completed' && trade.proposal?.status === 'accepted' && (
        <>
          <details className="card accepted">
            <summary>Trade accepted</summary>
            <div className="row" style={{ alignItems: 'flex-start', gap: 14, marginTop: 12 }}>
              <ProposalColumn label="You give" items={give} returnTo={`/c/${convId}`} />
              <div className="vrule" />
              <ProposalColumn label="You receive" items={get} returnTo={`/c/${convId}`} />
            </div>
          </details>
          {!trade.meetup && <MeetupCard convId={convId} />}
        </>
      )}
      <div className="stack" style={{ gap: 8 }}>
        {conv.messages.length === 0 && (
          <Empty icon="message" title="Say hello" note="Suggest a swap." />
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

      <div style={{ flex: 1, minHeight: 12 }} />
      <div ref={bottom} className="thread-end-sentinel" />

      <div className="composer">
        <textarea
          rows={1}
          ref={composerInput}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder={`Message ${other.name.split(' ')[0]}…`}
          aria-label="Message"
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
        />
        <button className="btn primary sm" style={{ height: 40, padding: '0 16px' }} onClick={send} disabled={!draft.trim()} aria-label="Send message"><Icon name="send" /></button>
      </div>

      {menu && (
        <div className="menu-backdrop" onClick={() => setMenu(null)}>
          <div className="dropdown-menu sheet-list" role="menu" aria-label="Conversation options"
            style={{ top: menu.top, right: menu.right }} onClick={e => e.stopPropagation()}>
            <button className="item" role="menuitem" onClick={() => { setMenu(null); navigate(`/u/${other.id}`) }}>
              <Icon name="user" /> View {other.name}&apos;s profile
            </button>
            <button className="item report-conversation-button" role="menuitem" onClick={() => { setMenu(null); setReportOpen(true) }}>
              <Icon name="alert" /> Report conversation
            </button>
            <button className="item" role="menuitem" onClick={() => {
              actions.blockUser(other.id)
              setMenu(null)
              toast(`Blocked ${other.name}. Unblock them in Settings.`)
              navigate('/inbox')
            }}>
              <Icon name="block" /> Block {other.name}
            </button>
            <button className="item" role="menuitem" onClick={() => { actions.switchUser(other.id); setMenu(null); toast(`Now viewing as ${other.name}`) }}>
              <Icon name="refresh" /> Switch to {other.name} (test the other side)
            </button>
          </div>
        </div>
      )}
      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} title="Report conversation">
        <p className="tiny muted">Choose a reason. This report is saved in this local demo.</p>
        <div className="field">
          <label htmlFor="report-reason">Reason</label>
          <select id="report-reason" className="full" value={reportReason} onChange={e => setReportReason(e.target.value as typeof reportReason)}>
            <option value="">Choose a reason</option>
            <option value="spam">Spam</option>
            <option value="harassment">Harassment or bullying</option>
            <option value="inappropriate">Inappropriate content</option>
            <option value="other">Something else</option>
          </select>
        </div>
        <button className="btn danger block" disabled={!reportReason} onClick={() => {
          if (!reportReason) return
          actions.reportConversation(conv.id, reportReason)
          setReportReason('')
          setReportOpen(false)
          toast('Report saved')
        }}>Submit report</button>
      </Sheet>
    </div>
  )
}

/* --------------------------- trade proposal -------------------------- */

/** Sender sees "Offer sent" with edit and cancel; the receiver answers with
 *  accept, counter or decline. */
function ProposalCard({ convId }: { convId: string }) {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const [expanded, setExpanded] = useState(true)
  const conv = state.conversations.find(c => c.id === convId)!
  const me = state.currentUserId
  const otherId = otherParty(conv, me)
  const other = state.students.find(s => s.id === otherId)!
  const p = conv.trade.proposal!
  const fromMe = p.by === me

  return (
    <div className="card proposal thread-proposal-card">
      <div className="thread-proposal-heading">
        <span className="strong">Trade proposal</span>
        <div className="row" style={{ gap: 4 }}>
          <span className={`chip ${fromMe ? '' : 'warn'}`}>{fromMe ? 'Offer sent' : 'Awaiting response'}</span>
          <button className="proposal-toggle" aria-label={`${expanded ? 'Collapse' : 'Expand'} trade proposal`}
            aria-expanded={expanded} onClick={() => setExpanded(open => !open)}>
            <Icon name="chevronDown" style={{ transform: expanded ? 'rotate(180deg)' : undefined }} />
          </button>
        </div>
      </div>

      {expanded && <>
        <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
          <ProposalColumn label="You give" items={p.offers[me] || []} returnTo={`/c/${convId}`} />
          <div className="vrule" />
          <ProposalColumn label="You receive" items={p.offers[otherId] || []} returnTo={`/c/${convId}`} />
        </div>
        <div className="tiny muted" style={{ marginTop: 8 }}>
          {fromMe ? `Waiting for ${other.name} to respond.` : `${other.name} is waiting on you.`}
        </div>
        <div className="btnrow thread-proposal-buttons">
          {fromMe ? (
            <>
              <button className="btn sm" onClick={() => navigate(`/c/${convId}/offer`)}>Edit offer</button>
              <button className="btn sm danger" onClick={() => { actions.withdrawProposal(convId); toast('Offer cancelled') }}>Cancel</button>
            </>
          ) : (
            <>
              <button className="btn sm primary" onClick={() => { actions.respondProposal(convId, true); navigate(`/c/${convId}/accepted`) }}>Accept</button>
              <button className="btn sm" onClick={() => navigate(`/c/${convId}/pick/${otherId}`)}>Counter</button>
              <button className="btn sm danger" onClick={() => { actions.respondProposal(convId, false); toast('Trade declined') }}>Decline</button>
            </>
          )}
        </div>
      </>}
    </div>
  )
}

export function ProposalColumn({ label, items, returnTo = '/inbox' }: { label: string; items: TradeItem[]; returnTo?: string }) {
  const { state } = useStore()
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div className="label" style={{ marginBottom: 6 }}>{label}</div>
      {items.length === 0 && <div className="tiny muted">Nothing</div>}
      {items.map(i => {
        const post = state.posts.find(x => x.id === i.postId)
        return (
          <button key={i.id} style={{ marginBottom: 8, display: 'block', textAlign: 'left' }} disabled={!post}
            onClick={() => post && navigate(withReturnTo(`/p/${post.id}`, returnTo))} aria-label={`View ${i.label}`}>
            {post ? <Thumb post={post} size="sm" /> : <div className="thumb-img sm" aria-hidden><Icon name="gift" /></div>}
            <div className="tiny strong" style={{ marginTop: 3, color: 'var(--ink)' }}>{i.label}</div>
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------ meetup ------------------------------ */

function MeetupCard({ convId }: { convId: string }) {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const conv = state.conversations.find(c => c.id === convId)!
  const me = state.currentUserId
  const other = state.students.find(s => s.id === otherParty(conv, me))!
  const m = conv.trade.meetup
  const confirmed = conv.trade.status === 'confirmed'

  if (!m) {
    return (
      <div className="card">
        <div className="strong">No meetup yet</div>
        <div className="tiny muted" style={{ margin: '2px 0 10px' }}>Pick a public place on campus and a time.</div>
        <button className="btn primary block" onClick={() => navigate(`/c/${convId}/meetup`)}>Arrange meetup</button>
      </div>
    )
  }

  const mine = m.confirmedBy.includes(me)
  return (
    <div className="card thread-meetup-card">
      <div className="between">
        <div className="strong">{confirmed ? 'Meetup confirmed' : 'Suggested meetup'}</div>
        {confirmed && <span className="chip accent">Confirmed</span>}
      </div>
      <div style={{ marginTop: 6 }}><Icon name="calendar" /> {fmtDateLong(m.date)} · {fmtTime(m.time)}</div>
      <div className="muted"><Icon name="pin" /> {m.location}</div>

      {!confirmed && (
        <>
          <div className="tiny muted" style={{ marginTop: 6 }}>
            {mine ? `Waiting for ${other.name} to confirm.` : `${other.name} suggested this.`}
          </div>
          <div className="btnrow" style={{ marginTop: 10 }}>
            {!mine && (
              <button className="btn sm primary" onClick={() => { actions.confirmMeetup(convId); navigate(`/c/${convId}/confirmed`) }}>Confirm</button>
            )}
            <button className="btn sm" onClick={() => navigate(`/c/${convId}/meetup`)}>Suggest another</button>
          </div>
        </>
      )}

      {confirmed && (
        <>
          <div className="tiny muted" style={{ margin: '8px 0' }}>
            {conv.trade.completedBy.includes(me)
              ? `You confirmed receipt. Waiting for ${other.name}.`
              : 'Met up already? Confirm you received everything.'}
          </div>
          <div className="btnrow meetup-actions">
            {conv.trade.completedBy.includes(me)
              ? <button className="btn sm" onClick={() => navigate(`/c/${convId}/rate`)}>
                {conv.trade.ratings.some(r => r.by === me) ? 'Edit rating' : `Rate ${other.name.split(' ')[0]}`}
              </button>
              : <button className="btn sm primary" onClick={() => navigate(`/c/${convId}/receipt`)}>Confirm receipt &amp; rate</button>}
            <button className="btn sm" onClick={() => navigate(`/c/${convId}/confirmed`)}>Meetup details</button>
          </div>
        </>
      )}
    </div>
  )
}

/* ----------------------------- completed ---------------------------- */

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
      <div className="strong"><Icon name="check" /> Trade completed</div>
      <div className="tiny muted" style={{ marginTop: 2 }}>
        {conv.trade.completedAt ? relTime(conv.trade.completedAt) : ''} · {other.name} is now at <Icon name="star" fill /> {rating(other).toFixed(1)}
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
          <div className="strong"><StarRow n={theirs.stars} /></div>
          {theirs.text && <div className="tiny muted">“{theirs.text}”</div>}
        </div>
      )}
    </div>
  )
}
