// One-time "What's new" pop-up for staff. Shows each update in systemUpdates.js that this
// login hasn't acknowledged yet (one at a time, newest first); "Got it" records the
// acknowledgment in system_update_acks so it never shows again for this login.
import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { SYSTEM_UPDATES } from './systemUpdates'

const runs = (text) => text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((part, i) =>
  part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>)

const ITEM_COLORS = ['#15803d', '#0d9488', '#0891b2', '#2563eb', '#7c3aed', '#c2410c']

function SystemUpdatePopup({ userId, userRole }) {
  const [pending, setPending] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    setPending([])
    const mine = SYSTEM_UPDATES.filter(u => u.audience.includes(userRole))
    if (!userId || mine.length === 0) return
    // Filter by user_id explicitly: the superuser's RLS lets them read everyone's rows.
    supabase.from('system_update_acks').select('update_key').eq('user_id', userId).then(({ data, error }) => {
      if (cancelled || error) return // if this can't be checked, don't nag; try again next login
      const seen = new Set((data || []).map(r => r.update_key))
      setPending(mine.filter(u => !seen.has(u.key)))
    })
    return () => { cancelled = true }
  }, [userId, userRole])

  const update = pending[0]
  if (!update) return null

  async function acknowledge() {
    setSaving(true)
    const { error } = await supabase.from('system_update_acks').insert([{ update_key: update.key }])
    // 23505 = already acknowledged (e.g. in another tab). Any other failure: close it for
    // now anyway rather than trap the user; it will simply show again next time.
    if (error && error.code !== '23505') console.error('Could not save update acknowledgment', error)
    setPending(prev => prev.slice(1))
    setSaving(false)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div role="dialog" aria-modal="true" aria-labelledby="system-update-title"
        style={{ backgroundColor: '#ffffff', borderRadius: '10px', maxWidth: '580px', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 50px rgba(0,0,0,0.3)', overflow: 'hidden', fontFamily: 'Arial, sans-serif' }}>
        <div style={{ backgroundColor: '#1a56a0', padding: '20px 26px' }}>
          <div style={{ fontSize: '11px', fontWeight: '700', color: '#bfd3ee', textTransform: 'uppercase', letterSpacing: '0.6px' }}>System update · {update.date}</div>
          <div id="system-update-title" style={{ fontSize: '20px', fontWeight: '700', color: '#ffffff', marginTop: '4px' }}>{update.title}</div>
        </div>
        <div style={{ padding: '20px 26px', overflowY: 'auto' }}>
          {update.intro && <p style={{ fontSize: '14px', color: '#374151', margin: '0 0 14px' }}>{update.intro}</p>}
          {update.items.map((item, i) => (
            <div key={item.heading} style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
              <div style={{ flexShrink: 0, width: '26px', height: '26px', borderRadius: '50%', backgroundColor: ITEM_COLORS[i % ITEM_COLORS.length], color: '#ffffff', fontSize: '13px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: '700', color: '#111827', marginBottom: '2px' }}>{item.heading}</div>
                <div style={{ fontSize: '13px', color: '#4b5563', lineHeight: 1.5 }}>{runs(item.text)}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: '14px 26px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <span style={{ fontSize: '12px', color: '#6b7280' }}>You'll only see this once.</span>
          <button autoFocus onClick={acknowledge} disabled={saving}
            style={{ padding: '10px 22px', backgroundColor: saving ? '#93afd4' : '#1a56a0', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: '600', cursor: saving ? 'default' : 'pointer' }}>
            {saving ? 'Saving...' : 'Got it'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default SystemUpdatePopup
