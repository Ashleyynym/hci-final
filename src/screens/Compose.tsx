import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../icons'
import { back, navigate } from '../router'
import { CONDITION_DESCRIPTIONS, CONDITIONS, GOOD_CATEGORIES, SERVICE_CATEGORIES } from '../seed'
import { useActions, useStore } from '../store'
import type { AcceptKind, Condition, Frequency, ItemType, PostKind } from '../types'
import { ChipEditor, Segment, Sheet, UnderlineTabs, cleanRequestTitle, useToast } from '../ui'

const MAX_PHOTOS = 10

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
  const [condition, setCondition] = useState<Condition | ''>((editing?.condition as Condition) || '')
  const [choosingCondition, setChoosingCondition] = useState(false)
  const [tags, setTags] = useState<string[]>(editing?.tags || [])
  const [photoSheet, setPhotoSheet] = useState(false)
  const [pickingStock, setPickingStock] = useState(false)
  const [frequency, setFrequency] = useState<Frequency>(editing?.frequency || 'one-time')
  const [acceptKind, setAcceptKind] = useState<AcceptKind>(editing?.acceptKind || 'both')
  const [social, setSocial] = useState(editing?.social || '')
  const [tradeOptions, setTradeOptions] = useState<string[]>(editing?.tradeOptions || [])
  const [customRequestTypes, setCustomRequestTypes] = useState<Record<string, ItemType | ''>>({})
  const [openToOther, setOpenToOther] = useState(editing?.openToOther ?? true)
  const [hasDeadline, setHasDeadline] = useState(!!editing?.neededBy)
  const [neededBy, setNeededBy] = useState(editing?.neededBy || '')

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
  const liveListings = state.posts.filter(p => p.ownerId === me.id && p.kind === 'listing' && p.status === 'live')
  const hasLiveListing = (value: string) =>
    liveListings.some(p => p.title.trim().toLocaleLowerCase() === value.trim().toLocaleLowerCase())
  // Typed-in options with no matching post: a listing's become open requests,
  // a request's become live listings on the poster's own profile.
  const customTradeOptions = tradeOptions.filter(value => isListing ? !hasOpenRequest(value) : !hasLiveListing(value))
  const requestTypeForCustomOption = (value: string): ItemType | undefined => {
    if (acceptKind === 'goods') return 'good'
    if (acceptKind === 'services') return 'service'
    return customRequestTypes[value] || undefined
  }
  const needsTypeChoice = !isListing || acceptKind === 'both'
  const myOpenRequestTitles = [...new Set(openRequests
    .filter(p => acceptKind === 'both' || p.type === (acceptKind === 'goods' ? 'good' : 'service'))
    .map(p => cleanRequestTitle(p.title)))]
  const myLiveListingTitles = [...new Set(liveListings.map(p => p.title))]

  const errors = useMemo(() => {
    const e: string[] = []
    if (!title.trim()) e.push('Add a title')
    if (!description.trim()) e.push('Add a description')
    if (!category) e.push('Pick a category')
    if (isListing && type === 'good' && images.length === 0) e.push('Add at least one photo')
    if (isListing && type === 'good' && !condition) e.push('Choose a condition')
    if (isListing && acceptKind === 'both' &&
      tradeOptions.some(value => !hasOpenRequest(value) && !customRequestTypes[value])) {
      e.push('Choose whether each added exchange item is a good or service')
    }
    if (!isListing && customTradeOptions.some(value => !customRequestTypes[value])) {
      e.push('Choose whether each item you added to offer is a good or service')
    }
    if (isListing && acceptKind !== 'both' && tradeOptions.some(value => {
      const request = openRequestFor(value)
      return request && request.type !== (acceptKind === 'goods' ? 'good' : 'service')
    })) {
      e.push('Remove requests that do not match the type you accept')
    }
    return e
  }, [title, description, category, isListing, type, images, condition, acceptKind, tradeOptions, customRequestTypes, openRequests, liveListings])

  const addPhoto = async (files: FileList | null) => {
    if (!files?.length) return
    const urls = await Promise.all([...files].slice(0, MAX_PHOTOS).map(fileToDataUrl))
    setImages(prev => [...prev, ...urls].slice(0, MAX_PHOTOS))
  }

  const submit = () => {
    if (errors.length) { toast(errors[0]); return }
    const autoListings = isListing ? [] : customTradeOptions.flatMap(option => {
      const listingType = customRequestTypes[option]
      if (!listingType) return []
      return [{
        kind: 'listing' as const,
        type: listingType,
        title: option,
        description: `Offered in exchange for ${title.trim()}.`,
        category: 'Other',
        images: [],
        tradeOptions: [],
        openToOther: true,
        frequency: 'one-time' as const,
        acceptKind: 'both' as const,
        ...(listingType === 'good' ? { condition: 'Good' as const } : {}),
        status: 'live' as const,
      }]
    })
    const autoRequests = !isListing ? [] : customTradeOptions.flatMap(option => {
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
      images, tags,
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
      actions.updatePost(editing.id, payload as any, autoRequests, autoListings)
      toast('Changes saved')
      navigate(`/p/${editing.id}`)
    } else {
      const id = actions.createPost(payload as any, autoRequests, autoListings)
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

      <div className="profile-tabs" role="tablist" aria-label="Post kind" style={{ marginBottom: 4 }}>
        {([
          { value: 'listing', title: 'Listing', icon: 'layers' },
          { value: 'request', title: 'Request', icon: 'help' },
        ] as const).map(item => (
          <button key={item.value} className="profile-tab" role="tab" aria-label={item.title}
            aria-selected={kind === item.value} aria-pressed={kind === item.value}
            onClick={() => !editing && setKind(item.value)}>
            <Icon name={item.icon} />
            <span className="tiny strong">{item.title}</span>
          </button>
        ))}
      </div>
      <UnderlineTabs
        value={type}
        onChange={(v: ItemType) => !editing && setType(v)}
        options={[{ value: 'good', label: 'Good' }, { value: 'service', label: 'Service' }]}
      />
      {editing && <div className="tiny muted" style={{ marginBottom: 12 }}>Post type cannot be changed after publishing.</div>}


      {isListing && type === 'service' && (
        <div className="field">
          <label htmlFor="f-social">Instagram (optional)</label>
          <div className="row">
            <span aria-hidden><Icon name="instagram" /></span>
            <input id="f-social" type="text" value={social} onChange={e => setSocial(e.target.value)} placeholder="yourhandle" />
          </div>
        </div>
      )}

      <div className="field">
        <div className="fieldlabel">
          Add photos {isListing && type === 'good' ? <span className="req">*</span> : '(optional)'}
        </div>
        <div className="photo-row">
          {images.map((im, i) => (
            <div key={i} className="photo-pick on">
              <img src={im} alt="" />
              <button className="photo-x" aria-label="Remove photo" onClick={() => setImages(images.filter((_, j) => j !== i))}><Icon name="x" /></button>
            </div>
          ))}
          {images.length < MAX_PHOTOS && (
            <button className="photo-pick upload" onClick={() => { setPickingStock(false); setPhotoSheet(true) }}>
              <Icon name="camera" size={22} />
              <span className="tiny">Add photos</span>
            </button>
          )}
        </div>
        <div className="hint" style={{ marginTop: 6 }}>{images.length} of {MAX_PHOTOS} photos</div>
      </div>

      <div className="field">
        <label htmlFor="f-title">Title <span className="req">*</span></label>
        <input id="f-title" type="text" value={title} onChange={e => setTitle(e.target.value)}
          placeholder={kind === 'request' ? 'Guitar' : type === 'good' ? 'Desk lamp' : 'Gel manicures'} />
      </div>

      {isListing && type === 'good' && (
        <div className="field">
          <div className="fieldlabel">Condition <span className="req">*</span></div>
          {condition && !choosingCondition
            ? (
              <div className="condition-option selected" style={{ cursor: 'default', alignItems: 'center' }}>
                <span style={{ flex: 1 }}>
                  <span className="strong">{condition}</span>
                  <span className="tiny muted" style={{ display: 'block', marginTop: 2 }}>{CONDITION_DESCRIPTIONS[condition]}</span>
                </span>
                <button className="linkbtn tiny" onClick={() => setChoosingCondition(true)}>Change</button>
              </div>
            )
            : (
              <div className="condition-options" role="radiogroup" aria-label="Condition">
                {CONDITIONS.map(c => (
                  <label key={c} className={`condition-option ${condition === c ? 'selected' : ''}`}>
                    <input type="radio" name="condition" value={c} checked={condition === c}
                      onChange={() => { setCondition(c); setChoosingCondition(false) }}
                      onClick={() => { setCondition(c); setChoosingCondition(false) }} />
                    <span>
                      <span className="strong">{c}</span>
                      <span className="tiny muted" style={{ display: 'block', marginTop: 2 }}>{CONDITION_DESCRIPTIONS[c]}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
        </div>
      )}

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
        <div className="fieldlabel">Tags (optional)</div>
        <ChipEditor value={tags} onChange={setTags} placeholder="e.g. vintage" />
        <div className="hint">Tags help people find your post when they search.</div>
      </div>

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
        {customTradeOptions.length > 0 && (
          <div className="stack" style={{ gap: 8, marginTop: 10 }}>
            {needsTypeChoice
              ? customTradeOptions.map(option => (
                <label key={option} className="row tiny">
                  <span style={{ flex: 1 }}>{option} — add {isListing ? 'request' : 'to your profile'} as</span>
                  <select
                    className="full"
                    aria-label={`${isListing ? 'Request' : 'Listing'} type for ${option}`}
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

      <div className="btnrow" style={{ marginTop: 4 }}>
        <button className="btn primary" style={{ flex: 2 }} onClick={submit}>
          {editing ? 'Save changes' : 'Publish post'}
        </button>
        <button className="btn" onClick={() => {
          if (editing) navigate(`/p/${editing.id}`)
          else if (returnTo) navigate(returnTo)
          else if (showBack) back()
          else navigate('/listings')
        }}>Cancel</button>
      </div>
      <div style={{ height: 20 }} />
      <Sheet open={photoSheet} onClose={() => setPhotoSheet(false)} title="Add photos">
        <p className="tiny muted">{images.length} of {MAX_PHOTOS} photos added.</p>
        {!pickingStock
          ? (
            <div className="sheet-list">
              <label className="item photo-source" style={{ cursor: 'pointer' }}>
                <Icon name="camera" /> Upload photos
                <input type="file" accept="image/*" multiple hidden aria-label="Upload photos"
                  onChange={e => { void addPhoto(e.target.files); e.currentTarget.value = ''; setPhotoSheet(false) }} />
              </label>
              <button className="item" onClick={() => setPickingStock(true)}>
                <Icon name="layers" /> Pick stock photos
              </button>
            </div>
          )
          : (
            <>
              <div className="photo-row" style={{ marginBottom: 12 }}>
                {LIBRARY.map(src => {
                  const on = images.includes(src)
                  return (
                    <button key={src} className={`photo-pick ${on ? 'on' : ''}`} aria-pressed={on}
                      disabled={!on && images.length >= MAX_PHOTOS}
                      aria-label={`Use the ${src.replace('photos/', '').replace('.jpg', '').replace('-', ' ')} photo`}
                      onClick={() => setImages(prev => prev.includes(src) ? prev.filter(x => x !== src) : [...prev, src].slice(0, MAX_PHOTOS))}>
                      <img src={src} alt="" loading="lazy" />
                    </button>
                  )
                })}
              </div>
              <div className="btnrow">
                <button className="btn" onClick={() => setPickingStock(false)}>Back</button>
                <button className="btn primary" onClick={() => setPhotoSheet(false)}>Done</button>
              </div>
            </>
          )}
        <div style={{ height: 8 }} />
      </Sheet>
    </>
  )
}
