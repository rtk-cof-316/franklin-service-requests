// "Follow-up Due" cell for the Admin and Department dashboard case tables.
//
// Follow-up dates are per department (case_departments.followup_due_date, a plain `date`).
// Build a LOCAL date from the YYYY-MM-DD part: new Date('2026-12-14') would be midnight UTC,
// which displays as the day before in Eastern time. `dept` (admin table only) names whose
// date it is, since a case can carry several departments' dates.
function localDueDate(dateStr) {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

function FollowupDueCell({ dateStr, isOpen, dept = null }) {
  if (!dateStr) return <span style={{ color: '#9ca3af' }}>—</span>

  const due = localDueDate(dateStr)
  const label = due.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  if (!isOpen) return <span style={{ color: '#6b7280' }}>{label}</span>

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const daysLeft = Math.round((due - today) / (1000 * 60 * 60 * 24))

  let note = null
  let color = '#374151'
  if (daysLeft < 0) { note = `${Math.abs(daysLeft)}d overdue`; color = '#991b1b' }
  else if (daysLeft === 0) { note = 'Today'; color = '#991b1b' }
  else if (daysLeft <= 3) { note = daysLeft === 1 ? 'Tomorrow' : `${daysLeft} days`; color = '#92400e' }

  return (
    <span style={{ color, fontWeight: note ? '600' : '400', whiteSpace: 'nowrap' }}>
      {label}
      {(note || dept) && (
        <span style={{ display: 'block', fontSize: '11px' }}>
          {[note, dept].filter(Boolean).join(' · ')}
        </span>
      )}
    </span>
  )
}

export default FollowupDueCell
