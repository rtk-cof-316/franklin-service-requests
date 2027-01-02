// A closed case stays on the main lists this long, so the person who asked can still see
// how it was resolved. After that it is listed in the Archive tab only. Nothing is moved or
// deleted in the database: this only decides which tab a case is listed on.
export const ARCHIVE_AFTER_DAYS = 30

// Supabase returns at most 1000 rows per request, which the case list will pass. makeQuery
// must return a fresh query with a stable order each time.
export async function fetchAllRows(makeQuery) {
  const pageSize = 1000
  const rows = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await makeQuery().range(from, from + pageSize - 1)
    if (error) return { data: null, error }
    rows.push(...data)
    if (data.length < pageSize) return { data: rows, error: null }
  }
}

export function isArchived(c) {
  if (!c.statuses?.is_closing) return false
  if (!c.closed_date) return true // only very old records have no date
  return Date.now() - new Date(c.closed_date).getTime() > ARCHIVE_AFTER_DAYS * 24 * 60 * 60 * 1000
}
