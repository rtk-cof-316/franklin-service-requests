import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { REFERRED_STATUS } from './statusRules'

// Starting ticks for a department that has not chosen yet (from MSD's feedback request)
const SUGGESTED = {
  MSD: ['Assigned', 'In Review', 'In Progress', 'On Hold', 'Completed', 'More Info Needed', 'Not Municipally Maintained', 'Lacks Resources to Resolve'],
}

// Lets a department pick which statuses appear in its own dropdown. Opens by itself
// until the department has saved a choice.
function StatusPicker({ departmentId, departmentName }) {
  const [statuses, setStatuses] = useState(null)
  const [saved, setSaved] = useState(null)
  const [edits, setEdits] = useState(null) // null until a box is changed
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const dismissKey = `statusPickerDismissed:${departmentId}`

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [all, choice] = await Promise.all([
        supabase.from('statuses').select('id, name, is_closing, is_91a_only').order('name'),
        supabase.from('department_status_choices').select('status_ids').eq('department_id', departmentId).maybeSingle(),
      ])
      // If either read fails, stay out of the way: the dropdown then shows everything
      if (cancelled || all.error || choice.error) return
      setStatuses(all.data.filter(s => !s.is_91a_only))
      setSaved(choice.data?.status_ids || null)
      if (!choice.data && !sessionStorage.getItem(dismissKey)) setOpen(true)
    }
    load()
    return () => { cancelled = true }
  }, [departmentId, dismissKey])

  if (!statuses) return null

  const ticked = edits || saved || statuses.filter(s => SUGGESTED[departmentName]?.includes(s.name)).map(s => s.id)
  const referred = statuses.find(s => s.name === REFERRED_STATUS)
  const choosable = statuses.filter(s => s.id !== referred?.id)
  const chosen = choosable.filter(s => ticked.includes(s.id))
  const ready = chosen.some(s => !s.is_closing) && chosen.some(s => s.is_closing)

  function show() {
    setEdits(null)
    setError('')
    setOpen(true)
  }

  function close() {
    sessionStorage.setItem(dismissKey, '1')
    setOpen(false)
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    const ids = chosen.map(s => s.id)
    if (referred) ids.push(referred.id)
    const { data: auth } = await supabase.auth.getUser()
    const { error: saveError } = await supabase
      .from('department_status_choices')
      .upsert({ department_id: departmentId, status_ids: ids, updated_by: auth?.user?.email || null, updated_at: new Date().toISOString() })
    setSaving(false)
    if (saveError) {
      setError('Your choices could not be saved. Please try again.')
      return
    }
    setSaved(ids)
    close()
  }

  const toggle = id => setEdits(ticked.includes(id) ? ticked.filter(x => x !== id) : [...ticked, id])
  const button = { padding: '8px 14px', fontSize: '13px', fontWeight: '600', borderRadius: '6px', cursor: 'pointer' }

  const list = (title, closing) => (
    <div style={{ flex: '1 1 210px' }}>
      <div style={{ fontSize: '13px', fontWeight: '700', color: '#111827', borderBottom: '2px solid #1a56a0', paddingBottom: '6px', marginBottom: '6px' }}>{title}</div>
      {statuses.filter(s => s.is_closing === closing).map(s => {
        const locked = s.id === referred?.id
        return (
          <label key={s.id} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', padding: '5px 0', fontSize: '13px', color: '#374151', cursor: locked ? 'default' : 'pointer' }}>
            <input type="checkbox" checked={locked || ticked.includes(s.id)} disabled={locked} onChange={() => toggle(s.id)} style={{ accentColor: '#1a56a0', width: '15px', height: '15px', flexShrink: 0 }} />
            <span>{s.name}{locked && <span style={{ color: '#9ca3af' }}> (always shown)</span>}</span>
          </label>
        )
      })}
    </div>
  )

  return (
    <>
      <button type="button" onClick={show} style={{ ...button, border: '1px solid #1a56a0', backgroundColor: '#ffffff', color: '#1a56a0' }}>
        ⚙️ Choose statuses
      </button>
      {open && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(17,24,39,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 900 }}>
          <div role="dialog" aria-modal="true" aria-label="Choose your department's statuses" style={{ backgroundColor: '#ffffff', borderRadius: '10px', maxWidth: '560px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px', textAlign: 'left', boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ fontSize: '18px', fontWeight: '700', color: '#111827', marginBottom: '6px' }}>Choose your department's statuses</div>
            <div style={{ fontSize: '13px', color: '#4b5563', lineHeight: '1.5', marginBottom: '16px' }}>
              Tick the ones {departmentName} uses. Only these will show in your status dropdown. This applies to everyone in your department, and you can change it anytime.
            </div>
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '16px' }}>
              {list('Open statuses', false)}
              {list('Closing statuses', true)}
            </div>
            {!ready && <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '10px' }}>Tick at least one open status and one closing status.</div>}
            {error && <div style={{ fontSize: '12px', color: '#991b1b', marginBottom: '10px' }}>{error}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={close} style={{ ...button, border: '1px solid #d1d5db', backgroundColor: '#ffffff', color: '#374151' }}>
                {saved ? 'Cancel' : 'Not now'}
              </button>
              <button type="button" onClick={handleSave} disabled={!ready || saving} style={{ ...button, border: 'none', backgroundColor: !ready || saving ? '#93afd4' : '#1a56a0', color: '#ffffff', cursor: !ready || saving ? 'default' : 'pointer' }}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default StatusPicker
