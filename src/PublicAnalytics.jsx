import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { fetchAllRows } from './archive'
import { isFinishedWork } from './statusRules'
import { yearStats, compareRows, calendarDate } from './analyticsStats'

// Frozen reports for finished years, kept in public/reports.
const ANNUAL_REPORTS = { 2026: '/reports/Franklin-Service-Requests-2026.pdf' }

const THIS_YEAR_COLOR = '#1a56a0'
const LAST_YEAR_COLOR = '#898781'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const card = { backgroundColor: '#ffffff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }
const th = { padding: '8px 10px', fontSize: '12px', fontWeight: '700', color: '#6b7280', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }
const td = { padding: '8px 10px', fontSize: '14px', color: '#374151', textAlign: 'right', borderBottom: '1px solid #f3f4f6', fontVariantNumeric: 'tabular-nums' }

const formatDate = value => value ? calendarDate(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

function ScoreCard({ value, label, lines }) {
  return (
    <div style={{ ...card, padding: '20px 24px', flex: '1', minWidth: '200px', borderTop: `4px solid ${THIS_YEAR_COLOR}` }}>
      <div style={{ fontSize: '34px', fontWeight: '700', color: THIS_YEAR_COLOR, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#374151', margin: '8px 0' }}>{label}</div>
      {lines.map(line => <div key={line} style={{ fontSize: '13px', color: '#6b7280', lineHeight: 1.6 }}>{line}</div>)}
    </div>
  )
}

function SectionCard({ title, note, children }) {
  return (
    <div style={{ ...card, overflow: 'hidden', marginBottom: '24px' }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
        <div style={{ fontSize: '16px', fontWeight: '700', color: '#111827' }}>{title}</div>
        {note && <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>{note}</div>}
      </div>
      <div style={{ padding: '20px', overflowX: 'auto' }}>{children}</div>
    </div>
  )
}

function MonthlyChart({ current, previous, year }) {
  const max = Math.max(...current, ...previous, 1)
  const bar = (count, color, label) => (
    <div title={`${label}: ${count}`} style={{ width: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', height: '100%' }}>
      {count > 0 && <div style={{ fontSize: '11px', color: '#374151', marginBottom: '2px' }}>{count}</div>}
      <div style={{ width: '100%', height: `${(count / max) * 85}%`, minHeight: count > 0 ? '3px' : 0, backgroundColor: color, borderRadius: '4px 4px 0 0' }} />
    </div>
  )
  return (
    <div style={{ minWidth: '560px' }}>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '12px', fontSize: '13px', color: '#374151' }}>
        {[[year - 1, LAST_YEAR_COLOR], [year, THIS_YEAR_COLOR]].map(([label, color]) => (
          <span key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '12px', height: '12px', borderRadius: '3px', backgroundColor: color }} />{label}
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', height: '200px', borderBottom: '1px solid #d1d5db' }}>
        {MONTHS.map((month, i) => (
          <div key={month} style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '2px' }}>
            {bar(previous[i], LAST_YEAR_COLOR, `${month} ${year - 1}`)}
            {bar(current[i], THIS_YEAR_COLOR, `${month} ${year}`)}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', marginTop: '6px' }}>
        {MONTHS.map(month => <div key={month} style={{ flex: 1, textAlign: 'center', fontSize: '12px', color: '#6b7280' }}>{month}</div>)}
      </div>
    </div>
  )
}

function CompareTable({ rows, first, year }) {
  if (rows.length === 0) return <div style={{ fontSize: '14px', color: '#6b7280', fontStyle: 'italic' }}>Nothing to show yet.</div>
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={{ ...th, textAlign: 'left' }}>{first}</th>
          <th style={{ ...th, color: THIS_YEAR_COLOR }}>{year} so far</th>
          <th style={th}>{year - 1}, same dates</th>
          <th style={th}>All of {year - 1}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(r => (
          <tr key={r.name}>
            <td style={{ ...td, textAlign: 'left' }}>{r.name}</td>
            <td style={{ ...td, fontWeight: '700', color: THIS_YEAR_COLOR }}>{r.current}</td>
            <td style={td}>{r.sameDates}</td>
            <td style={td}>{r.fullYear}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function getStatusStyle(name) {
  const s = (name || '').toLowerCase()
  const badge = { padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '600', display: 'inline-block' }
  if (isFinishedWork(s)) return { ...badge, backgroundColor: '#d1fae5', color: '#065f46' }
  if (['in progress','assigned','scheduled','gathering records','reviewing records'].includes(s)) return { ...badge, backgroundColor: '#dbeafe', color: '#1e40af' }
  if (['clarification needed','records ready - please schedule pick up'].includes(s)) return { ...badge, backgroundColor: '#fef3c7', color: '#92400e' }
  if (['lacks resources to resolve','unfounded','request abandoned'].includes(s)) return { ...badge, backgroundColor: '#fee2e2', color: '#991b1b' }
  return { ...badge, backgroundColor: '#f3f4f6', color: '#374151' }
}

function PublicAnalytics() {
  const [data, setData] = useState(null)
  const [rtkSearch, setRtkSearch] = useState('')
  const [rtkStatusFilter, setRtkStatusFilter] = useState('all')

  useEffect(() => {
    async function load() {
      const [cases, assignments, details] = await Promise.all([
        fetchAllRows(() => supabase.from('cases')
          .select('id, case_number, date_submitted, closed_date, is_91a, requestor_id, description, statuses ( name, is_closing ), issue_types ( name )')
          .order('id')),
        fetchAllRows(() => supabase.from('case_departments').select('case_id, departments ( name )').order('id')),
        fetchAllRows(() => supabase.from('details_91a').select('case_id, acknowledged_date, request_topic').order('id')),
      ])
      setData({ cases: cases.data || [], assignments: assignments.data || [], details: details.data || [] })
    }
    load()
  }, [])

  if (!data) return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f0f4f8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Segoe UI', Arial, sans-serif" }}>
      <div style={{ fontSize: '16px', color: '#6b7280' }}>Loading analytics...</div>
    </div>
  )

  const today = new Date()
  const year = today.getFullYear()
  const current = yearStats(data, year, today)
  const sameDates = yearStats(data, year - 1, today)
  const lastYear = yearStats(data, year - 1)

  const open = data.cases.filter(c => !c.statuses?.is_closing)
  const openFromEarlier = open.filter(c => calendarDate(c.date_submitted).getFullYear() < year).length
  const days = n => n === null ? '—' : `${n} ${n === 1 ? 'day' : 'days'}`
  const percent = n => n === null ? '—' : `${n}%`

  // This year's records requests, plus any from earlier years that are still open.
  const detailFor = new Map(data.details.map(d => [d.case_id, d]))
  const logCases = data.cases.filter(c => c.is_91a && (calendarDate(c.date_submitted).getFullYear() === year || !c.statuses?.is_closing))
  const search = rtkSearch.trim().toLowerCase()
  const logRows = logCases
    .map(c => ({ ...c, topic: detailFor.get(c.id)?.request_topic }))
    .filter(c => {
      if (rtkStatusFilter === 'open' && c.statuses?.is_closing) return false
      if (rtkStatusFilter === 'closed' && !c.statuses?.is_closing) return false
      return !search || [c.case_number, c.requestor_id, c.topic, c.description].some(v => (v || '').toLowerCase().includes(search))
    })
    .sort((a, b) => new Date(b.date_submitted) - new Date(a.date_submitted))

  const control = { padding: '8px 12px', fontSize: '14px', border: '1px solid #d1d5db', borderRadius: '6px', outline: 'none', backgroundColor: '#ffffff' }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f0f4f8', fontFamily: "'Segoe UI', Arial, sans-serif" }}>

      <div style={{ backgroundColor: '#1a56a0', padding: '28px 32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '700', color: '#e8eef6', margin: '0 0 6px 0' }}>📊 City of Franklin — {year} Service Request Analytics</h1>
        <p style={{ fontSize: '15px', color: '#c3d4ec', margin: 0 }}>
          January 1 to {today.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}, compared with {year - 1}
        </p>
      </div>

      <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>

        {ANNUAL_REPORTS[year - 1] && (
          <div style={{ textAlign: 'right', marginBottom: '16px' }}>
            <a href={ANNUAL_REPORTS[year - 1]} download style={{ ...control, display: 'inline-block', color: '#1a56a0', borderColor: '#1a56a0', fontWeight: '600', textDecoration: 'none' }}>
              ⬇ Download the {year - 1} annual report (PDF)
            </a>
          </div>
        )}

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '24px' }}>
          <ScoreCard value={current.received} label={`Requests received in ${year}`}
            lines={[`Same dates in ${year - 1}: ${sameDates.received}`, `All of ${year - 1}: ${lastYear.received}`]} />
          <ScoreCard value={open.length} label="Open right now"
            lines={[`From ${year}: ${open.length - openFromEarlier}`, `Carried over from earlier: ${openFromEarlier}`]} />
          <ScoreCard value={days(current.medianDays)} label="Typical time to close"
            lines={[`All of ${year - 1}: ${days(lastYear.medianDays)}`, 'Middle value of closed requests']} />
        </div>

        <SectionCard title="Requests received by month">
          <MonthlyChart current={current.months} previous={lastYear.months} year={year} />
        </SectionCard>

        <SectionCard title="By department" note="A request can be assigned to more than one department.">
          <CompareTable first="Department" year={year} rows={compareRows(current.byDepartment, sameDates.byDepartment, lastYear.byDepartment)} />
        </SectionCard>

        <SectionCard title="Most common issue types">
          <CompareTable first="Issue type" year={year} rows={compareRows(current.byType, sameDates.byType, lastYear.byType, 8, 'All other types')} />
        </SectionCard>

        <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a56a0', margin: '32px 0 16px' }}>⚖️ Right-to-Know Requests (RSA 91-A)</h2>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '24px' }}>
          <ScoreCard value={current.rtk} label={`Requests in ${year}`}
            lines={[`Same dates in ${year - 1}: ${sameDates.rtk}`, `All of ${year - 1}: ${lastYear.rtk}`]} />
          <ScoreCard value={percent(current.onTimeRate)} label="Acknowledged within 5 business days"
            lines={[`All of ${year - 1}: ${percent(lastYear.onTimeRate)}`, `Of requests with a date recorded (${current.acknowledged} in ${year})`]} />
        </div>

        <SectionCard title="Requests by topic">
          <CompareTable first="Topic" year={year} rows={compareRows(current.byTopic, sameDates.byTopic, lastYear.byTopic, 6, 'All other topics')} />
        </SectionCard>

        <SectionCard title="Public Right-to-Know request log" note={`Requests filed in ${year}, plus earlier ones still open. Requestors are shown by ID number only.`}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <input type="text" placeholder="Search by case #, RID, topic..." value={rtkSearch} onChange={e => setRtkSearch(e.target.value)} style={{ ...control, width: '240px' }} />
            <select value={rtkStatusFilter} onChange={e => setRtkStatusFilter(e.target.value)} style={control}>
              <option value="all">All Statuses</option>
              <option value="open">Open Only</option>
              <option value="closed">Closed Only</option>
            </select>
          </div>
          <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
              <thead>
                <tr>
                  {['Case #', 'Date', 'Requestor ID', 'Topic', 'Request', 'Status'].map(h => (
                    <th key={h} style={{ ...th, textAlign: 'left', position: 'sticky', top: 0, backgroundColor: '#ffffff' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logRows.length === 0 ? (
                  <tr><td colSpan={6} style={{ ...td, textAlign: 'center', padding: '32px', color: '#6b7280', fontStyle: 'italic' }}>No requests found.</td></tr>
                ) : logRows.map(c => (
                  <tr key={c.id}>
                    <td style={{ ...td, textAlign: 'left', fontWeight: '700', color: '#1a56a0', whiteSpace: 'nowrap' }}>{c.case_number}</td>
                    <td style={{ ...td, textAlign: 'left', whiteSpace: 'nowrap' }}>{formatDate(c.date_submitted)}</td>
                    <td style={{ ...td, textAlign: 'left' }}>{c.requestor_id || '—'}</td>
                    <td style={{ ...td, textAlign: 'left' }}>{c.topic || '—'}</td>
                    <td style={{ ...td, textAlign: 'left' }}>
                      <div style={{ maxHeight: '60px', overflowY: 'auto', lineHeight: '1.5' }}>{c.description || '—'}</div>
                    </td>
                    <td style={{ ...td, textAlign: 'left' }}><span style={getStatusStyle(c.statuses?.name)}>{c.statuses?.name || '—'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '10px' }}>Showing {logRows.length} of {logCases.length} requests.</div>
        </SectionCard>

        <div style={{ textAlign: 'center', fontSize: '13px', color: '#6b7280', paddingBottom: '24px' }}>
          Data updated in real time.
        </div>
      </div>
    </div>
  )
}

export default PublicAnalytics
