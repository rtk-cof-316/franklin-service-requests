import { useState } from 'react'
import { ARCHIVE_AFTER_DAYS } from './archive'

const th = {
  position: 'sticky',
  top: 0,
  padding: '10px 14px',
  textAlign: 'left',
  fontSize: '11px',
  fontWeight: '700',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  color: '#6b7280',
  backgroundColor: '#f9fafb',
  borderBottom: '2px solid #e5e7eb',
  whiteSpace: 'nowrap',
}
const td = { textAlign: 'left', padding: '10px 14px', fontSize: '13px', color: '#374151', borderBottom: '1px solid #f3f4f6', verticalAlign: 'top' }
const empty = { padding: '40px', textAlign: 'center', color: '#6b7280', fontSize: '14px', fontStyle: 'italic' }

function formatDay(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// The ways someone might type a date: "Jun 1, 2026", "June 1, 2026", "6/1/2026",
// "06/01/2026" or "6/2026".
function dateSearchText(value) {
  if (!value) return ''
  const d = new Date(value)
  return [
    formatDay(value),
    d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    d.toLocaleDateString('en-US'),
    d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
    `${d.getMonth() + 1}/${d.getFullYear()}`,
  ].join(' ')
}

// A Right-to-Know request's subject is the requester's own wording, so the archive shows
// only what kind of request it was.
function subjectOf(c) {
  // A few older ones carry the issue type but not the 91-A flag.
  if (c.is_91a || c.issue_types?.name === 'Right to Know Request') return '91-A Request'
  return c.location || c.issue_types?.name || '—'
}

// Lists closed cases by five facts only; no description, comments or files. Rows open a case
// only when onOpenCase is given (admins).
function CaseArchive({ cases, loading, initialSearch = '', onOpenCase }) {
  const [search, setSearch] = useState(initialSearch)

  const terms = search.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = cases.filter(c => {
    const text = [c.case_number, subjectOf(c), c.statuses?.name, dateSearchText(c.date_submitted), dateSearchText(c.closed_date)]
      .join(' ')
      .toLowerCase()
    return terms.every(t => text.includes(t))
  })

  return (
    <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', boxShadow: '0 2px 12px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
      <div style={{ backgroundColor: '#1a56a0', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#e8eef6', margin: '0 0 2px 0' }}>🗄️ Case Archive</h2>
          <p style={{ fontSize: '13px', color: '#c3d6f0', margin: 0 }}>Cases closed more than {ARCHIVE_AFTER_DAYS} days ago</p>
        </div>
        <input
          type="text"
          aria-label="Search the archive"
          placeholder="Case #, location, status or date"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ padding: '7px 12px', fontSize: '13px', border: '1px solid #3b82f6', borderRadius: '6px', backgroundColor: '#1e3a6e', color: '#e8eef6', outline: 'none', width: '250px', maxWidth: '100%' }}
        />
      </div>

      <div style={{ padding: '12px 24px', backgroundColor: '#eff6ff', borderBottom: '1px solid #bfdbfe', fontSize: '13px', color: '#1e3a5f' }}>
        Details about a case can be requested from the City Manager&apos;s Office at{' '}
        <a href="mailto:cmoffice@franklinnh.gov" style={{ color: '#1a56a0', fontWeight: '600' }}>cmoffice@franklinnh.gov</a>.
      </div>

      {loading ? (
        <div style={empty}>Loading cases...</div>
      ) : matches.length === 0 ? (
        <div style={empty}>No archived cases found.</div>
      ) : (
        <div style={{ maxHeight: '500px', overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr>
                {['Case #', 'Location / Subject', 'Final Status', 'Submitted', 'Closed'].map(label => (
                  <th key={label} style={th}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matches.map(c => (
                <tr key={c.id}>
                  <td style={{ ...td, whiteSpace: 'nowrap', fontWeight: '700' }}>
                    {onOpenCase ? (
                      <button onClick={() => onOpenCase(c.id)} style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: '#1a56a0', textDecoration: 'underline', cursor: 'pointer' }}>
                        {c.case_number}
                      </button>
                    ) : c.case_number}
                  </td>
                  <td style={td}>{subjectOf(c)}</td>
                  <td style={td}>{c.statuses?.name || '—'}</td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>{formatDay(c.date_submitted)}</td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>{formatDay(c.closed_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ padding: '10px 20px', backgroundColor: '#f9fafb', borderTop: '1px solid #e5e7eb', fontSize: '11px', color: '#9ca3af' }}>
        Showing {matches.length} of {cases.length} archived cases · City of Franklin, NH
      </div>
    </div>
  )
}

export default CaseArchive
