import { useMemo, useState } from 'react'
import { Icon } from '../icons'
import { inboxTab, tradeBadge, unseenNotices, type InboxTab } from '../logic'
import { navigate } from '../router'
import { blockedBetween, otherParty, unreadCount, useStore } from '../store'
import type { Conversation, TradeItem } from '../types'
import { Avatar, Empty, Thumb, fmtDateLong, fmtTime, relTime } from '../ui'

const TABS: { value: InboxTab; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'archived', label: 'Archived' },
]

type ArchivedTab = 'completed' | 'declined' | 'cancelled'

const ARCHIVED_TABS: { value: ArchivedTab; label: string }[] = [
  { value: 'completed', label: 'Completed' },
  { value: 'declined', label: 'Declined' },
  { value: 'cancelled', label: 'Canceled' },
]

const EMPTY: Record<InboxTab, { icon: string; title: string; note: string }> = {
  active: { icon: 'message', title: 'No active conversations', note: 'Message someone from a listing or reply to a request.' },
  accepted: { icon: 'swap', title: 'No accepted trades yet', note: 'Once an offer is accepted it moves here so you can arrange the meetup.' },
  archived: { icon: 'folder', title: 'No offers here', note: 'Archived offers will appear in this tab.' },
}

export default function Inbox() {
  const { state } = useStore()
  const me = state.currentUserId
  const [tab, setTab] = useState<InboxTab>('active')
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'received' | 'sent'>('all')
  const [archivedTab, setArchivedTab] = useState<ArchivedTab>('completed')
  const [q, setQ] = useState('')

  const mine = useMemo(
    () => state.conversations.filter(c => c.participants.includes(me) && !blockedBetween(state, me, otherParty(c, me))),
    [state.conversations, state.userData, me],
  )
  const activeConversations = useMemo(
    () => mine.filter(c => inboxTab(c) === 'active' && c.messages.length > 0),
    [mine],
  )
  const unreadActiveCount = useMemo(
    () => activeConversations.filter(c => unreadCount(c, me) > 0).length,
    [activeConversations, me],
  )

  // a pending offer (or counter) waiting on me is "received"; one I am waiting on is "sent"
  const offerDirection = (c: Conversation) =>
    c.trade.proposal?.status === 'pending' ? (c.trade.proposal.by === me ? 'sent' : 'received') : null

  const hasUnseen = unseenNotices(state, me).length > 0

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
      .filter(c => tab !== 'active' || c.messages.length > 0)
      .filter(c => {
        if (tab !== 'active' || activeFilter === 'all') return true
        if (activeFilter === 'unread') return unreadCount(c, me) > 0
        return offerDirection(c) === activeFilter
      })
      .filter(c => tab !== 'archived' || (
        archivedTab === 'completed'
          ? c.trade.status === 'completed'
          : c.trade.archiveReason === archivedTab
      ))
      .filter(matches)
      .sort((a, b) => (b.messages.at(-1)?.at || b.createdAt).localeCompare(a.messages.at(-1)?.at || a.createdAt))
  }, [mine, tab, activeFilter, archivedTab, q, state.students, state.posts, me])

  const counts = useMemo(() => {
    const n: Record<InboxTab, number> = { active: activeConversations.length, accepted: 0, archived: 0 }
    mine.forEach(c => {
      const currentTab = inboxTab(c)
      if (currentTab !== 'active') n[currentTab]++
    })
    return n
  }, [mine, activeConversations])

  const archivedCounts = useMemo(() => {
    const n: Record<ArchivedTab, number> = { completed: 0, declined: 0, cancelled: 0 }
    mine.forEach(c => {
      if (c.trade.status === 'completed') n.completed++
      else if (c.trade.archiveReason) n[c.trade.archiveReason]++
    })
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
        <button className="iconbtn" aria-label={hasUnseen ? 'Notifications (unread)' : 'Notifications'} style={{ position: 'relative' }}
          onClick={() => navigate('/trades')}>
          <Icon name="bell" />
          {hasUnseen && <span className="bell-dot" aria-hidden />}
        </button>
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

      {tab === 'active' && (
        <div className="chips inbox-subtabs" role="tablist" aria-label="Active conversations">
          {([
            { value: 'all', label: 'All' },
            { value: 'unread', label: 'Unread' },
            { value: 'received', label: 'Offers received' },
            { value: 'sent', label: 'Offers sent' },
          ] as const).map(t => (
            <button key={t.value} role="tab" aria-pressed={activeFilter === t.value}
              className={`chip selectable inbox-subtab ${activeFilter === t.value ? 'selected' : ''}`}
              onClick={() => setActiveFilter(t.value)}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {tab === 'archived' && (
        <div className="chips inbox-tabs" role="tablist" aria-label="Archived offers">
          {ARCHIVED_TABS.map(t => (
            <button key={t.value} role="tab" aria-pressed={archivedTab === t.value}
              className={`chip selectable inbox-subtab ${archivedTab === t.value ? 'selected' : ''}`}
              onClick={() => setArchivedTab(t.value)}>
              {t.label}{archivedCounts[t.value] ? ` (${archivedCounts[t.value]})` : ''}
            </button>
          ))}
        </div>
      )}

      {list.length === 0 && <Empty {...(tab === 'archived'
        ? { ...EMPTY.archived, title: `No ${archivedTab} offers` }
        : EMPTY[tab])} />}

      {list.map(c => {
        const otherId = otherParty(c, me)
        const other = state.students.find(s => s.id === otherId)
        const last = c.messages.filter(m => m.senderId !== 'system').at(-1) || c.messages.at(-1)
        const unread = unreadCount(c, me)
        const badge = tradeBadge(c, me)
        const offers = c.trade.proposal?.offers || c.trade.offers
        const giving = offers[me] || []
        const getting = offers[otherId] || []
        const hasItems = giving.length > 0 || getting.length > 0
        const showMeetup = tab !== 'active' && c.trade.meetup

        return (
          <button key={c.id} className={`msgline${unread > 0 ? ' unread' : ''}`} onClick={() => navigate(`/c/${c.id}`)}>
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
                <div className={`tiny muted inbox-preview${last?.senderId === 'system' ? ' inbox-preview-update' : ''}`}>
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
                    <div className="strong"><Icon name="calendar" /> {fmtDateLong(c.trade.meetup.date)} · {fmtTime(c.trade.meetup.time)}</div>
                    <div className="muted"><Icon name="pin" /> Meet at {c.trade.meetup.location}</div>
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
