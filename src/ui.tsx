import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Icon } from './icons'
import { daysUntil } from './logic'
import type { Post, Student } from './types'

export { daysUntil }

/* ---------------- formatting ---------------- */

export function relTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.round(diff / 6e4)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  if (d < 7) return `${d}d ago`
  const w = Math.round(d / 7)
  if (w < 5) return `${w}w ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function fmtDate(d: string) {
  if (!d) return ''
  const dt = new Date(d + (d.length === 10 ? 'T12:00:00' : ''))
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function fmtDateLong(d: string) {
  if (!d) return ''
  const dt = new Date(d + (d.length === 10 ? 'T12:00:00' : ''))
  return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

export function fmtTime(t: string) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hh = h % 12 === 0 ? 12 : h % 12
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`
}



export function deadlineLabel(d: string) {
  const n = daysUntil(d)
  if (n < 0) return `Past due ${fmtDate(d)}`
  if (n === 0) return 'Needed today'
  if (n === 1) return 'Needed tomorrow'
  return `Needed by ${fmtDate(d)}`
}

export function cleanRequestTitle(title: string) {
  return title
    .trim()
    .replace(/^looking\s+for\s+/i, '')
    .replace(/^need\s+(help\s+)?/i, '')
    .replace(/^(?:a|an|the)\s+/i, '')
    .trim()
}

export function requestTitle(post: Post) {
  const title = post.title.trim()
  if (/^(looking\s+for|need)\b/i.test(title)) return title
  return `Looking for ${title}`
}

/* ---------------- primitives ---------------- */

export function initials(name?: string) {
  if (!name) return '?'
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').replace(/[^A-Za-z]/g, '').toUpperCase() || '?'
}

export function Thumb({ post, size = '' }: { post: Post; size?: 'sm' | 'xs' | 'hero' | 'sample' | '' }) {
  const img = post.images?.[0]
  const cls = `thumb-img ${size}`.trim()
  if (img && (img.startsWith('data:') || img.startsWith('photos/'))) return <img className={cls} src={img} alt={post.title} />
  return <div className={cls} aria-hidden><Icon name={post.type === 'service' ? 'scissors' : 'box'} /></div>
}

export async function imageFileToDataUrl(file: File): Promise<string> {
  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('The image could not be read.'))
    }
    reader.onerror = () => reject(reader.error || new Error('The image could not be read.'))
    reader.readAsDataURL(file)
  })

  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      const max = 520
      const scale = Math.min(1, max / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      const context = canvas.getContext('2d')
      if (!context) {
        reject(new Error('Image processing is unavailable.'))
        return
      }
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', 0.72))
    }
    image.onerror = () => reject(new Error('The image format is not supported.'))
    image.src = raw
  })
}

export function Avatar({ student, size = '' }: { student?: Student; size?: 'sm' | 'lg' | '' }) {
  return (
    <div className={`avatar ${size}`.trim()} style={{ background: student?.color || '#e7e4dd' }} aria-hidden>
      {student?.avatarImage
        ? <img src={student.avatarImage} alt="" />
        : initials(student?.name)}
    </div>
  )
}

export function Heart({ on, onClick, label, inline }: {
  on: boolean
  onClick: (e: React.MouseEvent) => void
  label?: string
  inline?: boolean
}) {
  return (
    <button
      className={`heart${inline ? ' inline' : ''}`}
      aria-label={label || (on ? 'Remove from favorites' : 'Save to favorites')}
      aria-pressed={on}
      onClick={e => { e.stopPropagation(); e.preventDefault(); onClick(e) }}
    >
      <Icon name="heart" fill={on} style={{ color: on ? '#d6453d' : undefined }} />
    </button>
  )
}

export function Segment<T extends string>({ value, onChange, options }: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: React.ReactNode }[]
}) {
  return (
    <div className="segment" role="group">
      {options.map(o => (
        <button key={o.value} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

export function UnderlineTabs<T extends string>({ value, onChange, options }: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <div className="underline-tabs" role="tablist">
      {options.map(o => (
        <button key={o.value} role="tab" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

export function SelectPill({ value, onChange, options, placeholder }: {
  value: string
  onChange: (v: string) => void
  options: string[]
  placeholder: string
}) {
  return (
    <div className={`selectpill ${value ? 'active' : ''}`}>
      <select value={value} aria-label={placeholder} onChange={e => onChange(e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return <span style={{ fontSize: size, color: '#e5a53d' }} aria-label={`${value.toFixed(1)} stars`}><Icon name="star" fill /></span>
}

export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} className={n <= value ? 'on' : ''} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)}><Icon name="star" fill={n <= value} /></button>
      ))}
    </div>
  )
}

export function Empty({ icon, title, note }: { icon: string; title: string; note?: string }) {
  return (
    <div className="empty">
      <span className="big"><Icon name={icon} size={38} /></span>
      <div className="strong" style={{ color: 'var(--ink-2)' }}>{title}</div>
      {note && <div className="tiny" style={{ marginTop: 4 }}>{note}</div>}
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: {
  open: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="handle" />
        {title && <h2>{title}</h2>}
        {children}
      </div>
    </div>
  )
}

/* ---------------- toast ---------------- */

export type ToastAction = { label: string; onClick: () => void }
const ToastCtx = createContext<(msg: string, action?: ToastAction) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastHost({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<{ msg: string; action?: ToastAction } | null>(null)
  const show = useCallback((msg: string, action?: ToastAction) => setCurrent({ msg, action }), [])
  useEffect(() => {
    if (!current) return
    // a toast with something to tap stays up longer
    const t = setTimeout(() => setCurrent(null), current.action ? 5000 : 2400)
    return () => clearTimeout(t)
  }, [current])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {current && (
        <div className={`toast ${current.action ? 'has-action' : ''}`} role="status">
          <span>{current.msg}</span>
          {current.action && (
            <button className="toast-action" onClick={() => { current.action!.onClick(); setCurrent(null) }}>
              {current.action.label}
            </button>
          )}
        </div>
      )}
    </ToastCtx.Provider>
  )
}

/* ---------------- chip editor ---------------- */

export function ChipEditor({ value, onChange, suggestions, placeholder }: {
  value: string[]
  onChange: (v: string[]) => void
  suggestions?: string[]
  placeholder?: string
}) {
  const [draft, setDraft] = useState('')
  const add = (t: string) => {
    const v = t.trim()
    if (!v || value.includes(v)) return
    onChange([...value, v])
    setDraft('')
  }
  const unused = (suggestions || []).filter(s => !value.includes(s)).slice(0, 7)
  return (
    <div>
      <div className="chips" style={{ marginBottom: 8 }}>
        {value.map(v => (
          <span key={v} className="chip accent">
            {v}
            <button aria-label={`Remove ${v}`} onClick={() => onChange(value.filter(x => x !== v))} style={{ fontWeight: 800 }}><Icon name="x" /></button>
          </span>
        ))}
        {value.length === 0 && <span className="tiny muted">Nothing added yet</span>}
      </div>
      <div className="row">
        <input
          type="text"
          value={draft}
          placeholder={placeholder || 'Add an option'}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(draft) } }}
        />
        <button className="btn sm" onClick={() => add(draft)} disabled={!draft.trim()}>Add</button>
      </div>
      {unused.length > 0 && (
        <div className="chips" style={{ marginTop: 8 }}>
          {unused.map(s => (
            <button key={s} className="chip selectable" onClick={() => add(s)}>+ {s}</button>
          ))}
        </div>
      )}
    </div>
  )
}
