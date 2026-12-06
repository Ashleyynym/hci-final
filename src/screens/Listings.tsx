import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../icons'
import { ListingCard, ServiceRowCard } from '../components'
import { navigate, useRoute } from '../router'
import { GOOD_CATEGORIES, SERVICE_CATEGORIES, CONDITIONS } from '../seed'
import { useStore } from '../store'
import { queryListings } from '../logic'
import type { ItemType } from '../types'
import { Empty, SelectPill, UnderlineTabs } from '../ui'

type Sort = 'Newest first' | 'Oldest first' | 'A to Z'

const SORTS: Sort[] = ['Newest first', 'Oldest first', 'A to Z']

export default function Listings() {
  const { state } = useStore()
  const route = useRoute()
  const tag = route.parts[0] === 'listings' ? route.query.get('tag') || '' : ''
  const [tab, setTab] = useState<ItemType>(route.query.get('type') === 'service' ? 'service' : 'good')
  const [q, setQ] = useState(route.query.get('q') || '')
  const [category, setCategory] = useState('')
  const [condition, setCondition] = useState('')
  const [frequency, setFrequency] = useState('')
  const [sort, setSort] = useState<string>('Newest first')

  useEffect(() => {
    setQ(route.parts[0] === 'listings' ? route.query.get('q') || '' : '')
    const routeType = route.query.get('type')
    if (routeType === 'good' || routeType === 'service') setTab(routeType)
  }, [route.raw])

  const results = useMemo(
    () => queryListings(state, { type: tab, tag, q, category, condition, frequency, sort }),
    [state, tab, tag, q, category, condition, frequency, sort])

  const clear = () => { setCategory(''); setCondition(''); setFrequency('') }
  const anyFilter = category || condition || frequency

  return (
    <>
      <div className="topbar">
        <div className="search">
          <span aria-hidden><Icon name="search" /></span>
          <input
            type="text"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={tab === 'good' ? 'Search goods' : 'Search services'}
            aria-label="Search listings"
          />
          {q && <button className="iconbtn" aria-label="Clear search" onClick={() => setQ('')}><Icon name="x" /></button>}
        </div>
        <button className="iconbtn favorites-button" aria-label="Favorites" onClick={() => navigate('/favorites')}>
          <Icon name="heart" fill />
        </button>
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
            <button aria-label={`Stop filtering by ${tag}`} onClick={() => navigate('/listings', { replace: true })}><Icon name="x" /></button>
          </span>
        </div>
      )}

      <div className="filters">
        <SelectPill value={category} onChange={setCategory} placeholder="Category"
          options={tab === 'good' ? GOOD_CATEGORIES : SERVICE_CATEGORIES} />
        {tab === 'good'
          ? <SelectPill value={condition} onChange={setCondition} placeholder="Condition" options={[...CONDITIONS]} />
          : <SelectPill value={frequency} onChange={setFrequency} placeholder="Frequency" options={['one-time', 'recurring']} />}
        {anyFilter ? <button className="chip lg" onClick={clear}>Clear</button> : null}
      </div>

      <div className="resultrow">
        <div>
          <div className="browse-head">Browse listings</div>
          <span className="resultcount">{results.length} result{results.length === 1 ? '' : 's'}</span>
        </div>
        <SelectPill value={sort} onChange={setSort} placeholder="Sort" options={SORTS} />
      </div>

      {results.length === 0
        ? <Empty icon="search" title="Nothing matches yet" note="Try clearing a filter or searching something broader." />
        : tab === 'service'
          ? results.map(p => <ServiceRowCard key={p.id} post={p} />)
          : (
            <div className="grid2">
              {results.map(p => <ListingCard key={p.id} post={p} />)}
            </div>
          )}
    </>
  )
}
