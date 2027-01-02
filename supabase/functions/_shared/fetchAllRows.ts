// Supabase returns at most 1,000 rows per request, so read page by page until none are left.
// Throws on a failed request: working from part of the data would send wrong reminders.
export async function fetchAllRows(url: string, headers: Record<string, string>): Promise<any[]> {
  const rows: any[] = []
  while (true) {
    const separator = url.includes('?') ? '&' : '?'
    const res = await fetch(`${url}${separator}order=id&limit=1000&offset=${rows.length}`, { headers })
    if (!res.ok) throw new Error(`Read failed (${res.status}): ${await res.text()}`)
    const page = await res.json()
    if (page.length === 0) return rows
    rows.push(...page)
  }
}
