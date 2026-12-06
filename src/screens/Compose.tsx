import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../icons'
import { back, navigate } from '../router'
import { CONDITION_DESCRIPTIONS, CONDITIONS, GOOD_CATEGORIES, SERVICE_CATEGORIES } from '../seed'
import { useActions, useStore } from '../store'
import type { AcceptKind, Condition, Frequency, ItemType, Post, PostKind } from '../types'
import { ChipEditor, Segment, Sheet, Thumb, cleanRequestTitle, useToast } from '../ui'

const LIBRARY = [
  'lamp', 'chair', 'bike', 'bike-parked', 'books', 'books-row', 'headphones', 'laptop', 'fridge', 'backpack', 'clothes', 'plant',
  'cooking', 'coffee', 'guitar', 'camera', 'tripod', 'nails', 'makeup', 'scissors', 'chalkboard', 'cake', 'painting', 'canvas', 'tools', 'airplane',
].map(n => `photos/${n}.jpg`)

async function fileToDataUrl(file: File): Promise<string> {
  const raw = await new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = rej
    r.readAsDataURL(file)
  })
  // downscale so localStorage survives
  return new Promise(resolve => {
    const img = new Image()
    img.onload = () => {
      const max = 520
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      const ctx = c.getContext('2d')
      if (!ctx) return resolve(raw)
      ctx.drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => resolve(raw)
    img.src = raw
  })
}

