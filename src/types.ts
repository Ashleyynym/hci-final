export type ID = string

export type Student = {
  id: ID
  name: string
  verified: boolean
  classYear: string
  major: string
  bio: string
  instagram?: string
  avatar: string // legacy emoji avatar
  avatarImage?: string
  color: string
  successfulTrades: number
  ratingSum: number
  ratingCount: number
}

export type PostKind = 'listing' | 'request'
export type ItemType = 'good' | 'service'
export type Frequency = 'one-time' | 'recurring'
export type AcceptKind = 'goods' | 'services' | 'both'
export type Condition = 'New' | 'Like new' | 'Good' | 'Fair' | 'Well-loved'
export type ListingStatus = 'live' | 'ended' | 'traded'
export type RequestStatus = 'open' | 'closed'

/** A single post. Covers good/service listings and good/service requests. */
export type Post = {
  id: ID
  kind: PostKind
  type: ItemType
  ownerId: ID
  title: string
  description: string
  category: string
  images: string[] // emoji glyph or data-url
  createdAt: string

  // listings
  condition?: Condition // good listings
  frequency?: Frequency // all listings
  acceptKind?: AcceptKind // what the poster takes in exchange
  social?: string // service listings - instagram handle
  tags?: string[] // free-form labels the poster adds
  tradeOptions: string[] // "open to" / "can offer" chips
  openToOther: boolean
  status: ListingStatus | RequestStatus

  // requests
  neededBy?: string | null // ISO yyyy-mm-dd
}

export type SavedPost = { postId: ID; groupId: ID | null; savedAt: string }
export type FavGroup = { id: ID; name: string }

export type Message = {
  id: ID
  senderId: ID | 'system'
  text: string
  at: string
}

export type TradeItem = {
  id: ID
  label: string
  postId?: ID
  detail?: string
}

export type Proposal = {
  id: ID
  by: ID
  at: string
  offers: Record<ID, TradeItem[]>
  status: 'pending' | 'accepted' | 'declined' | 'cancelled'
}

export type ArchiveReason = 'declined' | 'cancelled'

export type Meetup = {
  location: string
  date: string
  time: string
  proposedBy: ID
  confirmedBy: ID[]
}

export type Trade = {
  offers: Record<ID, TradeItem[]>
  proposal: Proposal | null
  history: Proposal[]
  meetup: Meetup | null
  status: 'negotiating' | 'confirmed' | 'completed'
  archiveReason?: ArchiveReason
  completedBy: ID[]
  completedAt?: string
  ratings: { by: ID; of: ID; stars: number; text: string; at: string }[]
}

export type Conversation = {
  id: ID
  postId: ID
  participants: [ID, ID]
  messages: Message[]
  readAt: Record<ID, string>
  trade: Trade
  createdAt: string
}

export type ConversationReport = {
  id: ID
  conversationId: ID
  reporterId: ID
  reason: 'spam' | 'harassment' | 'inappropriate' | 'other'
  createdAt: string
}

export type UserData = {
  saved: SavedPost[]
  groups: FavGroup[]
  blocked?: ID[] // students this user has blocked
  deletedNotices?: { id: string; title: string; at: string }[] // favorites whose listing was deleted
  seenNotices?: string[] // ids of bell updates already looked at
}

export type AppState = {
  version: number
  currentUserId: ID
  students: Student[]
  posts: Post[]
  conversations: Conversation[]
  reports?: ConversationReport[]
  userData: Record<ID, UserData>
}
