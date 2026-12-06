import { useMemo, useState } from 'react'
import { Icon } from '../icons'
import { inboxTab, tradeBadge, type InboxTab } from '../logic'
import { navigate } from '../router'
import { otherParty, unreadCount, useStore } from '../store'
import type { Conversation, TradeItem } from '../types'
import { Avatar, Empty, Thumb, fmtDateLong, fmtTime, relTime } from '../ui'

const TABS: { value: InboxTab; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'archived', label: 'Archived' },
]

const EMPTY: Record<InboxTab, { icon: string; title: string; note: string }> = {
  active: { icon: 'message', title: 'No active conversations', note: 'Message someone from a listing or reply to a request.' },
  accepted: { icon: 'swap', title: 'No accepted trades yet', note: 'Once an offer is accepted it moves here so you can arrange the meetup.' },
  archived: { icon: 'folder', title: 'Nothing archived', note: 'Completed trades are kept here.' },
}

export default function Inbox() {
  const { state } = useStore()
  const me = state.currentUserId
  const [tab, setTab] = useState<InboxTab>('active')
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
      .filter(c => inboxTab(c) === tab)
      .filter(matches)
      .sort((a, b) => (b.messages.at(-1)?.at || b.createdAt).localeCompare(a.messages.at(-1)?.at || a.createdAt))
  }, [mine, tab, q, state.students, state.posts, me])

  const counts = useMemo(() => {
    const n: Record<InboxTab, number> = { active: 0, accepted: 0, archived: 0 }
    mine.forEach(c => { n[inboxTab(c)]++ })
    return n
  }, [mine])

  const ItemThumb = ({ item }: { item?: TradeItem }) => {
    const post = item?.postId ? state.posts.find(p => p.id === item.postId) : undefined
    if (post) return <Thumb post={post} size="xs" />
    return <div className="thumb-img xs" aria-hidden><Icon name={item ? 'gift' : 'help'} /></div>
  }

  return (
    <>
      <div className="topbar">
        <h1>Inbox</h1>
        <button className="iconbtn" aria-label="Trade history" onClick={() => navigate('/trades')}><Icon name="bell" /></button>
      </div>

      <div className="search" style={{ marginBottom: 12 }}>
        <span aria-hidden><Icon name="search" /></span>
        <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Search conversations" aria-label="Search conversations" />
      </div>

      <div className="chips inbox-tabs" role="tablist">
        {TABS.map(t => (
          <button key={t.value} role="tab" aria-pressed={tab === t.value}
            className={`chip lg selectable ${tab === t.value ? 'selected' : ''}`} onClick={() => setTab(t.value)}>
            {t.label}{counts[t.value] ? ` (${counts[t.value]})` : ''}
          </button>
        ))}
      </div>

      {list.length === 0 && <Empty {...EMPTY[tab]} />}

      {list.map(c => {
        const otherId = otherParty(c, me)
        const other = state.students.find(s => s.id === otherId)
        const last = c.messages.filter(m => m.senderId !== 'system').at(-1)
        const unread = unreadCount(c, me)
        const badge = tradeBadge(c, me)
        const offers = c.trade.proposal?.offers || c.trade.offers
        const giving = offers[me] || []
        const getting = offers[otherId] || []
        const hasItems = giving.length > 0 || getting.length > 0
        const showMeetup = tab !== 'active' && c.trade.meetup

        return (
          <button key={c.id} className="msgline" onClick={() => navigate(`/c/${c.id}`)}>
            <Avatar student={other} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="row" style={{ gap: 7 }}>
                <span className="strong">{other?.name}</span>
                {badge && (
                  <span className={`chip ${badge === 'Confirmed' || badge === 'Completed' ? 'accent' : badge.includes('received') ? 'warn' : ''}`}>
                    {badge}
                  </span>
                )}
                <span style={{ flex: 1 }} />
                {unread > 0 && <span className="unread-dot" aria-label={`${unread} unread`} />}
                <span className="tiny muted">{relTime(c.messages.at(-1)?.at || c.createdAt)}</span>
              </div>

              {tab === 'active' && (
                <div className="tiny muted" style={{ marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {last ? last.text : 'No messages yet'}
                </div>
              )}

              <div className="row" style={{ marginTop: 7, gap: 10 }}>
                {hasItems && (
                  <div className="row swap" style={{ gap: 6 }}>
                    <ItemThumb item={giving[0]} />
                    <span className="muted" aria-label="for"><Icon name="swap" /></span>
                    <ItemThumb item={getting[0]} />
                  </div>
                )}
                {showMeetup && c.trade.meetup && (
                  <div className="tiny" style={{ minWidth: 0 }}>
                    <div className="strong"><Icon name="pin" /> Meet: {c.trade.meetup.location}</div>
                    <div className="muted">{fmtDateLong(c.trade.meetup.date)}, {fmtTime(c.trade.meetup.time)}</div>
                  </div>
                )}
              </div>
            </div>
            <span className="muted" aria-hidden style={{ alignSelf: 'center' }}><Icon name="chevronRight" /></span>
          </button>
        )
      })}
    </>
  )
}
