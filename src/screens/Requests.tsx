import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../icons'
import { RequestCard } from '../components'
import { navigate, useRoute } from '../router'
import { GOOD_CATEGORIES, SERVICE_CATEGORIES } from '../seed'
import { useActions, useStore } from '../store'
import type { ItemType, Post } from '../types'
import { Empty, SelectPill, UnderlineTabs } from '../ui'
import { queryRequests } from '../logic'

const SORTS = ['Newest first', 'Soonest deadline', 'Oldest first']
const POSTED = ['Today', 'This week', 'This month']
const NEEDED = ['Within 3 days', 'Within a week', 'Within a month', 'Has a deadline', 'No deadline']

export default function Requests() {
  const { state } = useStore()
  const actions = useActions()
  const route = useRoute()
  const tag = route.parts[0] === 'requests' ? route.query.get('tag') || '' : ''
  const [tab, setTab] = useState<ItemType>(route.query.get('type') === 'service' ? 'service' : 'good')
  useEffect(() => {
    const routeType = route.query.get('type')
    if (routeType === 'good' || routeType === 'service') setTab(routeType)
  }, [route.raw])
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [posted, setPosted] = useState('')
  const [needed, setNeeded] = useState('')
  const [sort, setSort] = useState('Soonest deadline')

  const results = useMemo(
    () => queryRequests(state, { type: tab, tag, q, category, posted, needed, sort }),
    [state, tab, tag, q, category, posted, needed, sort])

  const clear = () => { setCategory(''); setPosted(''); setNeeded('') }
  const anyFilter = category || posted || needed

  const reply = (p: Post) => {
    const id = actions.openConversation(p.id, p.ownerId)
    navigate(`/c/${id}`)
  }
  const cards = results.map(p => (
    <RequestCard
      key={p.id}
      post={p}
      action={p.ownerId === state.currentUserId
        ? <button className="btn sm" onClick={() => navigate(`/compose?edit=${p.id}`)}>Edit</button>
        : <button className="btn sm primary" onClick={() => reply(p)}>Reply</button>}
    />
  ))

  return (
    <>
      <div className="topbar">
        <div className="search">
          <span aria-hidden><Icon name="search" /></span>
          <input type="text" value={q} onChange={e => setQ(e.target.value)}
            placeholder={tab === 'good' ? 'Search goods' : 'Search services'} aria-label="Search requests" />
          {q && <button className="iconbtn" aria-label="Clear search" onClick={() => setQ('')}><Icon name="x" /></button>}
        </div>
      </div>

      <UnderlineTabs
        value={tab}
        onChange={v => { setTab(v); clear() }}
        options={[{ value: 'good', label: 'Goods' }, { value: 'service', label: 'Services' }]}
      />

      {tag && (
        <div className="tag-filter">
          <span>Showing posts tagged</span>
          <span className="chip accent">#{tag}
            <button aria-label={`Stop filtering by ${tag}`} onClick={() => navigate('/requests', { replace: true })}><Icon name="x" /></button>
          </span>
        </div>
      )}

      <div className="filters">
        <SelectPill value={category} onChange={setCategory} placeholder="Category"
          options={tab === 'good' ? GOOD_CATEGORIES : SERVICE_CATEGORIES} />
        <SelectPill value={posted} onChange={setPosted} placeholder="Posted" options={POSTED} />
        <SelectPill value={needed} onChange={setNeeded} placeholder="Needed by" options={NEEDED} />
        {anyFilter ? <button className="chip lg" onClick={clear}>Clear</button> : null}
      </div>

      <div className="resultrow">
        <div>
          <div className="browse-head">Browse requests</div>
          <span className="resultcount">{results.length} result{results.length === 1 ? '' : 's'}</span>
        </div>
        <SelectPill value={sort} onChange={setSort} placeholder="Sort" options={SORTS} />
      </div>

      {results.length === 0
        ? <Empty icon="mail" title="No requests match" note="Try a different filter, or post what you are looking for." />
        : tab === 'good' ? <div className="grid2">{cards}</div> : cards}
    </>
  )
}
