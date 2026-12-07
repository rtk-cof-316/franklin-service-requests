// Turns a department name written in case_audit_log text into a department id, as of the time
// the entry was written. Departments get renamed, and a name can move to a different
// department ("City Manager" meant the Office until 2026-11-08), so a former name wins for any
// entry written before that name was retired. Former names live in department_former_names,
// filled automatically by a database trigger on rename.
// Keep in step with src/departmentNames.js (same rule, used by the Escalated Cases Report).

export type FormerName = { department_id: number; former_name: string; used_until: string }

export function departmentResolver(departments: { id: number; name: string }[], formerNames: FormerName[]) {
  const current = new Map(departments.map(d => [d.name.toLowerCase(), d.id]))
  const former = [...formerNames].sort((a, b) => Date.parse(a.used_until) - Date.parse(b.used_until))
  return (name: string, writtenAt: string): number | undefined => {
    const key = name.trim().toLowerCase()
    const at = Date.parse(writtenAt)
    const match = former.find(f => f.former_name.toLowerCase() === key && at < Date.parse(f.used_until))
    return match ? match.department_id : current.get(key)
  }
}
