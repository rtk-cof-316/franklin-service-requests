// "Follow-up Due" cell for the Admin and Department dashboard case tables.
//
// cases.followup_due_date is a timestamptz saved as midnight UTC of the chosen day, so
// formatting it with new Date(...) directly would show the day BEFORE in Eastern time.
// Read only the YYYY-MM-DD part and build a local date from it (same as CaseDetail.jsx,
// which uses .slice(0, 10) for the date input).
function localDueDate(dateStr) {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

function FollowupDueCell({ dateStr, isOpen }) {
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
      {note && <span style={{ display: 'block', fontSize: '11px' }}>{note}</span>}
    </span>
  )
}

export default FollowupDueCell
