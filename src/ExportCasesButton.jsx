import { useState } from 'react'
import { downloadCaseWorkbook } from './exportCases'

function ExportCasesButton({ cases, departmentName }) {
  const [chosenYear, setChosenYear] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const years = [...new Set(cases.map(c => new Date(c.date_submitted).getFullYear()))].sort((a, b) => b - a)
  if (years.length === 0) return null

  // Early in the year the report people want is usually for the year just ended
  const now = new Date()
  const usual = now.getMonth() < 3 ? now.getFullYear() - 1 : now.getFullYear()
  const year = chosenYear ?? (years.includes(usual) ? usual : years[0])

  async function handleExport() {
    setBusy(true)
    setFailed(false)
    try {
      await downloadCaseWorkbook({ cases, year, departmentName })
    } catch {
      setFailed(true)
    }
    setBusy(false)
  }

  const control = { padding: '8px 12px', fontSize: '13px', borderRadius: '6px', cursor: 'pointer' }

  return (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
      {failed && <span style={{ fontSize: '12px', color: '#991b1b' }}>The export did not work. Refresh the page and try again.</span>}
      <select aria-label="Year to export" value={year} onChange={e => setChosenYear(Number(e.target.value))} style={{ ...control, border: '1px solid #d1d5db', backgroundColor: '#ffffff' }}>
        {years.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
      <button type="button" onClick={handleExport} disabled={busy} style={{ ...control, border: '1px solid #166534', backgroundColor: '#166534', color: '#ffffff', fontWeight: '700' }}>
        {busy ? 'Preparing...' : '📊 Export to Excel'}
      </button>
    </div>
  )
}

export default ExportCasesButton
