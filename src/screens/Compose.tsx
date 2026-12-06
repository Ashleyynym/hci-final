import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../icons'
import { back, navigate } from '../router'
import { COMMON_TRADE_OPTIONS, CONDITIONS, GOOD_CATEGORIES, PICKUP_AREAS, SERVICE_CATEGORIES } from '../seed'
import { useActions, useStore } from '../store'
import type { AcceptKind, Condition, Frequency, ItemType, Post, PostKind } from '../types'
import { ChipEditor, Segment, Sheet, Thumb, useToast } from '../ui'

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
  const [title, setTitle] = useState(editing?.title || '')
  const [description, setDescription] = useState(editing?.description || '')
  const [category, setCategory] = useState(editing?.category || '')
  const [images, setImages] = useState<string[]>(editing?.images || [])
  const [condition, setCondition] = useState<Condition>((editing?.condition as Condition) || 'Good')
  const [pickupArea, setPickupArea] = useState(editing?.pickupArea || '')
  const [campus, setCampus] = useState(me.campus)
  const [frequency, setFrequency] = useState<Frequency>(editing?.frequency || 'one-time')
  const [acceptKind, setAcceptKind] = useState<AcceptKind>(editing?.acceptKind || 'both')
  const [social, setSocial] = useState(editing?.social || '')
  const [tradeOptions, setTradeOptions] = useState<string[]>(editing?.tradeOptions || [])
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

  const errors = useMemo(() => {
    const e: string[] = []
    if (!title.trim()) e.push('Add a title')
    if (!description.trim()) e.push('Add a description')
    if (!category) e.push('Pick a category')
    if (isListing && type === 'good' && !pickupArea) e.push('Pick a pickup area')
    return e
  }, [title, description, category, isListing, type, pickupArea])

  const autofill = () => {
    setCampus(me.campus)
    if (type === 'service' && me.instagram) setSocial(me.instagram)
    if (type === 'good' && isListing) setPickupArea(me.homeArea)
    if (!description.trim() && isListing && type === 'service') setDescription(me.bio)
    setAutofilled(true)
    toast('Filled in from your profile — you can still edit it')
  }

  // past posts first: those are the ones worth relisting
  const myPosts = state.posts
    .filter(p => p.ownerId === me.id)
    .sort((a, b) => Number(a.status === 'live' || a.status === 'open') - Number(b.status === 'live' || b.status === 'open'))

  const copyFrom = (p: Post) => {
    setKind(p.kind); setType(p.type); setTitle(p.title); setDescription(p.description)
    setImages(p.images); setTradeOptions(p.tradeOptions); setOpenToOther(p.openToOther)
    setCondition((p.condition as Condition) || 'Good'); setPickupArea(p.pickupArea || me.homeArea)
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
    const payload = {
      kind, type, title: title.trim(), description: description.trim(), category,
      images,
      tradeOptions, openToOther,
      ...(isListing
        ? {
          frequency, acceptKind,
          ...(type === 'good' ? { condition, pickupArea } : { social: social.trim() || undefined }),
          status: 'live' as const,
        }
        : { neededBy: hasDeadline && neededBy ? neededBy : null, status: 'open' as const }),
    }
    if (editing) {
      actions.updatePost(editing.id, payload as any)
      toast('Changes saved')
      navigate(`/p/${editing.id}`)
    } else {
      const id = actions.createPost(payload as any)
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
          options={[{ value: 'listing', label: 'Listing' }, { value: 'request', label: 'Request' }]}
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
          placeholder={kind === 'request' ? 'Looking for a desk chair' : type === 'good' ? 'Desk lamp' : 'Gel manicures'} />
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
        <div className="fieldlabel">{type === 'service' && isListing ? 'Work samples (optional)' : 'Photos (optional)'}</div>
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
        <>
          <div className="field">
            <label htmlFor="f-cond">Condition <span className="req">*</span></label>
            <select id="f-cond" className="full" value={condition} onChange={e => setCondition(e.target.value as Condition)}>
              {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-area">Pickup area <span className="req">*</span></label>
            <select id="f-area" className="full" value={pickupArea} onChange={e => setPickupArea(e.target.value)}>
              <option value="">Choose an area</option>
              {PICKUP_AREAS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </>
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
          <div className="field">
            <div className="fieldlabel">Frequency <span className="req">*</span></div>
            <Segment value={frequency} onChange={(v: Frequency) => setFrequency(v)}
              options={[{ value: 'one-time', label: 'One-time' }, { value: 'recurring', label: 'Recurring' }]} />
            <div className="hint">Recurring offers stay live after a completed trade.</div>
          </div>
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
        <ChipEditor value={tradeOptions} onChange={setTradeOptions} suggestions={COMMON_TRADE_OPTIONS}
          placeholder={kind === 'request' ? 'e.g. Textbooks' : 'e.g. Meal swipe'} />
        <label className="radio" style={{ marginTop: 8 }}>
          <input type="checkbox" checked={openToOther} onChange={e => setOpenToOther(e.target.checked)} />
          I am open to other offers too
        </label>
      </div>

      <div className="field">
        <label htmlFor="f-campus">Campus</label>
        <input id="f-campus" type="text" value={campus} onChange={e => setCampus(e.target.value)} />
        <div className="hint">From your profile · editable</div>
      </div>

      {errors.length > 0 && (
        <div className="banner warn">Before publishing: {errors.join(' · ')}</div>
      )}

      <button className="btn primary block" style={{ marginTop: 4 }} onClick={submit}>
        {editing ? 'Save changes' : 'Publish post'}
      </button>
      <div style={{ height: 20 }} />

      <Sheet open={relistOpen} onClose={() => setRelistOpen(false)} title="Relist from profile">
        <div className="sheet-list">
          <button className="item" onClick={() => { autofill(); setRelistOpen(false) }}>
            <Icon name="user" /> Just fill in my profile details
          </button>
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
