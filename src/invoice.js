// City of Franklin charges for Right-to-Know (RSA 91-A) copies. Staff time is never charged,
// and inspecting records in person is free.
export const FIRST_PAGE = 1
export const EXTRA_PAGE = 0.25
export const CITY_USB = 10

export function invoiceLines({ print_pages, usb_drives, delivery_method }) {
  const pages = print_pages || 0
  const drives = usb_drives || 0
  const lines = []
  if (pages > 0) lines.push({ label: 'Printed page, black and white (first page)', qty: 1, rate: FIRST_PAGE })
  if (pages > 1) lines.push({ label: 'Additional printed pages, black and white', qty: pages - 1, rate: EXTRA_PAGE })
  if (drives > 0) lines.push({ label: 'City-provided USB drive', qty: drives, rate: CITY_USB })
  if (delivery_method === 'Self USB') lines.push({ label: 'Files copied to a new, unopened USB drive provided by the requestor', qty: 1, rate: 0 })
  return lines
}

export function invoiceTotal(details) {
  return invoiceLines(details).reduce((sum, line) => sum + line.qty * line.rate, 0)
}
