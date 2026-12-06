import { useState } from 'react'
import { Icon } from '../icons'
import { back, navigate } from '../router'
import { rating, useActions, useStore } from '../store'
import { Avatar, Sheet, imageFileToDataUrl, useToast } from '../ui'

const COLORS = ['#f5c9d6', '#cfe0f7', '#d8ecd6', '#f7e2c0', '#e3d7f5', '#f9d9d0', '#cdeae6', '#e9e2c8']

export default function Settings() {
  const { state, me, reset } = useStore()
  const actions = useActions()
  const toast = useToast()
  const [name, setName] = useState(me.name)
  const [classYear, setClassYear] = useState(me.classYear)
  const [major, setMajor] = useState(me.major)
  const [bio, setBio] = useState(me.bio)
  const [instagram, setInstagram] = useState(me.instagram || '')
  const [color, setColor] = useState(me.color)
  const [avatarImage, setAvatarImage] = useState(me.avatarImage || '')
  const [blockedOpen, setBlockedOpen] = useState(false)
  const [selectedBlocked, setSelectedBlocked] = useState<string | null>(null)
  const blocked = (state.userData[me.id]?.blocked || [])
    .map(id => state.students.find(s => s.id === id))
    .filter((s): s is NonNullable<typeof s> => !!s)

  const save = () => {
    actions.saveProfile({
      name, classYear: classYear.trim(), major: major.trim(), bio: bio.trim(),
      instagram: instagram.trim() || undefined, color, avatarImage: avatarImage || undefined,
    })
    toast('Profile saved')
  }

  const chooseProfilePicture = async (file?: File) => {
    if (!file) return
    try {
      setAvatarImage(await imageFileToDataUrl(file))
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not load that picture. Try another image.')
    }
  }

  return (
    <>
      <div className="topbar">
        <button className="iconbtn" onClick={back} aria-label="Back"><Icon name="back" /></button>
        <h1>Settings</h1>
      </div>

      <div className="sheet-list card" style={{ padding: '2px 12px' }}>
        <button className="item" onClick={() => navigate('/trades?view=history')}><Icon name="swap" /> Trade history<span style={{ flex: 1 }} /><Icon name="chevronRight" /></button>
        <button className="item" onClick={() => navigate('/favorites')}><Icon name="heart" /> Favorites<span style={{ flex: 1 }} /><Icon name="chevronRight" /></button>
        <button className="item" onClick={() => { setSelectedBlocked(null); setBlockedOpen(true) }}>
          <Icon name="block" /> Blocked users
          <span style={{ flex: 1 }} />
          {blocked.length > 0 && <span className="tiny muted">{blocked.length}</span>}
          <Icon name="chevronRight" />
        </button>
      </div>

      <Sheet open={blockedOpen} onClose={() => setBlockedOpen(false)} title="Blocked users">
        {blocked.length === 0
          ? <p className="tiny muted">You have not blocked anyone. You can block someone from the three dots at the top of a chat.</p>
          : <p className="tiny muted">You and the people you block cannot see each other&apos;s listings or requests. Tap a name to unblock.</p>}
        <div className="sheet-list">
          {blocked.map(s => (
            <div key={s.id}>
              <button className="item" aria-expanded={selectedBlocked === s.id}
                onClick={() => setSelectedBlocked(selectedBlocked === s.id ? null : s.id)}>
                <Avatar student={s} size="sm" /> {s.name}
              </button>
              {selectedBlocked === s.id && (
                <button className="btn sm block" style={{ margin: '0 0 10px' }} onClick={() => {
                  actions.unblockUser(s.id)
                  setSelectedBlocked(null)
                  toast(`Unblocked ${s.name}`)
                }}>Unblock {s.name}</button>
              )}
            </div>
          ))}
        </div>
        <div style={{ height: 8 }} />
      </Sheet>

      <div className="section-title">Edit profile</div>
      <div className="field">
        <div className="fieldlabel">Profile picture</div>
        <div className="row">
          <Avatar student={{ ...me, name, color, avatarImage: avatarImage || undefined }} />
          <label className="btn sm profile-picture-upload">
            <Icon name="camera" /> Choose picture
            <input type="file" accept="image/*" aria-label="Choose profile picture" hidden
              onChange={e => { void chooseProfilePicture(e.target.files?.[0]); e.currentTarget.value = '' }} />
          </label>
          {avatarImage && <button className="btn sm" onClick={() => setAvatarImage('')}>Remove</button>}
        </div>
        <div className="hint">A profile picture replaces your initials.</div>
      </div>
      <div className="field">
        <div className="fieldlabel">Avatar colour</div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <Avatar student={{ ...me, name, color, avatarImage: avatarImage || undefined }} />
          {COLORS.map(c => (
            <button key={c} aria-label={`Use colour ${c}`} aria-pressed={color === c} onClick={() => setColor(c)}
              style={{ width: 30, height: 30, borderRadius: '50%', background: c, border: color === c ? '2.5px solid var(--accent)' : '1px solid rgba(0,0,0,.12)' }} />
          ))}
        </div>
        <div className="hint">Your avatar shows your initials.</div>
      </div>
      <div className="field"><label htmlFor="s-name">Name</label><input id="s-name" type="text" value={name} onChange={e => setName(e.target.value)} /></div>
      <div className="field"><label htmlFor="s-class-year">Class year</label><input id="s-class-year" type="text" value={classYear} onChange={e => setClassYear(e.target.value)} placeholder="e.g. 2028" /></div>
      <div className="field"><label htmlFor="s-major">Major</label><input id="s-major" type="text" value={major} onChange={e => setMajor(e.target.value)} placeholder="e.g. Biology" /></div>
      <div className="field"><label htmlFor="s-bio">Bio</label><textarea id="s-bio" value={bio} onChange={e => setBio(e.target.value)} placeholder="A little about you" /></div>
      <div className="field"><label htmlFor="s-ig">Instagram (optional)</label><input id="s-ig" type="text" value={instagram} onChange={e => setInstagram(e.target.value)} placeholder="yourhandle" /></div>
      <button className="btn primary block" onClick={save}>Save profile</button>

      <div className="divider" />

      <div className="section-title" style={{ marginTop: 0 }}>Switch account</div>
      <div className="tiny muted" style={{ marginBottom: 10 }}>
        This demo carries every student&apos;s data, so you can sign in as the other side of a trade and answer yourself.
      </div>
      {state.students.map(s => (
        <button
          key={s.id}
          className="card row"
          style={{ width: '100%', textAlign: 'left', borderColor: s.id === me.id ? 'var(--accent)' : undefined }}
          onClick={() => { actions.switchUser(s.id); toast(`Now viewing as ${s.name}`) }}
        >
          <Avatar student={s} />
          <div style={{ flex: 1 }}>
            <div className="strong">{s.name}</div>
            <div className="tiny muted"><Icon name="star" fill /> {rating(s).toFixed(1)} · {s.successfulTrades} trades</div>
          </div>
          {s.id === me.id && <span className="chip accent">Signed in</span>}
        </button>
      ))}

      <div className="divider" />

      <div className="section-title" style={{ marginTop: 0 }}>Demo data</div>
      <div className="tiny muted" style={{ marginBottom: 10 }}>
        Everything you do is saved in this browser. Reset puts the sample students, posts and conversations back.
      </div>
      <button className="btn danger block" onClick={() => {
        if (confirm('Reset all data back to the sample content?')) { reset(); toast('Data reset') }
      }}>Reset demo data</button>
      <div style={{ height: 24 }} />
    </>
  )
}
