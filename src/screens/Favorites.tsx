import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../icons'
import { back, navigate, withReturnTo } from '../router'
import { blockedBetween, useActions, useMyData, useStore } from '../store'
import type { ItemType, Post } from '../types'
import { Empty, Sheet, Thumb, UnderlineTabs, useToast } from '../ui'

export function FavoritesView({ newGroupSignal = 0, inlineHeader = true }: { newGroupSignal?: number; inlineHeader?: boolean }) {
  const { state } = useStore()
  const data = useMyData()
  const actions = useActions()
  const toast = useToast()
  const [newGroup, setNewGroup] = useState(false)
  const [groupName, setGroupName] = useState('')
  const [moving, setMoving] = useState<Post | null>(null)
  const [groupMenu, setGroupMenu] = useState<string | null>(null)
  const [type, setType] = useState<ItemType>('good')
  const [availability, setAvailability] = useState<'all' | 'available' | 'unavailable'>('all')
  useEffect(() => { if (newGroupSignal) setNewGroup(true) }, [newGroupSignal])

  const savedPosts = useMemo(() => {
    return data.saved
      .map(s => ({ saved: s, post: state.posts.find(p => p.id === s.postId) }))
      .filter((x): x is { saved: typeof x.saved; post: Post } => !!x.post && x.post.kind === 'listing')
      .filter(x => !blockedBetween(state, state.currentUserId, x.post.ownerId))
      .filter(x => availability === 'all' || (x.post.status === 'live') === (availability === 'available'))
  }, [data.saved, state.posts, state.userData, state.currentUserId, availability])

  const typeItems = savedPosts.filter(({ post }) => post.type === type)
  const groups = [...data.groups, { id: '__ungrouped', name: 'Ungrouped' }]

  const createGroup = () => {
    const n = groupName.trim()
    if (!n) return
    actions.addGroup(n)
    setGroupName('')
    setNewGroup(false)
    toast(`Created “${n}”`)
  }


  return (
    <>
      {inlineHeader && (
        <div className="between" style={{ marginBottom: 10 }}>
          <span className="tiny muted">{typeItems.length} saved {type === 'good' ? 'goods' : 'services'}</span>
          <button className="btn sm" onClick={() => setNewGroup(true)}>+ New group</button>
        </div>
      )}
      <UnderlineTabs value={type} onChange={setType} options={[
        { value: 'good', label: 'Goods' },
        { value: 'service', label: 'Services' },
      ]} />
      <div className="chips" role="tablist" aria-label="Availability" style={{ margin: '0 0 12px' }}>
        {([
          { value: 'all', label: 'All' },
          { value: 'available', label: 'Available' },
          { value: 'unavailable', label: 'Unavailable' },
        ] as const).map(o => (
          <button key={o.value} role="tab" aria-pressed={availability === o.value}
            className={`chip selectable ${availability === o.value ? 'selected' : ''}`}
            onClick={() => setAvailability(o.value)}>{o.label}</button>
        ))}
      </div>
      {typeItems.length === 0 && (
        <Empty icon="heart" title={availability === 'all' ? `No saved ${type === 'good' ? 'goods' : 'services'} yet` : `No ${availability} ${type === 'good' ? 'goods' : 'services'}`}
          note={availability === 'all' ? 'Tap the heart on a listing to save it here.' : undefined} />
      )}

      {groups.map(g => {
        const groupItems = savedPosts.filter(x => (g.id === '__ungrouped' ? !x.saved.groupId : x.saved.groupId === g.id))
        const items = groupItems.filter(x => x.post.type === type)
        if (items.length === 0 && (g.id === '__ungrouped' || groupItems.length > 0)) return null
        return (
          <div key={g.id} style={{ marginBottom: 18 }}>
            <div className="between" style={{ marginBottom: 6 }}>
              <div className="strong"><Icon name="folder" /> {g.name} <span className="tiny muted">({items.length})</span></div>
              {g.id !== '__ungrouped' && (
                <button className="iconbtn" aria-label={`Options for ${g.name}`} onClick={() => setGroupMenu(g.id)}><Icon name="more" /></button>
              )}
            </div>
            {items.length === 0 && <div className="tiny muted" style={{ paddingBottom: 6 }}>Empty — move something here.</div>}
            {items.some(({ post }) => post.type === 'good') && (
              <div className="grid2 favorite-goods">
                {items.filter(({ post }) => post.type === 'good').map(({ post }) => (
                  <div key={post.id} className="gcard">
                    <button className="thumb" onClick={() => navigate(withReturnTo(`/p/${post.id}`, '/favorites'))}>
                      <Thumb post={post} />
                    </button>
                    <div className="body">
                      <button className="title" style={{ textAlign: 'left' }} onClick={() => navigate(withReturnTo(`/p/${post.id}`, '/favorites'))}>{post.title}</button>
                      <div className="between favorite-meta-row">
                        <div className="meta">{post.status === 'live' ? post.condition || 'Good' : 'Unavailable'}</div>
                        <div className="row favorite-actions">
                          <button className="iconbtn" aria-label={`Remove ${post.title} from favorites`}
                            onClick={() => { actions.removeSaved(post.id); toast('Removed from favorites') }}><Icon name="heart" fill style={{ color: '#d6453d' }} /></button>
                          <button className="iconbtn" aria-label={`Options for ${post.title}`} onClick={() => setMoving(post)}><Icon name="more" /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {items.filter(({ post }) => post.type === 'service').map(({ post }) => (
              <div key={post.id} className="card rowcard favorite-service">
                <button onClick={() => navigate(withReturnTo(`/p/${post.id}`, '/favorites'))}>
                  <Thumb post={post} size="sample" />
                </button>
                <div className="grow">
                  <div className="between" style={{ alignItems: 'flex-start' }}>
                    <button className="strong" style={{ textAlign: 'left' }} onClick={() => navigate(withReturnTo(`/p/${post.id}`, '/favorites'))}>{post.title}</button>
                    <div className="row favorite-actions">
                      <button className="iconbtn" aria-label={`Remove ${post.title} from favorites`}
                        onClick={() => { actions.removeSaved(post.id); toast('Removed from favorites') }}><Icon name="heart" fill style={{ color: '#d6453d' }} /></button>
                      <button className="iconbtn" aria-label={`Options for ${post.title}`} onClick={() => setMoving(post)}><Icon name="more" /></button>
                    </div>
                  </div>
                  <div className="tiny muted">{post.status === 'live' ? `Service · ${post.frequency === 'recurring' ? 'Recurring' : 'One-time'}` : 'Unavailable'}</div>
                </div>
              </div>
            ))}
          </div>
        )
      })}

      <Sheet open={newGroup} onClose={() => setNewGroup(false)} title="New group">
        <div className="row">
          <input type="text" value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Group name" aria-label="Group name"
            onKeyDown={e => { if (e.key === 'Enter') createGroup() }} />
          <button className="btn primary sm" onClick={createGroup} disabled={!groupName.trim()}>Create</button>
        </div>
        <div style={{ height: 12 }} />
      </Sheet>

      <Sheet open={!!moving} onClose={() => setMoving(null)} title={moving?.title}>
        <div className="label" style={{ marginBottom: 4 }}>Move to group</div>
        <div className="sheet-list">
          {data.groups.map(g => (
            <button key={g.id} className="item" onClick={() => { actions.moveSaved(moving!.id, g.id); setMoving(null); toast(`Moved to ${g.name}`) }}>
              <Icon name="folder" /> {g.name}
            </button>
          ))}
          <button className="item" onClick={() => { actions.moveSaved(moving!.id, null); setMoving(null); toast('Moved to Ungrouped') }}>
            <Icon name="folder" /> Ungrouped
          </button>
          <button className="item" onClick={() => { setMoving(null); setNewGroup(true) }}><Icon name="plus" /> New group…</button>
          <button className="item" style={{ color: 'var(--warn)' }}
            onClick={() => { actions.removeSaved(moving!.id); setMoving(null); toast('Removed from favorites') }}>
            <Icon name="trash" /> Remove from favorites
          </button>
        </div>
      </Sheet>

      <Sheet open={!!groupMenu} onClose={() => setGroupMenu(null)} title="Group">
        <div className="sheet-list">
          <button className="item" onClick={() => {
            const name = prompt('Rename group', data.groups.find(g => g.id === groupMenu)?.name || '')
            if (name?.trim()) actions.renameGroup(groupMenu!, name.trim())
            setGroupMenu(null)
          }}><Icon name="pencil" /> Rename group</button>
          <button className="item" style={{ color: 'var(--warn)' }} onClick={() => {
            actions.deleteGroup(groupMenu!)
            setGroupMenu(null)
            toast('Group deleted — saves moved to Ungrouped')
          }}><Icon name="trash" /> Delete group</button>
        </div>
      </Sheet>
    </>
  )
}

export default function Favorites() {
  const [signal, setSignal] = useState(0)
  return (
    <>
      <div className="topbar bordered">
        <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
        <h1>Favorites</h1>
        <button className="btn sm" onClick={() => setSignal(n => n + 1)}>+ New group</button>
      </div>
      <div style={{ height: 8 }} />
      <FavoritesView newGroupSignal={signal} inlineHeader={false} />
    </>
  )
}
