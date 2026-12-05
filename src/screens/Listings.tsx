import { useMemo, useState } from 'react'
import { ListingCard } from '../components'
import { navigate } from '../router'
import { GOOD_CATEGORIES, SERVICE_CATEGORIES, CONDITIONS } from '../seed'
import { useStore } from '../store'
import { queryListings } from '../logic'
import type { ItemType } from '../types'
import { Empty, SelectPill, UnderlineTabs } from '../ui'

type Sort = 'Newest first' | 'Oldest first' | 'A to Z'

const SORTS: Sort[] = ['Newest first', 'Oldest first', 'A to Z']

export default function Listings() {
  const { state } = useStore()
  const [tab, setTab] = useState<ItemType>('good')
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [condition, setCondition] = useState('')
  const [frequency, setFrequency] = useState('')
  const [exchange, setExchange] = useState('')
  const [sort, setSort] = useState<string>('Newest first')

  const exchangeOptions = useMemo(() => {
    const set = new Set<string>()
    state.posts.filter(p => p.kind === 'listing' && p.status === 'live' && p.type === tab)
      .forEach(p => p.tradeOptions.forEach(t => set.add(t)))
    return [...set].sort()
  }, [state.posts, tab])

  const results = useMemo(
    () => queryListings(state, { type: tab, q, category, condition, frequency, exchange, sort }),
    [state, tab, q, category, condition, frequency, exchange, sort])

  const clear = () => { setCategory(''); setCondition(''); setFrequency(''); setExchange('') }
  const anyFilter = category || condition || frequency || exchange

  return (
    <>
      <div className="topbar">
        <div className="search">
          <span aria-hidden>🔍</span>
          <input
            type="text"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={tab === 'good' ? 'Search goods' : 'Search services'}
            aria-label="Search listings"
          />
          {q && <button className="iconbtn" aria-label="Clear search" onClick={() => setQ('')}>✕</button>}
        </div>
        <button className="iconbtn" aria-label="Favorites" onClick={() => navigate('/favorites')}>🤍</button>
      </div>

      <UnderlineTabs
        value={tab}
        onChange={v => { setTab(v); clear() }}
        options={[{ value: 'good', label: 'Goods' }, { value: 'service', label: 'Services' }]}
      />

      <div className="filters">
        <SelectPill value={category} onChange={setCategory} placeholder="Category"
          options={tab === 'good' ? GOOD_CATEGORIES : SERVICE_CATEGORIES} />
        {tab === 'good'
          ? <SelectPill value={condition} onChange={setCondition} placeholder="Condition" options={[...CONDITIONS]} />
          : <SelectPill value={frequency} onChange={setFrequency} placeholder="Frequency" options={['one-time', 'recurring']} />}
        <SelectPill value={exchange} onChange={setExchange} placeholder="Exchange" options={exchangeOptions} />
        {anyFilter ? <button className="chip lg" onClick={clear}>Clear</button> : null}
      </div>

      <div className="resultrow">
        <span className="resultcount">{results.length} result{results.length === 1 ? '' : 's'}</span>
        <SelectPill value={sort} onChange={setSort} placeholder="Sort" options={SORTS} />
      </div>

      {results.length === 0
        ? <Empty icon="🔎" title="Nothing matches yet" note="Try clearing a filter or searching something broader." />
        : (
          <div className="grid2">
            {results.map(p => <ListingCard key={p.id} post={p} />)}
          </div>
        )}
    </>
  )
}
