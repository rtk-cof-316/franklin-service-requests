// Rules that depend on a status's name, kept in one place.

export const REFERRED_STATUS = 'Referred to Another Department'
export const MORE_INFO_STATUS = 'More Info Needed'

// Closing statuses that tell the resident something different from "resolved",
// whichever department picks them.
export const OUTCOME_STATUSES = ['Completed', 'Not Municipally Maintained']

// A resident is only ever pointed to a City address for their answer
export const isCityEmail = value => /^[^\s@<>",;?&]+@(franklinnh\.gov|franklin\.lib\.nh\.us)$/i.test((value || '').trim())

// True when the status means the problem was actually taken care of
export const isFinishedWork = name => ['resolved', 'closed', 'completed'].includes((name || '').toLowerCase())

// The status the whole case (and so the resident) gets once every department has finished.
// With one department on the case, MSD's outcome or one of the outcome statuses carries
// through; otherwise the case is simply "Closed".
export function finalStatusName(caseDepartments) {
  if (new Set(caseDepartments.map(cd => cd.department_id)).size !== 1) return 'Closed'
  const latest = [...caseDepartments].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]
  const name = latest.statuses?.name
  if (!name || name === REFERRED_STATUS) return 'Closed'
  return OUTCOME_STATUSES.includes(name) || latest.departments?.name === 'MSD' ? name : 'Closed'
}

// What a department user can pick: their department's choices, plus referral and
// whatever the case is on now so it still displays. No saved choice means everything.
export function statusesForDepartment(statuses, chosenIds, currentId) {
  if (!chosenIds?.length) return statuses
  return statuses.filter(s => chosenIds.includes(s.id) || s.name === REFERRED_STATUS || s.id === currentId)
}
