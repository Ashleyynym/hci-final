import { useEffect, useRef, useState } from 'react'
import { Icon, StarRow } from '../icons'
import { ListingCard, RequestCard, ServiceRowCard } from '../components'
import { back, navigate, withReturnTo } from '../router'
import { blockedBetween, otherParty, rating, useActions, useStore } from '../store'
import type { ItemType, Post, Student, TradeItem } from '../types'
import {
  Avatar, Empty, Segment, Sheet, Thumb, UnderlineTabs, deadlineLabel, fmtDateLong, fmtTime, imageFileToDataUrl, relTime, requestTitle, useToast,
} from '../ui'
import { FavoritesView } from './Favorites'

type Tab = 'listings' | 'requests' | 'liked'

const TYPE_OPTIONS: { value: ItemType; label: string }[] = [
  { value: 'good', label: 'Goods' },
  { value: 'service', label: 'Services' },
]

function ReviewsSheet({ student, open, onClose }: { student: Student; open: boolean; onClose: () => void }) {
  const { state } = useStore()
  const reviews = state.conversations
    .flatMap(c => c.trade.ratings
      .filter(review => review.of === student.id)
      .map(review => ({ review, conversationId: c.id })))
    .sort((a, b) => b.review.at.localeCompare(a.review.at))

  return (
    <Sheet open={open} onClose={onClose} title={`${student.name}'s reviews`}>
      {reviews.length === 0
        ? <Empty icon="star" title="No written reviews yet" />
        : reviews.map(({ review, conversationId }) => {
          const reviewer = state.students.find(s => s.id === review.by)
          return (
            <div key={`${conversationId}-${review.by}`} className="card">
              <div className="between">
                <div className="row"><Avatar student={reviewer} size="sm" /><span className="strong">{reviewer?.name || 'Student'}</span></div>
                <StarRow n={review.stars} />
              </div>
              <div className="tiny muted" style={{ marginTop: 4 }}>{relTime(review.at)}</div>
              <p style={{ margin: '9px 0 0', whiteSpace: 'pre-wrap' }}>{review.text.trim() || 'No written comment.'}</p>
            </div>
          )
        })}
    </Sheet>
  )
}

