import { useEffect, useMemo } from 'react'
import { navigate, useRoute } from './router'
import { unreadCount, useStore } from './store'
import { ToastHost } from './ui'
import Compose from './screens/Compose'
import ConversationScreen from './screens/Conversation'
import Favorites from './screens/Favorites'
import Inbox from './screens/Inbox'
import Listings from './screens/Listings'
import PostDetail from './screens/PostDetail'
import Profile, { PublicProfile } from './screens/Profile'
import Requests from './screens/Requests'
import Settings from './screens/Settings'
import Trades from './screens/Trades'

const TABS = [
  { key: 'listings', icon: '🗂', label: 'Listings', to: '/listings' },
  { key: 'requests', icon: '🙋', label: 'Requests', to: '/requests' },
  { key: 'compose', icon: '➕', label: 'Post', to: '/compose' },
  { key: 'inbox', icon: '✉️', label: 'Inbox', to: '/inbox' },
  { key: 'profile', icon: '👤', label: 'Profile', to: '/profile' },
]

function Screen() {
  const route = useRoute()
  const [head, second] = route.parts

  switch (head) {
    case 'listings': return <Listings />
    case 'requests': return <Requests />
    case 'compose': return (
      <Compose
        key={route.raw}
        editId={route.query.get('edit') || undefined}
        initialKind={(route.query.get('kind') as any) || undefined}
      />
    )
    case 'inbox': return <Inbox />
    case 'profile': return <Profile key={route.query.get('tab') || 'listings'} tab={(route.query.get('tab') as any) || undefined} />
    case 'favorites': return <Favorites />
    case 'trades': return <Trades />
    case 'settings': return <Settings />
    case 'p': return <PostDetail key={second} postId={second} />
    case 'u': return <PublicProfile key={second} userId={second} />
    case 'c': return <ConversationScreen key={second} convId={second} initialTab={(route.query.get('tab') as any) || undefined} />
    default: return <Listings />
  }
}

export default function App() {
  const route = useRoute()
  const { state } = useStore()
  const head = route.parts[0] || 'listings'

  const unread = useMemo(() => state.conversations
    .filter(c => c.participants.includes(state.currentUserId))
    .reduce((n, c) => n + (unreadCount(c, state.currentUserId) > 0 ? 1 : 0), 0),
    [state.conversations, state.currentUserId])

  // keep the screen scrolled to the top when the route changes
  useEffect(() => {
    document.querySelector('.screen')?.scrollTo({ top: 0 })
  }, [route.raw])

  const activeTab =
    head === 'favorites' ? 'listings'
      : head === 'c' ? 'inbox'
        : head === 'u' || head === 'settings' || head === 'trades' ? 'profile'
          : head === 'p' ? '' : head

  return (
    <ToastHost>
      <div className="phone">
        <div className="screen">
          <Screen />
        </div>
        <nav className="tabbar" aria-label="Main">
          {TABS.map(t => (
            <button key={t.key} aria-pressed={activeTab === t.key} onClick={() => navigate(t.to)}>
              <span className="ic" aria-hidden>{t.icon}</span>
              {t.label}
              {t.key === 'inbox' && unread > 0 && <span className="dot" aria-label={`${unread} unread`} />}
            </button>
          ))}
        </nav>
      </div>
    </ToastHost>
  )
}
