import { useMemo, useState } from 'react'
import { navigate } from '../router'
import { otherParty, unreadCount, useStore } from '../store'
import type { Conversation } from '../types'
import { Avatar, Empty, Segment, Thumb, fmtDateLong, fmtTime, relTime } from '../ui'

type Tab = 'negotiating' | 'confirmed'

export default function Inbox() {
  const { state } = useStore()
  const me = state.currentUserId
  const [tab, setTab] = useState<Tab>('negotiating')
  const [q, setQ] = useState('')

  const mine = useMemo(
    () => state.conversations.filter(c => c.participants.includes(me)),
    [state.conversations, me],
  )

  const list = useMemo(() => {
    const matches = (c: Conversation) => {
      if (!q.trim()) return true
      const other = state.students.find(s => s.id === otherParty(c, me))
      const post = state.posts.find(p => p.id === c.postId)
      const hay = [other?.name, post?.title, ...c.messages.map(m => m.text)].join(' ').toLowerCase()
      return hay.includes(q.toLowerCase())
    }
    return mine
      .filter(c => (tab === 'confirmed' ? c.trade.status === 'confirmed' : c.trade.status === 'negotiating'))
      .filter(matches)
      .sort((a, b) => {
        const la = a.messages.at(-1)?.at || a.createdAt
        const lb = b.messages.at(-1)?.at || b.createdAt
        return lb.localeCompare(la)
      })
  }, [mine, tab, q, state.students, state.posts, me])

  const completed = mine.filter(c => c.trade.status === 'completed').length

  return (
    <>
      <div className="topbar">
        <h1>Inbox</h1>
        <button className="iconbtn" aria-label="Trade history" onClick={() => navigate('/trades')}>🔔</button>
      </div>

      <div className="search" style={{ marginBottom: 12 }}>
        <span aria-hidden>🔍</span>
        <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Search conversations" aria-label="Search conversations" />
      </div>

      <Segment
        value={tab}
        onChange={(v: Tab) => setTab(v)}
        options={[{ value: 'negotiating', label: 'Negotiating' }, { value: 'confirmed', label: 'Confirmed upcoming' }]}
      />

      <div style={{ height: 10 }} />

      {list.length === 0 && (
        <Empty
          icon={tab === 'confirmed' ? '📅' : '💬'}
          title={tab === 'confirmed' ? 'No confirmed meetups yet' : 'No active conversations'}
          note={tab === 'confirmed'
            ? 'Agree on a trade and a meetup, and it shows up here.'
            : 'Message someone from a listing or reply to a request.'}
        />
      )}

      {list.map(c => {
        const other = state.students.find(s => s.id === otherParty(c, me))
        const post = state.posts.find(p => p.id === c.postId)
        const last = c.messages.at(-1)
        const unread = unreadCount(c, me)
        return (
          <button key={c.id} className="msgline" onClick={() => navigate(`/c/${c.id}`)}>
            <Avatar student={other} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="between">
                <span className="strong">{other?.name}</span>
                <span className="tiny muted">{relTime(last?.at || c.createdAt)}</span>
              </div>
              <div className="row" style={{ marginTop: 4, gap: 8 }}>
                {post && <Thumb post={post} size="xs" />}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="tiny strong" style={{ marginBottom: 2 }}>
                    {post?.title}
                    {c.trade.status === 'confirmed' && <span className="chip accent" style={{ marginLeft: 6 }}>Confirmed</span>}
                  </div>
                  {c.trade.status === 'confirmed' && c.trade.meetup ? (
                    <div className="tiny muted">
                      📍 {c.trade.meetup.location}<br />
                      {fmtDateLong(c.trade.meetup.date)}, {fmtTime(c.trade.meetup.time)}
                    </div>
                  ) : (
                    <div className="tiny muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {last ? (last.senderId === 'system' ? last.text : `“${last.text}”`) : 'No messages yet'}
                    </div>
                  )}
                </div>
                {unread > 0 && <span className="chip warn">{unread}</span>}
              </div>
            </div>
            <span className="muted" aria-hidden>›</span>
          </button>
        )
      })}

      {tab === 'negotiating' && completed > 0 && (
        <button className="btn block" style={{ marginTop: 16 }} onClick={() => navigate('/trades')}>
          View {completed} completed trade{completed === 1 ? '' : 's'}
        </button>
      )}
    </>
  )
}