export default function Profile({ tab: initialTab }: { tab?: string }) {
  const { me, state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>(initialTab === 'requests' || initialTab === 'liked' ? initialTab : 'listings')
  const [reviewsOpen, setReviewsOpen] = useState(false)
  const [editingDetails, setEditingDetails] = useState(false)
  const [classYear, setClassYear] = useState(me.classYear)
  const [major, setMajor] = useState(me.major)
  const [bio, setBio] = useState(me.bio)
  const avatarInput = useRef<HTMLInputElement>(null)
  useEffect(() => {
    setClassYear(me.classYear)
    setMajor(me.major)
    setBio(me.bio)
  }, [me.id, me.classYear, me.major, me.bio])

  const changeProfilePicture = async (file?: File) => {
    if (!file) return
    try {
      actions.saveProfile({ avatarImage: await imageFileToDataUrl(file) })
      toast('Profile picture updated')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not load that picture. Try another image.')
    }
    if (avatarInput.current) avatarInput.current.value = ''
  }

  return (
    <>
      <div className="topbar profile-head">
        <div className="profile-id">
          <button className="profile-avatar-button" aria-label="Change profile picture" onClick={() => avatarInput.current?.click()}>
            <Avatar student={me} size="lg" />
            <span className="profile-avatar-edit"><Icon name="camera" /></span>
          </button>
          <h1>{me.name}</h1>
        </div>
        <button className="iconbtn profile-gear" aria-label="Settings" onClick={() => navigate('/settings')}><Icon name="settings" /></button>
      </div>
      <input ref={avatarInput} type="file" accept="image/*" aria-label="Choose profile picture" hidden
        onChange={e => { void changeProfilePicture(e.target.files?.[0]) }} />

      <div style={{ textAlign: 'center' }}>
        {me.instagram
          ? (
            <a className="linkbtn instagram-link" href={`https://instagram.com/${me.instagram}`} target="_blank" rel="noreferrer">
              <Icon name="instagram" /> {me.instagram}
            </a>
          )
          : <button className="linkbtn tiny" onClick={() => navigate('/settings')}>Add your Instagram <Icon name="arrowRight" /></button>}
        <div style={{ maxWidth: 350, margin: '5px auto 0' }}>
          {editingDetails
            ? <>
              <div className="field">
                <label htmlFor="profile-class-year">Class year</label>
                <input id="profile-class-year" type="text" value={classYear} onChange={e => setClassYear(e.target.value)} placeholder="e.g. 2028" />
              </div>
              <div className="field">
                <label htmlFor="profile-major">Major</label>
                <input id="profile-major" type="text" value={major} onChange={e => setMajor(e.target.value)} placeholder="e.g. Biology" />
              </div>
              <div className="field">
                <label htmlFor="profile-bio">Bio</label>
                <textarea id="profile-bio" value={bio} onChange={e => setBio(e.target.value)} placeholder="A little about you" />
              </div>
              <div className="btnrow" style={{ marginTop: 6 }}>
                <button className="btn sm" onClick={() => {
                  setClassYear(me.classYear)
                  setMajor(me.major)
                  setBio(me.bio)
                  setEditingDetails(false)
                }}>Cancel</button>
                <button className="btn sm primary" onClick={() => {
                  actions.saveProfile({ classYear: classYear.trim(), major: major.trim(), bio: bio.trim() })
                  setEditingDetails(false)
                  toast('Profile details updated')
                }}>Save profile</button>
              </div>
            </>
            : <div className="row" style={{ justifyContent: 'center', alignItems: 'flex-start', gap: 5 }}>
              <span className="tiny muted" style={{ marginTop: 4 }}>
                {me.classYear ? `Class of ${me.classYear}` : 'Class year not added'} · {me.major || 'Major not added'}
              </span>
              <button className="linkbtn tiny" aria-label="Edit profile details" onClick={() => setEditingDetails(true)}><Icon name="pencil" /></button>
            </div>}
          {!editingDetails && <p className="tiny muted" style={{ margin: '5px 0 0' }}>{me.bio || 'Add a short bio to your profile.'}</p>}
        </div>
      </div>

      <div className="statbar profile-stats-sticky">
        <button className="stat linkbtn profile-rating" aria-label={`View ${me.ratingCount} reviews`} onClick={() => setReviewsOpen(true)}>
          <div className="n"><Icon name="star" fill /> {rating(me).toFixed(1)}</div>
          <div className="l">Rating</div>
        </button>
        <div className="statdivider" />
        <div className="stat"><div className="n">{me.successfulTrades}</div><div className="l">Successful trades</div></div>
      </div>

      <div className="profile-tabs-sticky">
        <div className="profile-tabs" role="tablist" aria-label="Profile posts">
          {([
            { value: 'listings', title: 'Listings', icon: 'layers' },
            { value: 'requests', title: 'Requests', icon: 'help' },
            { value: 'liked', title: 'Likes', icon: 'heart' },
          ] as const).map(item => (
            <button key={item.value} className="profile-tab" role="tab" aria-label={item.title}
              aria-selected={tab === item.value} aria-pressed={tab === item.value} onClick={() => setTab(item.value)}>
              <Icon name={item.icon} />
              <span className="tiny strong">{item.title}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'listings' && <MyListings />}
      {tab === 'requests' && <MyRequests />}
      {tab === 'liked' && <FavoritesView />}
      <ReviewsSheet student={me} open={reviewsOpen} onClose={() => setReviewsOpen(false)} />
    </>
  )
}

/* ---------------------------- listings ---------------------------- */

/** "Are you sure" sheet for deleting one of your own posts. It spells out the
 *  difference from ending/closing, and offers that softer option instead. */
function DeletePostSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const actions = useActions()
  const toast = useToast()
  const isRequest = post?.kind === 'request'
  const noun = isRequest ? 'request' : 'listing'
  const canSoften = post ? (isRequest ? post.status === 'open' : post.status === 'live') : false
  return (
    <Sheet open={!!post} onClose={onClose} title={`Delete this ${noun}?`}>
      {post && (
        <>
          <p className="strong" style={{ margin: '0 0 6px' }}>{isRequest ? requestTitle(post) : post.title}</p>
          <p className="muted" style={{ fontSize: 14, margin: '0 0 6px' }}>
            {isRequest
              ? <><span className="strong">Closing</span> a request takes it down, but it stays in your Closed requests so you can reopen it later.</>
              : <><span className="strong">Ending</span> a listing takes it down, but it stays in your Past listings so you can relist it later.</>}
          </p>
          <p className="muted" style={{ fontSize: 14, margin: '0 0 14px' }}>
            <span className="strong">Deleting</span> removes it forever. It cannot be brought back.
          </p>
          <div className="stack" style={{ gap: 8 }}>
            {canSoften && (
              <button className="btn block" onClick={() => {
                if (isRequest) { actions.closeRequest(post.id); toast('Request closed — reopen it any time') }
                else { actions.endListing(post.id); toast('Listing ended — relist it any time') }
                onClose()
              }}>{isRequest ? 'Close request instead' : 'End listing instead'}</button>
            )}
            <button className="btn danger block" onClick={() => {
              actions.deletePost(post.id)
              toast(`${isRequest ? 'Request' : 'Listing'} deleted`)
              onClose()
            }}><Icon name="trash" /> Delete forever</button>
            <button className="btn block" onClick={onClose}>Cancel</button>
          </div>
          <div style={{ height: 8 }} />
        </>
      )}
    </Sheet>
  )
}

function MyListings() {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const [live, setLive] = useState<'live' | 'past'>('live')
  const [type, setType] = useState<ItemType>('good')
  const [offersPost, setOffersPost] = useState<Post | null>(null)
  const [deleting, setDeleting] = useState<Post | null>(null)

  const list = state.posts.filter(p =>
    p.ownerId === state.currentUserId && p.kind === 'listing' && p.type === type &&
    (live === 'live' ? p.status === 'live' : p.status !== 'live'))

  const offersFor = (postId: string) => state.conversations
    .filter(c => c.postId === postId && c.participants.includes(state.currentUserId) &&
      !c.trade.archiveReason && c.trade.status !== 'completed' &&
      c.trade.proposal?.status === 'pending' && c.trade.proposal.by !== state.currentUserId)
    .sort((a, b) => b.trade.proposal!.at.localeCompare(a.trade.proposal!.at))

  const selectedOffers = offersPost ? offersFor(offersPost.id) : []

  const offerThumb = (item?: TradeItem) => {
    const post = item?.postId ? state.posts.find(candidate => candidate.id === item.postId) : undefined
    if (post) return <Thumb key={item?.id} post={post} size="xs" />
    return <div key={item?.id || 'empty'} className="thumb-img xs" aria-hidden>
      <Icon name={item ? 'gift' : 'help'} />
    </div>
  }

  const tradeFor = (postId: string) => state.conversations.find(c =>
    c.trade.status === 'completed' && c.participants.includes(state.currentUserId) &&
    (c.postId === postId || Object.values(c.trade.offers).flat().some(i => i.postId === postId)))

  const noun = type === 'good' ? 'goods' : 'services'
  const single = type === 'good' ? 'good' : 'service'

  return (
    <>
      <UnderlineTabs value={type} onChange={(v: ItemType) => setType(v)} options={TYPE_OPTIONS} />
      <div style={{ height: 8 }} />
      <div className="profile-status-tabs" role="tablist" aria-label="Listing status">
        {([
          { value: 'live', label: 'Live', icon: 'check' },
          { value: 'past', label: 'Past', icon: 'history' },
        ] as const).map(item => (
          <button key={item.value} role="tab" aria-label={item.label} aria-selected={live === item.value}
            aria-pressed={live === item.value} onClick={() => setLive(item.value)}>
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
      </div>
      <div className="section-title">My {noun}{live === 'past' ? ' (past)' : ''} ({list.length})</div>

      {live === 'live' ? (
        type === 'good'
          ? <div className="grid2">
            {list.map(p => (
              <div key={p.id} className="gcard" role="button" tabIndex={0} onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}
                onKeyDown={e => { if (e.key === 'Enter') navigate(withReturnTo(`/p/${p.id}`, '/profile')) }}>
                <div className="thumb">
                  <Thumb post={p} />
                  <button className="heart" aria-label={`Edit ${p.title}`}
                    onClick={e => { e.stopPropagation(); navigate(`/compose?edit=${p.id}`) }}><Icon name="pencil" /></button>
                  <button className="heart" style={{ right: 'auto', left: 7 }} aria-label={`Delete ${p.title}`}
                    onClick={e => { e.stopPropagation(); setDeleting(p) }} onKeyDown={e => e.stopPropagation()}><Icon name="trash" /></button>
                </div>
                <div className="body">
                  <div className="title">{p.title}</div>
                  <div className="meta">{p.condition}</div>
                  <button className="btn sm profile-offers-button" onClick={e => {
                    e.stopPropagation()
                    setOffersPost(p)
                  }} onKeyDown={e => e.stopPropagation()}>
                    <Icon name="swap" /> {offersFor(p.id).length} {offersFor(p.id).length === 1 ? 'offer' : 'offers'}
                  </button>
                </div>
              </div>
            ))}
            <button className="addtile" onClick={() => navigate(`/compose?kind=listing&type=${type}`)}>
              <span style={{ fontSize: 26 }} aria-hidden><Icon name="plus" /></span>
              Add {single}
            </button>
          </div>
          : <>
            {list.map(p => (
              <ServiceRowCard key={p.id} post={p} returnTo="/profile" editable footer={
                <>
                  <button className="btn sm profile-offers-button" onClick={e => {
                    e.stopPropagation()
                    setOffersPost(p)
                  }} onKeyDown={e => e.stopPropagation()}>
                    <Icon name="swap" /> {offersFor(p.id).length} {offersFor(p.id).length === 1 ? 'offer' : 'offers'}
                  </button>
                  <button className="btn sm danger" aria-label={`Delete ${p.title}`} onClick={e => {
                    e.stopPropagation()
                    setDeleting(p)
                  }} onKeyDown={e => e.stopPropagation()}><Icon name="trash" /> Delete</button>
                </>
              } />
            ))}
            <button className="card row profile-service-add" onClick={() => navigate(`/compose?kind=listing&type=${type}`)}>
              <Icon name="plus" /> Add {single}
            </button>
          </>
      ) : (
        <>
          {list.length === 0 && <Empty icon="history" title={`No past ${noun}`} note="Traded and ended listings show up here." />}
          {type === 'good'
            ? (
              <div className="grid2">
                {list.map(p => {
                  const t = p.status === 'traded' ? tradeFor(p.id) : undefined
                  return (
                    <div key={p.id} className="gcard">
                      <button className="thumb" onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}>
                        <Thumb post={p} />
                      </button>
                      <div className="body">
                        <button className="title" style={{ textAlign: 'left' }} onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}>{p.title}</button>
                        <div className="meta">{p.condition} · {p.status === 'traded' ? 'Traded' : 'Ended'}</div>
                        <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 'auto' }}>
                          <button className="btn sm" onClick={() => { actions.relist(p.id); toast('Relisted — it is live again') }}>Relist</button>
                          {t && <button className="btn sm" onClick={() => navigate(`/c/${t.id}`)}>View trade</button>}
                          <button className="btn sm danger" aria-label={`Delete ${p.title}`} onClick={() => setDeleting(p)}><Icon name="trash" /></button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )
            : list.map(p => {
              const t = p.status === 'traded' ? tradeFor(p.id) : undefined
              return (
                <ServiceRowCard key={p.id} post={p} returnTo="/profile" footer={
                  <>
                    <span className="chip">{p.status === 'traded' ? 'Traded' : 'Ended'}</span>
                    <button className="btn sm" onClick={e => {
                      e.stopPropagation()
                      actions.relist(p.id)
                      toast('Relisted — it is live again')
                    }}>Relist</button>
                    {t && <button className="btn sm" onClick={e => {
                      e.stopPropagation()
                      navigate(`/c/${t.id}`)
                    }}>View trade</button>}
                    <button className="btn sm danger" aria-label={`Delete ${p.title}`} onClick={e => {
                      e.stopPropagation()
                      setDeleting(p)
                    }}><Icon name="trash" /></button>
                  </>
                } />
              )
            })}
        </>
      )}
      <DeletePostSheet post={deleting} onClose={() => setDeleting(null)} />
      <Sheet open={!!offersPost} onClose={() => setOffersPost(null)} title={`Offers for ${offersPost?.title || ''}`}>
        {selectedOffers.length === 0
            ? <Empty icon="swap" title="No offers yet" />
            : <div className="sheet-list">
              {selectedOffers.map(conversation => {
                const proposal = conversation.trade.proposal!
                const proposer = state.students.find(student => student.id === proposal.by)
                const offered = proposal.offers[proposal.by] || []
                const requested = proposal.offers[state.currentUserId] || []
                return (
                  <button key={conversation.id} className="item" onClick={() => {
                    setOffersPost(null)
                    navigate(`/c/${conversation.id}`)
                  }}>
                    <Avatar student={proposer} size="sm" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="strong">{proposer?.name || 'Student'}</div>
                      <div className="row" style={{ gap: 6, margin: '5px 0' }}>
                        {offerThumb(offered[0])}
                        <span className="muted" aria-label="for"><Icon name="swap" /></span>
                        {offerThumb(requested[0])}
                      </div>
                      <div className="tiny muted" style={{ overflowWrap: 'anywhere' }}>
                        {offered.map(item => item.label).join(', ') || 'Their offer'}
                        {' for '}
                        {requested.map(item => item.label).join(', ') || offersPost?.title}
                      </div>
                      <div className="tiny muted">{relTime(proposal.at)}</div>
                    </div>
                    <Icon name="chevronRight" />
                  </button>
                )
              })}
            </div>}
      </Sheet>
    </>
  )
}

/* ---------------------------- requests ---------------------------- */

function MyRequests() {
  const { state } = useStore()
  const actions = useActions()
  const toast = useToast()
  const [status, setStatus] = useState<'open' | 'closed'>('open')
  const [type, setType] = useState<ItemType>('good')
  const [repliesPost, setRepliesPost] = useState<Post | null>(null)
  const [deleting, setDeleting] = useState<Post | null>(null)

  const list = state.posts.filter(p =>
    p.ownerId === state.currentUserId && p.kind === 'request' && p.status === status && p.type === type)

  const repliesFor = (postId: string) =>
    state.conversations.filter(c => {
      if (c.postId !== postId || !c.participants.includes(state.currentUserId)) return false
      const responderId = otherParty(c, state.currentUserId)
      return c.messages.some(message => message.senderId === responderId) ||
        c.trade.proposal?.by === responderId ||
        c.trade.history.some(proposal => proposal.by === responderId)
    }).sort((a, b) => {
      const latestActivity = (conversation: typeof a) =>
        conversation.messages[conversation.messages.length - 1]?.at || conversation.trade.proposal?.at || conversation.createdAt
      return latestActivity(b).localeCompare(latestActivity(a))
    })
  const selectedReplies = repliesPost ? repliesFor(repliesPost.id) : []
  const replyCountButton = (post: Post) => {
    const count = repliesFor(post.id).length
    return (
      <button className="chip reply-count-button" aria-label={`View ${count} replies to ${requestTitle(post)}`}
        onClick={() => setRepliesPost(post)}>
        <Icon name="swap" /> {count} {count === 1 ? 'reply' : 'replies'}
      </button>
    )
  }

  return (
    <>
      <Segment value={status} onChange={(v: 'open' | 'closed') => setStatus(v)}
        options={[{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }]} />
      <div style={{ height: 8 }} />
      <UnderlineTabs value={type} onChange={(v: ItemType) => setType(v)} options={TYPE_OPTIONS} />
      <div style={{ height: 12 }} />

      {list.length === 0 && (
        <Empty icon="file" title={`No ${status} ${type === 'good' ? 'goods' : 'service'} requests`}
          note={status === 'open' ? 'Ask for what you need and say what you can offer.' : undefined} />
      )}

      {type === 'good'
        ? <div className="grid2">
          {list.map(p => (
            <div key={p.id} className="gcard">
              <button className="thumb" onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}>
                <Thumb post={p} />
              </button>
              <div className="body">
                <div className="between" style={{ alignItems: 'flex-start' }}>
                  <button className="title" style={{ textAlign: 'left' }}
                    onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}>{requestTitle(p)}</button>
                  <button className="iconbtn" aria-label={`Edit ${p.title}`} onClick={() => navigate(`/compose?edit=${p.id}`)}>
                    <Icon name="pencil" />
                  </button>
                </div>
                <div className="chips">
                  {p.neededBy
                    ? <span className="chip warn"><Icon name="calendar" /> {deadlineLabel(p.neededBy)}</span>
                    : <span className="chip ghost">No deadline</span>}
                  {replyCountButton(p)}
                </div>
                <div className="tiny muted" style={{ overflowWrap: 'anywhere' }}>Can offer: {p.tradeOptions.join(', ') || '—'}</div>
                {status === 'open'
                  ? <button className="btn sm danger" style={{ marginTop: 'auto' }}
                    onClick={() => { actions.closeRequest(p.id); toast('Request closed') }}>Close</button>
                  : <button className="btn sm" style={{ marginTop: 'auto' }}
                    onClick={() => { actions.reopenRequest(p.id); toast('Request reopened') }}>Reopen</button>}
                <button className="btn sm danger" aria-label={`Delete ${p.title}`} onClick={() => setDeleting(p)}><Icon name="trash" /> Delete</button>
              </div>
            </div>
          ))}
        </div>
        : list.map(p => (
          <div key={p.id} className="card rowcard">
            <button onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}><Thumb post={p} size="sample" /></button>
            <div className="grow">
              <div className="between" style={{ alignItems: 'flex-start' }}>
                <button className="strong" style={{ textAlign: 'left' }} onClick={() => navigate(withReturnTo(`/p/${p.id}`, '/profile'))}>{requestTitle(p)}</button>
                <button className="iconbtn" aria-label={`Edit ${p.title}`} onClick={() => navigate(`/compose?edit=${p.id}`)}><Icon name="pencil" /></button>
              </div>
              <div className="chips" style={{ margin: '2px 0 8px' }}>
                {p.neededBy
                  ? <span className="chip warn"><Icon name="calendar" /> {deadlineLabel(p.neededBy)}</span>
                  : <span className="chip ghost">No deadline</span>}
                {replyCountButton(p)}
              </div>
              <div className="tiny muted" style={{ marginBottom: 8 }}>Can offer: {p.tradeOptions.join(', ') || '—'}</div>
              {status === 'open'
                ? <button className="btn sm danger" onClick={() => { actions.closeRequest(p.id); toast('Request closed') }}>Close</button>
                : <button className="btn sm" onClick={() => { actions.reopenRequest(p.id); toast('Request reopened') }}>Reopen</button>}
              {' '}
              <button className="btn sm danger" aria-label={`Delete ${p.title}`} onClick={() => setDeleting(p)}><Icon name="trash" /> Delete</button>
            </div>
          </div>
        ))}

      <button className="btn block" style={{ marginTop: 8 }} onClick={() => navigate(`/compose?kind=request&type=${type}`)}>
        + New request
      </button>
      <DeletePostSheet post={deleting} onClose={() => setDeleting(null)} />
      <Sheet open={!!repliesPost} onClose={() => setRepliesPost(null)} title={`Replies to ${repliesPost ? requestTitle(repliesPost) : ''}`}>
        {selectedReplies.length === 0
          ? <Empty icon="chat" title="No replies yet" />
          : <div className="sheet-list">
            {selectedReplies.map(conversation => {
              const replyFromId = otherParty(conversation, state.currentUserId)
              const replyFrom = state.students.find(student => student.id === replyFromId)
              const latestMessage = [...conversation.messages].reverse().find(message => message.senderId === replyFromId)
              const responseText = latestMessage?.text ||
                (conversation.trade.proposal?.by === replyFromId ? 'Sent a trade offer' : 'Trade offer')
              const responseAt = latestMessage?.at || conversation.trade.proposal?.at || conversation.createdAt
              return (
                <button key={conversation.id} className="item" onClick={() => {
                  setRepliesPost(null)
                  navigate(`/c/${conversation.id}`)
                }}>
                  <Avatar student={replyFrom} size="sm" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="strong">{replyFrom?.name || 'Student'}</div>
                    <div className="tiny muted clamp2">{responseText}</div>
                    <div className="tiny muted">{relTime(responseAt)}</div>
                  </div>
                  <Icon name="chevronRight" />
                </button>
              )
            })}
          </div>}
      </Sheet>
    </>
  )
}

/* ---------------------------- trades ---------------------------- */

export function TradeHistory() {
  const { state } = useStore()
  const me = state.currentUserId
  const done = state.conversations
    .filter(c => c.participants.includes(me) && c.trade.status === 'completed')
    .sort((a, b) => (b.trade.completedAt || '').localeCompare(a.trade.completedAt || ''))
  const upcoming = state.conversations.filter(c => c.participants.includes(me) && c.trade.status === 'confirmed')

  return (
    <div style={{ marginTop: 12 }}>
      {upcoming.length > 0 && (
        <>
          <div className="label" style={{ marginBottom: 8 }}>Confirmed upcoming</div>
          {upcoming.map(c => {
            const other = state.students.find(s => s.id === otherParty(c, me))
            return (
              <button key={c.id} className="card row" style={{ width: '100%', textAlign: 'left' }} onClick={() => navigate(`/c/${c.id}`)}>
                <Avatar student={other} size="sm" />
                <div style={{ flex: 1 }}>
                  <div className="strong tiny">{other?.name}</div>
                  <div className="tiny muted">
                    <Icon name="pin" /> {c.trade.meetup?.location} · {fmtDateLong(c.trade.meetup?.date || '')}, {fmtTime(c.trade.meetup?.time || '')}
                  </div>
                </div>
                <span className="chip accent">Confirmed</span>
              </button>
            )
          })}
          <div className="divider" />
        </>
      )}

      <div className="label" style={{ marginBottom: 8 }}>Completed trades</div>
      {done.length === 0 && <Empty icon="swap" title="No completed trades yet" note="Finish an exchange and it shows up here." />}

      {done.map(c => {
        const other = state.students.find(s => s.id === otherParty(c, me))
        const mine = c.trade.offers[me] || []
        const theirs = c.trade.offers[otherParty(c, me)] || []
        const myRating = c.trade.ratings.find(r => r.by === me)
        return (
          <div key={c.id} className="card">
            <div className="row">
              <Avatar student={other} size="sm" />
              <div style={{ flex: 1 }}>
                <div className="strong">{other?.name}</div>
                <div className="tiny muted">{c.trade.completedAt ? relTime(c.trade.completedAt) : ''}</div>
              </div>
              <span className="chip accent">Completed</span>
            </div>
            <div className="tiny" style={{ marginTop: 8 }}>
              <span className="muted">You gave</span> <span className="strong">{mine.map(i => i.label).join(', ') || '—'}</span><br />
              <span className="muted">You got</span> <span className="strong">{theirs.map(i => i.label).join(', ') || '—'}</span>
            </div>
            <div className="between" style={{ marginTop: 10 }}>
              <span className="tiny muted">
                {myRating ? <>You rated <StarRow n={myRating.stars} /></> : 'Not rated yet'}
              </span>
              <button className="btn sm" onClick={() => navigate(`/c/${c.id}`)}>
                {myRating ? 'View trade' : 'Leave a rating'}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ---------------------------- public profile ---------------------------- */

export function PublicProfile({ userId }: { userId: string }) {
  const { state } = useStore()
  const actions = useActions()
  const student = state.students.find(s => s.id === userId)
  const [tab, setTab] = useState<'listings' | 'requests' | 'likes'>('listings')
  const [type, setType] = useState<ItemType>('good')
  const [reviewsOpen, setReviewsOpen] = useState(false)

  if (!student) return <Empty icon="alert" title="Student not found" />
  if (student.id === state.currentUserId) return <Profile />
  if (blockedBetween(state, state.currentUserId, userId)) {
    const iBlocked = !!state.userData[state.currentUserId]?.blocked?.includes(userId)
    return (
      <>
        <div className="topbar public-profile-head">
          <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
          <h1 style={{ fontSize: 17 }}>{iBlocked ? student.name : 'Profile'}</h1>
        </div>
        <Empty icon="alert" title={iBlocked ? `You blocked ${student.name}` : 'This profile is unavailable'}
          note={iBlocked ? 'You cannot see each other\'s listings or requests.' : undefined} />
        {iBlocked && (
          <button className="btn block" onClick={() => actions.unblockUser(userId)}>Unblock {student.name}</button>
        )}
      </>
    )
  }

  const live = state.posts.filter(p => p.ownerId === userId && p.kind === 'listing' && p.status === 'live')
  const reqs = state.posts.filter(p => p.ownerId === userId && p.kind === 'request' && p.status === 'open')
  const selectedListings = live.filter(p => p.type === type)
  const selectedRequests = reqs.filter(p => p.type === type)
  const liked = (state.userData[userId]?.saved || [])
    .map(saved => state.posts.find(p => p.id === saved.postId))
    .filter((p): p is NonNullable<typeof p> => !!p && p.kind === 'listing')
    .filter(p => !blockedBetween(state, state.currentUserId, p.ownerId))
  const likedGoods = liked.filter(p => p.type === 'good')
  const likedServices = liked.filter(p => p.type === 'service')

  const message = () => {
    const target = live[0] || reqs[0]
    if (!target) return
    const id = actions.openConversation(target.id, userId)
    navigate(`/c/${id}?source=profile`)
  }

  return (
    <>
      <div className="topbar public-profile-head">
        <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
        <h1 style={{ fontSize: 17 }}>{student.name}</h1>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}><Avatar student={student} size="lg" /></div>
        <h2 style={{ margin: '8px 0 2px' }}>{student.name}</h2>
        {student.instagram && (
          <a className="tiny linkbtn instagram-link" href={`https://instagram.com/${student.instagram}`} target="_blank" rel="noreferrer">
            <Icon name="instagram" /> {student.instagram}
          </a>
        )}
        <p className="muted" style={{ fontSize: 14 }}>
          {student.classYear ? `Class of ${student.classYear}` : 'Class year not added'} · {student.major || 'Major not added'}
        </p>
        <p className="muted" style={{ fontSize: 14 }}>{student.bio || 'No bio yet.'}</p>
        <button className="btn sm primary" style={{ marginTop: 10 }} onClick={message} disabled={!live.length && !reqs.length}>
          Message {student.name.split(' ')[0]}
        </button>
      </div>

      <div className="statbar profile-public-stats-sticky">
        <button className="stat linkbtn profile-rating" aria-label={`View ${student.ratingCount} reviews`} onClick={() => setReviewsOpen(true)}>
          <div className="n"><Icon name="star" fill /> {rating(student).toFixed(1)}</div>
          <div className="l">Rating</div>
        </button>
        <div className="statdivider" />
        <div className="stat"><div className="n">{student.successfulTrades}</div><div className="l">Successful trades</div></div>
      </div>

      <div className="profile-tabs-sticky public-profile-tabs-sticky">
        <div className="profile-tabs" role="tablist" aria-label={`${student.name}'s posts`}>
          {([
            { value: 'listings', title: 'Listings', icon: 'layers' },
            { value: 'requests', title: 'Requests', icon: 'help' },
            { value: 'likes', title: 'Likes', icon: 'heart' },
          ] as const).map(item => (
            <button key={item.value} className="profile-tab" role="tab" aria-label={item.title}
              aria-selected={tab === item.value} aria-pressed={tab === item.value} onClick={() => setTab(item.value)}>
              <Icon name={item.icon} />
              <span className="tiny strong">{item.title}</span>
            </button>
          ))}
        </div>
      </div>
      <div style={{ height: 12 }} />

      {(tab === 'listings' || tab === 'requests') && (
        <>
          <UnderlineTabs value={type} onChange={setType} options={TYPE_OPTIONS} />
          <div style={{ height: 12 }} />
        </>
      )}

      {tab === 'listings' && (
        selectedListings.length === 0
          ? <Empty icon={type === 'good' ? 'box' : 'scissors'} title={`No live ${type === 'good' ? 'goods' : 'services'}`} />
          : type === 'good'
            ? <div className="grid2">{selectedListings.map(p => <ListingCard key={p.id} post={p} returnTo={`/u/${userId}`} />)}</div>
            : selectedListings.map(p => <ServiceRowCard key={p.id} post={p} returnTo={`/u/${userId}`} />)
      )}
      {tab === 'requests' && (
        selectedRequests.length === 0
          ? <Empty icon="file" title={`No open ${type === 'good' ? 'goods' : 'services'} requests`} />
          : type === 'good'
            ? <div className="grid2">{selectedRequests.map(p => (
              <RequestCard key={p.id} post={p} returnTo={`/u/${userId}`} action={
                <button className="btn sm primary" onClick={() => {
                  const id = actions.openConversation(p.id, userId)
                  navigate(`/c/${id}?source=profile`)
                }}>Reply</button>
              } />
            ))}</div>
            : selectedRequests.map(p => (
            <RequestCard key={p.id} post={p} returnTo={`/u/${userId}`} action={
              <button className="btn sm primary" onClick={() => {
                const id = actions.openConversation(p.id, userId)
                navigate(`/c/${id}?source=profile`)
              }}>Reply</button>
            } />
          ))
      )}
      {tab === 'likes' && (
          liked.length === 0
            ? <Empty icon="heart" title="No liked listings" />
            : <>
              {likedGoods.length > 0 && (
                <div className="grid2">{likedGoods.map(p => <ListingCard key={p.id} post={p} returnTo={`/u/${userId}`} />)}</div>
              )}
              {likedServices.map(p => <ServiceRowCard key={p.id} post={p} returnTo={`/u/${userId}`} />)}
            </>
      )}
      <ReviewsSheet student={student} open={reviewsOpen} onClose={() => setReviewsOpen(false)} />
    </>
  )
}
