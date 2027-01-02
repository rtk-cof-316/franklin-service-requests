// Calculations shared by City Analytics and the yearly report, so both count the same way.
import { isFinishedWork } from './statusRules.js'

// Dates typed in by hand are stored as midnight UTC. Read those as that calendar day, so they
// do not fall on the day (or year) before in Eastern time.
export function calendarDate(value) {
  if (!value) return null
  const d = new Date(value)
  const dateOnly = d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0
  return dateOnly
    ? new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
    : new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

// Weekdays after `from`, up to and including `to`. Holidays are not excluded.
function businessDays(from, to) {
  const day = new Date(from)
  let count = 0
  while (day < to) {
    day.setDate(day.getDate() + 1)
    if (day.getDay() !== 0 && day.getDay() !== 6) count++
  }
  return count
}

function median(numbers) {
  if (numbers.length === 0) return null
  const sorted = [...numbers].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return Math.round(sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2)
}

const tally = (counts, name) => { if (name) counts[name] = (counts[name] || 0) + 1 }

// Figures for requests received in `year`. With `through`, only January 1 up to that month
// and day, which is how a year in progress is compared with the one before.
export function yearStats({ cases, assignments, details }, year, through) {
  const list = cases.filter(c => {
    const d = calendarDate(c.date_submitted)
    if (!d || d.getFullYear() !== year) return false
    return !through || d.getMonth() < through.getMonth() || (d.getMonth() === through.getMonth() && d.getDate() <= through.getDate())
  })
  const ids = new Set(list.map(c => c.id))
  const detailFor = new Map(details.map(d => [d.case_id, d]))

  const closed = list.filter(c => c.statuses?.is_closing)
  const daysToClose = closed
    .filter(c => c.closed_date)
    .map(c => Math.round((calendarDate(c.closed_date) - calendarDate(c.date_submitted)) / 86400000))
    .filter(n => n >= 0)

  const rtk = list.filter(c => c.is_91a)
  const acknowledged = rtk.filter(c => detailFor.get(c.id)?.acknowledged_date)
  const onTime = acknowledged.filter(c => businessDays(calendarDate(c.date_submitted), calendarDate(detailFor.get(c.id).acknowledged_date)) <= 5)

  const months = Array(12).fill(0)
  const byDepartment = {}, byType = {}, byTopic = {}, outcomes = {}
  list.forEach(c => {
    months[calendarDate(c.date_submitted).getMonth()]++
    tally(byType, c.issue_types?.name || 'Not categorized')
    const status = c.statuses?.name
    tally(outcomes, !c.statuses?.is_closing ? 'Still open' : isFinishedWork(status) ? 'Completed or closed' : status)
  })
  assignments.forEach(a => { if (ids.has(a.case_id)) tally(byDepartment, a.departments?.name) })
  rtk.forEach(c => tally(byTopic, detailFor.get(c.id)?.request_topic))

  return {
    received: list.length,
    closed: closed.length,
    medianDays: median(daysToClose),
    rtk: rtk.length,
    acknowledged: acknowledged.length,
    onTimeRate: acknowledged.length ? Math.round((onTime.length / acknowledged.length) * 100) : null,
    months, byDepartment, byType, byTopic, outcomes,
  }
}

// Table rows for a breakdown, largest first by the comparison year. Anything past `limit`
// is added together in one last row.
export function compareRows(current, sameDates, fullYear, limit = Infinity, restLabel = 'All others') {
  const names = [...new Set([...Object.keys(current), ...Object.keys(fullYear)])]
  const rows = names
    .map(name => ({ name, current: current[name] || 0, sameDates: sameDates[name] || 0, fullYear: fullYear[name] || 0 }))
    .sort((a, b) => b.fullYear - a.fullYear || b.current - a.current || a.name.localeCompare(b.name))
  if (rows.length <= limit + 1) return rows
  const rest = rows.slice(limit).reduce((sum, r) => ({
    name: restLabel, current: sum.current + r.current, sameDates: sum.sameDates + r.sameDates, fullYear: sum.fullYear + r.fullYear,
  }), { current: 0, sameDates: 0, fullYear: 0 })
  return [...rows.slice(0, limit), rest]
}
