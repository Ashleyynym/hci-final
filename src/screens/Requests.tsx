import { useMemo, useState } from 'react'
import { Icon } from '../icons'
import { RequestCard } from '../components'
import { navigate } from '../router'
import { GOOD_CATEGORIES, SERVICE_CATEGORIES } from '../seed'
import { useActions, useStore } from '../store'
import type { ItemType, Post } from '../types'
import { Empty, Segment, SelectPill } from '../ui'
import { queryRequests } from '../logic'

const SORTS = ['Newest first', 'Soonest deadline', 'Oldest first']
const POSTED = ['Today', 'This week', 'This month']
const NEEDED = ['Within 3 days', 'Within a week', 'Within a month', 'Has a deadline', 'No deadline']

export default function Requests() {
  const { state } = useStore()
  const actions = useActions()
  const [tab, setTab] = useState<ItemType>('good')
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [offer, setOffer] = useState('')
  const [posted, setPosted] = useState('')
  const [needed, setNeeded] = useState('')
  const [sort, setSort] = useState('Soonest deadline')

  const offerOptions = useMemo(() => {
    const set = new Set<string>()
    state.posts.filter(p => p.kind === 'request' && p.status === 'open' && p.type === tab)
      .forEach(p => p.tradeOptions.forEach(t => set.add(t)))
    return [...set].sort()
  }, [state.posts, tab])

  const results = useMemo(
    () => queryRequests(state, { type: tab, q, category, offer, posted, needed, sort }),
    [state, tab, q, category, offer, posted, needed, sort])

  const clear = () => { setCategory(''); setOffer(''); setPosted(''); setNeeded('') }
  const anyFilter = category || offer || posted || needed

  const reply = (p: Post) => {
    const id = actions.openConversation(p.id, p.ownerId)
    navigate(`/c/${id}`)
  }

  return (
    <>
      <div className="topbar">
        <h1>Requests</h1>
        <button className="iconbtn" aria-label="Favorites" onClick={() => navigate('/favorites')}><Icon name="heart" /></button>
      </div>

      <div className="row" style={{ marginBottom: 10 }}>
        <div className="search">
          <span aria-hidden><Icon name="search" /></span>
          <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Search requests" aria-label="Search requests" />
          {q && <button className="iconbtn" aria-label="Clear search" onClick={() => setQ('')}><Icon name="x" /></button>}
        </div>
      </div>

      <Segment
        value={tab}
        onChange={(v: ItemType) => { setTab(v); clear() }}
        options={[{ value: 'good', label: 'Goods' }, { value: 'service', label: 'Services' }]}
      />

      <div className="filters">
        <SelectPill value={category} onChange={setCategory} placeholder="Category"
          options={tab === 'good' ? GOOD_CATEGORIES : SERVICE_CATEGORIES} />
        <SelectPill value={offer} onChange={setOffer} placeholder="Can offer" options={offerOptions} />
        <SelectPill value={posted} onChange={setPosted} placeholder="Posted" options={POSTED} />
        <SelectPill value={needed} onChange={setNeeded} placeholder="Needed by" options={NEEDED} />
        {anyFilter ? <button className="chip lg" onClick={clear}>Clear</button> : null}
      </div>

      <div className="resultrow">
        <span className="resultcount">{results.length} result{results.length === 1 ? '' : 's'}</span>
        <SelectPill value={sort} onChange={setSort} placeholder="Sort" options={SORTS} />
      </div>

      {results.length === 0
        ? <Empty icon="mail" title="No requests match" note="Try a different filter, or post what you are looking for." />
        : results.map(p => (
          <RequestCard
            key={p.id}
            post={p}
            action={p.ownerId === state.currentUserId
              ? <button className="btn sm" onClick={() => navigate(`/compose?edit=${p.id}`)}>Edit</button>
              : <button className="btn sm primary" onClick={() => reply(p)}>Reply</button>}
          />
        ))}
    </>
  )
}
