import { useEffect } from 'react'
import { back, navigate, useRoute } from '../router'
import { Icon } from '../icons'
import { notificationsFor, unseenNotices } from '../logic'
import { useActions, useStore } from '../store'
import { Empty, relTime } from '../ui'
import { TradeHistory } from './Profile'

const NOTICE_ICON = { counter: 'swap', unavailable: 'alert', relisted: 'refresh', deleted: 'trash' } as const

export default function Trades() {
  const { state } = useStore()
  const notices = notificationsFor(state, state.currentUserId)
  // Settings opens this page as plain trade history; the inbox bell adds the updates on top
  const historyOnly = useRoute().query.get('view') === 'history'
  const actions = useActions()
  const unseen = unseenNotices(state, state.currentUserId).length
  // looking at the bell clears its unread dot
  useEffect(() => { if (!historyOnly && unseen > 0) actions.markNoticesSeen() }, [historyOnly, unseen])
  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
        <h1>{historyOnly ? 'Trade history' : 'Notifications'}</h1>
      </div>
      {!historyOnly && <>
      <div className="label" style={{ margin: '12px 0 8px' }}>Updates</div>
      {notices.length === 0 && <Empty icon="bell" title="Nothing new" note="Counter-offers and changes to your favorites show up here." />}
      {notices.map(n => (
        <button key={n.id} className="card row" style={{ width: '100%', textAlign: 'left' }} onClick={() => navigate(n.to)}>
          <Icon name={NOTICE_ICON[n.kind]} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className="strong tiny" style={{ display: 'block' }}>{n.text}</span>
            {n.at && <span className="tiny muted">{relTime(n.at)}</span>}
          </span>
          <Icon name="chevronRight" />
        </button>
      ))}
      <div className="divider" />
      </>}
      <TradeHistory />
    </>
  )
}
