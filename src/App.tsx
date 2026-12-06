import { useEffect, useMemo } from 'react'
import { Icon } from './icons'
import { navigate, useRoute } from './router'
import { unreadCount, useStore } from './store'
import { ToastHost } from './ui'
import { FavoriteGroupPrompt } from './components'
import Compose from './screens/Compose'
import ConversationScreen from './screens/Conversation'
import Favorites from './screens/Favorites'
import Inbox from './screens/Inbox'
import Listings from './screens/Listings'
import OfferPicker from './screens/OfferPicker'
import PostDetail from './screens/PostDetail'
import Profile, { PublicProfile } from './screens/Profile'
import PublishSuccess from './screens/PublishSuccess'
import Requests from './screens/Requests'
import Settings from './screens/Settings'
import Trades from './screens/Trades'
import {
  AllSet, ArrangeMeetup, ConfirmReceipt, CreateOffer, MeetupConfirmed, MeetupSent, OfferSent, RateUser, TradeAccepted,
} from './screens/TradeFlow'

const TABS = [
  { key: 'listings', icon: 'layers', label: 'Listings', to: '/listings' },
  { key: 'requests', icon: 'help', label: 'Requests', to: '/requests' },
  { key: 'compose', icon: 'plusSquare', label: 'Post', to: '/compose' },
  { key: 'inbox', icon: 'mail', label: 'Inbox', to: '/inbox' },
  { key: 'profile', icon: 'user', label: 'Profile', to: '/profile' },
]

function Screen() {
  const route = useRoute()
  const [head, second, third, fourth] = route.parts

  switch (head) {
    case 'listings': return <Listings />
    case 'requests': return <Requests />
    case 'compose': return (
      <Compose
        key={route.raw}
        editId={route.query.get('edit') || undefined}
        initialKind={(route.query.get('kind') as any) || undefined}
        initialType={(route.query.get('type') as any) || undefined}
        showBack={route.raw !== '/compose'}
        returnTo={route.query.get('returnTo') || undefined}
      />
    )
    case 'inbox': return <Inbox />
    case 'profile': return <Profile key={route.query.get('tab') || 'listings'} tab={(route.query.get('tab') as any) || undefined} />
    case 'favorites': return <Favorites />
    case 'trades': return <Trades />
    case 'settings': return <Settings />
    case 'p': return <PostDetail key={route.raw} postId={second} returnTo={route.query.get('returnTo') || undefined} />
    case 'published': return <PublishSuccess key={route.raw} postId={second} returnTo={route.query.get('returnTo') || undefined} />
    case 'u': return <PublicProfile key={second} userId={second} />
    case 'c':
      switch (third) {
        case 'pick': return <OfferPicker key={route.raw} convId={second} userId={fourth} preselectId={route.query.get('select') || undefined} />
        case 'offer': return <CreateOffer key={second} convId={second} />
        case 'sent': return <OfferSent convId={second} />
        case 'accepted': return <TradeAccepted convId={second} />
        case 'meetup': return <ArrangeMeetup key={second} convId={second} />
        case 'meetup-sent': return <MeetupSent convId={second} />
        case 'confirmed': return <MeetupConfirmed convId={second} />
        case 'receipt': return <ConfirmReceipt convId={second} />
        case 'rate': return <RateUser key={second} convId={second} />
        case 'done': return <AllSet convId={second} />
        default: return <ConversationScreen key={second} convId={second} hidePostTitle={route.query.get('source') === 'profile'} />
      }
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

  const hideTabs = head === 'published' || (head === 'c' && !['offer', 'confirmed', 'done'].includes(route.parts[2]))

  const activeTab =
    head === 'favorites' ? 'listings'
      : head === 'c' ? 'inbox'
        : head === 'u' ? ''
          : head === 'settings' || head === 'trades' ? 'profile'
          : head === 'p' ? '' : head

  return (
    <ToastHost>
      <div className="phone">
        <div className="screen">
          <Screen />
        </div>
        {!hideTabs && <nav className="tabbar" aria-label="Main">
          {TABS.map(t => (
            <button key={t.key} className={t.key === 'compose' ? 'post-tab' : undefined} aria-pressed={activeTab === t.key} onClick={() => navigate(t.to)}>
              <span className="tabic"><Icon name={t.icon} /></span>
              {t.label}
              {t.key === 'inbox' && unread > 0 && <span className="dot" aria-label={`${unread} unread`} />}
            </button>
          ))}
        </nav>}
      </div>
      <FavoriteGroupPrompt />
    </ToastHost>
  )
}