export default function Compose({ editId, initialKind, initialType, showBack = false, returnTo }: {
  editId?: string
  initialKind?: PostKind
  initialType?: ItemType
  showBack?: boolean
  returnTo?: string
}) {
  const { state, me } = useStore()
  const actions = useActions()
  const toast = useToast()
  const editing = editId ? state.posts.find(p => p.id === editId) : undefined

  const [kind, setKind] = useState<PostKind>(editing?.kind || initialKind || 'listing')
  const [type, setType] = useState<ItemType>(editing?.type || initialType || 'good')
  const [title, setTitle] = useState(editing
    ? editing.kind === 'request' ? cleanRequestTitle(editing.title) : editing.title
    : '')
  const [description, setDescription] = useState(editing?.description || '')
  const [category, setCategory] = useState(editing?.category || '')
  const [images, setImages] = useState<string[]>(editing?.images || [])
  const [condition, setCondition] = useState<Condition>((editing?.condition as Condition) || 'Good')
  const [frequency, setFrequency] = useState<Frequency>(editing?.frequency || 'one-time')
  const [acceptKind, setAcceptKind] = useState<AcceptKind>(editing?.acceptKind || 'both')
  const [social, setSocial] = useState(editing?.social || '')
  const [tradeOptions, setTradeOptions] = useState<string[]>(editing?.tradeOptions || [])
  const [customRequestTypes, setCustomRequestTypes] = useState<Record<string, ItemType | ''>>({})
  const [openToOther, setOpenToOther] = useState(editing?.openToOther ?? true)
  const [hasDeadline, setHasDeadline] = useState(!!editing?.neededBy)
  const [neededBy, setNeededBy] = useState(editing?.neededBy || '')
  const [autofilled, setAutofilled] = useState(false)
  const [relistOpen, setRelistOpen] = useState(false)

  useEffect(() => {
    if (!editing) setCategory('')
  }, [type])

  const categories = type === 'good' ? GOOD_CATEGORIES : SERVICE_CATEGORIES
  const isListing = kind === 'listing'
  const normalizeRequestTitle = (value: string) => cleanRequestTitle(value).toLocaleLowerCase()
  const openRequests = state.posts.filter(p => p.ownerId === me.id && p.kind === 'request' && p.status === 'open')
  const openRequestFor = (value: string) =>
    openRequests.find(p => normalizeRequestTitle(p.title) === normalizeRequestTitle(value))
  const hasOpenRequest = (value: string) => !!openRequestFor(value)
  const customTradeOptions = isListing ? tradeOptions.filter(value => !hasOpenRequest(value)) : []
  const requestTypeForCustomOption = (value: string): ItemType | undefined => {
    if (acceptKind === 'goods') return 'good'
    if (acceptKind === 'services') return 'service'
    return customRequestTypes[value] || undefined
  }
  const myOpenRequestTitles = [...new Set(openRequests
    .filter(p => acceptKind === 'both' || p.type === (acceptKind === 'goods' ? 'good' : 'service'))
    .map(p => cleanRequestTitle(p.title)))]
  const myLiveListingTitles = [...new Set(state.posts
    .filter(p => p.ownerId === me.id && p.kind === 'listing' && p.status === 'live')
    .map(p => p.title))]

  const errors = useMemo(() => {
    const e: string[] = []
    if (!title.trim()) e.push('Add a title')
    if (!description.trim()) e.push('Add a description')
    if (!category) e.push('Pick a category')
    if (isListing && type === 'good' && images.length === 0) e.push('Add at least one photo')
    if (isListing && acceptKind === 'both' &&
      tradeOptions.some(value => !hasOpenRequest(value) && !customRequestTypes[value])) {
      e.push('Choose whether each added exchange item is a good or service')
    }
    if (isListing && acceptKind !== 'both' && tradeOptions.some(value => {
      const request = openRequestFor(value)
      return request && request.type !== (acceptKind === 'goods' ? 'good' : 'service')
    })) {
      e.push('Remove requests that do not match the type you accept')
    }
    return e
  }, [title, description, category, isListing, type, images, acceptKind, tradeOptions, customRequestTypes, openRequests])

  // past posts first: those are the ones worth relisting
  const myPosts = state.posts
    .filter(p => p.ownerId === me.id)
    .sort((a, b) => Number(a.status === 'live' || a.status === 'open') - Number(b.status === 'live' || b.status === 'open'))
  const copyFrom = (p: Post) => {
    setKind(p.kind); setType(p.type)
    setTitle(p.kind === 'request' ? cleanRequestTitle(p.title) : p.title)
    setDescription(p.description)
    setImages(p.images); setTradeOptions(p.tradeOptions); setOpenToOther(p.openToOther)
    setCustomRequestTypes({})
    setCondition((p.condition as Condition) || 'Good')
    setFrequency(p.frequency || 'one-time'); setAcceptKind(p.acceptKind || 'both')
    setSocial(p.social || (p.type === 'service' ? me.instagram || '' : ''))
    setHasDeadline(false); setNeededBy('')
    setTimeout(() => setCategory(p.category), 0) // after the type-change effect clears it
    setAutofilled(true)
    setRelistOpen(false)
    toast(`Copied from “${p.title}” — edit anything before publishing`)
  }

  const addPhoto = async (files: FileList | null) => {
    if (!files?.length) return
    const urls = await Promise.all([...files].slice(0, 3).map(fileToDataUrl))
    setImages(prev => [...urls, ...prev].slice(0, 4))
  }

  const submit = () => {
    if (errors.length) { toast(errors[0]); return }
    const autoRequests = customTradeOptions.flatMap(option => {
      const requestType = requestTypeForCustomOption(option)
      if (!requestType) return []
      return [{
        kind: 'request' as const,
        type: requestType,
        title: option,
        description: `Looking for ${option}.`,
        category: 'Other',
        images: [],
        tradeOptions: [],
        openToOther: true,
        status: 'open' as const,
        neededBy: null,
      }]
    })
    const payload = {
      kind, type, title: title.trim(), description: description.trim(), category,
      images,
      tradeOptions, openToOther,
      ...(isListing
        ? {
          frequency: type === 'good' ? 'one-time' as const : frequency, acceptKind,
          ...(type === 'good' ? { condition } : { social: social.trim() || undefined }),
          status: 'live' as const,
        }
        : { neededBy: hasDeadline && neededBy ? neededBy : null, status: 'open' as const }),
    }
    if (editing) {
      actions.updatePost(editing.id, payload as any, autoRequests)
      toast('Changes saved')
      navigate(`/p/${editing.id}`)
    } else {
      const id = actions.createPost(payload as any, autoRequests)
      const successRoute = returnTo
        ? `/published/${id}?returnTo=${encodeURIComponent(returnTo)}`
        : `/published/${id}`
      navigate(successRoute, { replace: true })
    }
  }

  return (
    <>
      <div className="topbar">
        {showBack && <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>}
        <h1>{editing ? 'Edit post' : 'Create a post'}</h1>
      </div>

      <div style={{ marginBottom: 10 }}>
        <Segment
          value={kind}
          onChange={(v: PostKind) => !editing && setKind(v)}
          options={[
            { value: 'listing', label: <><Icon name="layers" /> Listing</> },
            { value: 'request', label: <><Icon name="help" /> Request</> },
          ]}
        />
      </div>
      <div style={{ marginBottom: 14 }}>
        <Segment
          value={type}
          onChange={(v: ItemType) => !editing && setType(v)}
          options={[{ value: 'good', label: 'Good' }, { value: 'service', label: 'Service' }]}
        />
      </div>
      {editing && <div className="tiny muted" style={{ marginBottom: 12 }}>Post type cannot be changed after publishing.</div>}

      {!editing && (
        <button className="btn block" style={{ marginBottom: 14 }} onClick={() => setRelistOpen(true)}>
          <Icon name="refresh" /> Relist from profile
        </button>
      )}

      {isListing && type === 'service' && (
        <div className="field">
          <label htmlFor="f-social">Instagram (optional)</label>
          <div className="row">
            <span aria-hidden><Icon name="instagram" /></span>
            <input id="f-social" type="text" value={social} onChange={e => setSocial(e.target.value)} placeholder="yourhandle" />
          </div>
          {autofilled && social && <div className="hint">Filled in from your profile · editable</div>}
        </div>
      )}

      <div className="field">
        <label htmlFor="f-title">Title <span className="req">*</span></label>
        <input id="f-title" type="text" value={title} onChange={e => setTitle(e.target.value)}
          placeholder={kind === 'request' ? 'Guitar' : type === 'good' ? 'Desk lamp' : 'Gel manicures'} />
      </div>

      <div className="field">
        <label htmlFor="f-desc">{kind === 'request' ? 'What do you need?' : 'Description'} <span className="req">*</span></label>
        <textarea id="f-desc" value={description} onChange={e => setDescription(e.target.value)}
          placeholder={kind === 'request' ? 'Any sturdy chair works' : 'Condition, details, anything useful'} />
      </div>

      <div className="field">
        <label htmlFor="f-cat">Category <span className="req">*</span></label>
        <select id="f-cat" className="full" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">Choose a category</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="field">
        <div className="fieldlabel">
          {type === 'service' && isListing
            ? 'Work samples (optional)'
            : isListing && type === 'good' ? <>Photos <span className="req">*</span></> : 'Photos (optional)'}
        </div>
        <div className="photo-row">
          {images.map((im, i) => (
            <div key={i} className="photo-pick on">
              <img src={im} alt="" />
              <button className="photo-x" aria-label="Remove photo" onClick={() => setImages(images.filter((_, j) => j !== i))}><Icon name="x" /></button>
            </div>
          ))}
          <label className="photo-pick upload">
            <Icon name="camera" size={22} />
            <span className="tiny">Upload</span>
            <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => addPhoto(e.target.files)} />
          </label>
        </div>
        <div className="hint" style={{ margin: '8px 0 6px' }}>Or pick a stock photo:</div>
        <div className="photo-row scroll">
          {LIBRARY.map(src => (
            <button key={src} className={`photo-pick ${images.includes(src) ? 'on' : ''}`} aria-pressed={images.includes(src)}
              aria-label={`Use the ${src.replace('photos/', '').replace('.jpg', '').replace('-', ' ')} photo`}
              onClick={() => setImages(prev => prev.includes(src) ? prev.filter(x => x !== src) : [src, ...prev].slice(0, 4))}>
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      </div>

      {isListing && type === 'good' && (
        <div className="field">
          <div className="fieldlabel">Condition <span className="req">*</span></div>
          <div className="condition-options" role="radiogroup" aria-label="Condition">
            {CONDITIONS.map(c => (
              <label key={c} className={`condition-option ${condition === c ? 'selected' : ''}`}>
                <input type="radio" name="condition" value={c} checked={condition === c} onChange={() => setCondition(c)} />
                <span>
                  <span className="strong">{c}</span>
                  <span className="tiny muted" style={{ display: 'block', marginTop: 2 }}>{CONDITION_DESCRIPTIONS[c]}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {isListing && (
        <>
          <div className="field">
            <div className="fieldlabel">Accept in exchange <span className="req">*</span></div>
            <Segment value={acceptKind} onChange={(v: AcceptKind) => setAcceptKind(v)}
              options={[
                { value: 'services', label: 'Services only' },
                { value: 'goods', label: 'Goods only' },
                { value: 'both', label: 'Both' },
              ]} />
          </div>
          {type === 'service' && (
            <div className="field">
              <div className="fieldlabel">Frequency <span className="req">*</span></div>
              <Segment value={frequency} onChange={(v: Frequency) => setFrequency(v)}
                options={[{ value: 'one-time', label: 'One-time' }, { value: 'recurring', label: 'Recurring' }]} />
              <div className="hint">Recurring offers stay live after a completed trade.</div>
            </div>
          )}
        </>
      )}

      {kind === 'request' && (
        <div className="field">
          <div className="fieldlabel">Needed by (optional)</div>
          <label className="radio">
            <input type="radio" name="deadline" checked={!hasDeadline} onChange={() => setHasDeadline(false)} />
            No deadline
          </label>
          <label className="radio">
            <input type="radio" name="deadline" checked={hasDeadline} onChange={() => setHasDeadline(true)} />
            Choose a date
          </label>
          {hasDeadline && (
            <input type="date" value={neededBy} onChange={e => setNeededBy(e.target.value)} aria-label="Needed by date" />
          )}
        </div>
      )}

      <div className="field">
        <div className="fieldlabel">
          {kind === 'request' ? 'What can you offer?' : 'What would you accept in exchange?'}
        </div>
        {isListing && myOpenRequestTitles.length > 0 && (
          <div className="hint" style={{ marginBottom: 8 }}>Choose one or more of your open requests:</div>
        )}
        {isListing && myOpenRequestTitles.length === 0 && (
          <div className="hint" style={{ marginBottom: 8 }}>Create a request first, or add another option below.</div>
        )}
        {!isListing && myLiveListingTitles.length > 0 && (
          <div className="hint" style={{ marginBottom: 8 }}>Choose from your live listings, or add another option below:</div>
        )}
        <ChipEditor
          value={tradeOptions}
          onChange={setTradeOptions}
          suggestions={isListing ? myOpenRequestTitles : myLiveListingTitles}
          placeholder={kind === 'request' ? 'e.g. Textbooks' : 'Add another thing'}
        />
        {isListing && customTradeOptions.length > 0 && (
          <div className="stack" style={{ gap: 8, marginTop: 10 }}>
            {acceptKind === 'both'
              ? customTradeOptions.map(option => (
                <label key={option} className="row tiny">
                  <span style={{ flex: 1 }}>{option} — add request as</span>
                  <select
                    className="full"
                    aria-label={`Request type for ${option}`}
                    value={customRequestTypes[option] || ''}
                    onChange={e => setCustomRequestTypes(prev => ({
                      ...prev,
                      [option]: e.target.value as ItemType | '',
                    }))}
                    style={{ maxWidth: 130 }}
                  >
                    <option value="">Choose type</option>
                    <option value="good">Good</option>
                    <option value="service">Service</option>
                  </select>
                </label>
              ))
              : <div className="hint">
                Each added option will also create an open {acceptKind === 'goods' ? 'good' : 'service'} request on your profile.
              </div>}
          </div>
        )}
      </div>

      <label className="card row" style={{
        cursor: 'pointer',
        background: openToOther ? 'var(--accent-soft)' : 'var(--card)',
        borderColor: openToOther ? 'var(--accent)' : undefined,
      }}>
        <input
          type="checkbox"
          checked={openToOther}
          onChange={e => setOpenToOther(e.target.checked)}
          style={{ width: 20, height: 20, accentColor: 'var(--accent)', flexShrink: 0 }}
        />
        <span style={{ flex: 1 }}>
          <span className="strong">Open to other offers</span>
          <span className="tiny muted" style={{ display: 'block', marginTop: 3 }}>
            Invite people to suggest a different swap.
          </span>
        </span>
      </label>

      {errors.length > 0 && (
        <div className="banner warn">Before publishing: {errors.join(' · ')}</div>
      )}

      <button className="btn primary block" style={{ marginTop: 4 }} onClick={submit}>
        {editing ? 'Save changes' : 'Publish post'}
      </button>
      <div style={{ height: 20 }} />

      <Sheet open={relistOpen} onClose={() => setRelistOpen(false)} title="Relist from profile">
        <div className="sheet-list">
          {myPosts.map(p => (
            <button key={p.id} className="item" onClick={() => copyFrom(p)}>
              <Thumb post={p} size="xs" />
              <span style={{ flex: 1 }}>{p.title}</span>
              <span className="tiny muted">{p.kind === 'request' ? 'Request' : p.status === 'live' ? 'Live' : 'Past'}</span>
            </button>
          ))}
        </div>
        {myPosts.length === 0 && <div className="tiny muted" style={{ padding: '8px 4px' }}>You have no earlier posts to copy yet.</div>}
        <div style={{ height: 8 }} />
      </Sheet>
    </>
  )
}
