// Builds the department "Export to Excel" workbook. Written directly as .xlsx parts because
// the xlsx package cannot write dropdowns. Submitter details are deliberately not included.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SPARE_CATEGORY_ROWS = 8

// Positions in the cellXfs list in STYLES below
const S = { header: 1, date: 2, wrap: 3, title: 4, bold: 5, input: 6, note: 7 }

const STYLES = `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="5">
<font><sz val="10"/><name val="Arial"/></font>
<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
<font><b/><sz val="14"/><name val="Arial"/></font>
<font><b/><sz val="10"/><name val="Arial"/></font>
<font><i/><sz val="9"/><color rgb="FF6B7280"/><name val="Arial"/></font>
</fonts>
<fills count="4">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF1A56A0"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`

function escapeXml(value) {
  return String(value)
    // Characters XML cannot hold at all; one pasted into a description would corrupt the file
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const colName = i => String.fromCharCode(65 + i)

// Text is written as an inline string, so text typed by the public can never run as a formula.
function cell(ref, value, style = 0) {
  const s = style ? ` s="${style}"` : ''
  if (value === null || value === undefined || value === '') return style ? `<c r="${ref}"${s}/>` : ''
  if (typeof value === 'number') return `<c r="${ref}"${s}><v>${value}</v></c>`
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value).slice(0, 32000))}</t></is></c>`
}

// A formula with its current result, so the numbers show even before Excel recalculates.
function formula(ref, text, result, style = 0) {
  const s = style ? ` s="${style}"` : ''
  const isText = typeof result === 'string'
  return `<c r="${ref}"${s}${isText ? ' t="str"' : ''}><f>${escapeXml(text)}</f><v>${escapeXml(result)}</v></c>`
}

const row = (n, cells) => `<row r="${n}">${cells.join('')}</row>`

function excelDate(value) {
  if (!value) return null
  const d = new Date(value)
  return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000
}

function sheetXml({ widths, rows, freeze, filter, validation, fitWide }) {
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')
  const pane = freeze
    ? '<pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/><selection pane="bottomRight"/>'
    : ''
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
${fitWide ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : ''}
<sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="13.2"/>
<cols>${cols}</cols>
<sheetData>${rows.join('')}</sheetData>
${filter ? `<autoFilter ref="${filter}"/>` : ''}
${validation ? `<dataValidations count="1"><dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="${validation.range}"><formula1>${validation.list}</formula1></dataValidation></dataValidations>` : ''}
<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>
<pageSetup orientation="landscape"${fitWide ? ' fitToWidth="1" fitToHeight="0"' : ''}/>
</worksheet>`
}

export function casesForYear(cases, year) {
  return cases
    .filter(c => new Date(c.date_submitted).getFullYear() === year)
    .sort((a, b) => new Date(a.date_submitted) - new Date(b.date_submitted))
}

// Returns { path inside the .xlsx: XML text }
export function workbookParts({ cases, year, departmentName, exportedAt = new Date() }) {
  const list = casesForYear(cases, year).map(c => {
    const submitted = new Date(c.date_submitted)
    const end = c.closed_date ? new Date(c.closed_date) : exportedAt
    const issueType = c.issue_types?.name || 'No issue type'
    return {
      ...c,
      issueType,
      month: MONTHS[submitted.getMonth()],
      status: c.dept_status || 'No status',
      daysOpen: Math.max(0, Math.round((excelDate(end) - excelDate(submitted)))),
    }
  })
  const last = list.length + 1

  // ── Cases tab ──
  const headings = ['Case #', 'Submitted', 'Month', 'Closed', 'Days Open', 'Issue Type', 'Category', 'Location / Subject', 'Description', 'Status', '91-A']
  const caseRows = [row(1, headings.map((h, i) => cell(`${colName(i)}1`, h, S.header)))]
  list.forEach((c, i) => {
    const n = i + 2
    const values = [
      [c.case_number, S.wrap], [excelDate(c.date_submitted), S.date], [c.month, 0], [excelDate(c.closed_date), S.date],
      [c.daysOpen, 0], [c.issueType, S.wrap], [c.issueType, S.input], [c.location, S.wrap], [c.description, S.wrap],
      [c.status, S.wrap], [c.is_91a ? 'Yes' : '', 0],
    ]
    caseRows.push(row(n, values.map(([v, s], col) => cell(`${colName(col)}${n}`, v, s))))
  })

  // ── Summary tab ──
  const counts = new Map()
  list.forEach(c => counts.set(c.issueType, (counts.get(c.issueType) || 0) + 1))
  const categories = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b))

  const firstCategory = 5
  const lastCategory = firstCategory + categories.length + SPARE_CATEGORY_ROWS - 1
  const totalRow = lastCategory + 1
  const range = col => `Cases!$${col}$2:$${col}$${last}`

  const summary = [
    row(1, [cell('A1', `${departmentName}: ${year} service requests`, S.title)]),
    row(2, [cell('A2', `Exported ${exportedAt.toLocaleDateString('en-US')}. Change a case's Category on the Cases tab and these counts update.`, S.note)]),
    row(3, [cell('A3', 'To add your own category, type its name in a yellow cell below, then pick it on the Cases tab.', S.note)]),
    row(4, ['Category', ...MONTHS, 'Total'].map((h, i) => cell(`${colName(i)}4`, h, S.header))),
  ]
  for (let n = firstCategory; n <= lastCategory; n++) {
    const name = categories[n - firstCategory]
    const cells = [cell(`A${n}`, name, S.input)]
    MONTHS.forEach((month, i) => {
      const col = colName(i + 1)
      const result = name ? list.filter(c => c.issueType === name && c.month === month).length : ''
      cells.push(formula(`${col}${n}`, `IF($A${n}="","",COUNTIFS(${range('G')},$A${n},${range('C')},${col}$4))`, result))
    })
    cells.push(formula(`N${n}`, `IF($A${n}="","",SUM(B${n}:M${n}))`, name ? counts.get(name) : '', S.bold))
    summary.push(row(n, cells))
  }
  const totals = [cell(`A${totalRow}`, 'Total', S.bold)]
  MONTHS.forEach((month, i) => {
    const col = colName(i + 1)
    totals.push(formula(`${col}${totalRow}`, `SUM(${col}${firstCategory}:${col}${lastCategory})`, list.filter(c => c.month === month).length, S.bold))
  })
  totals.push(formula(`N${totalRow}`, `SUM(N${firstCategory}:N${lastCategory})`, list.length, S.bold))
  summary.push(row(totalRow, totals))

  const missedRow = totalRow + 1
  summary.push(row(missedRow, [
    cell(`A${missedRow}`, 'Not counted (category not listed above)'),
    formula(`N${missedRow}`, `COUNTA(${range('A')})-N${totalRow}`, 0),
  ]))

  const statusHead = missedRow + 2
  summary.push(row(statusHead, [cell(`A${statusHead}`, 'Status', S.header), cell(`B${statusHead}`, 'Cases', S.header)]))
  const statuses = [...new Set(list.map(c => c.status))].sort()
  statuses.forEach((status, i) => {
    const n = statusHead + 1 + i
    summary.push(row(n, [
      cell(`A${n}`, status),
      formula(`B${n}`, `COUNTIF(${range('J')},$A${n})`, list.filter(c => c.status === status).length),
    ]))
  })

  const ns = 'http://schemas.openxmlformats.org'
  return {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="${ns}/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${ns}/package/2006/relationships">
<Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships">
<sheets><sheet name="Summary" sheetId="1" r:id="rId1"/><sheet name="Cases" sheetId="2" r:id="rId2"/></sheets>
<calcPr fullCalcOnLoad="1"/>
</workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${ns}/package/2006/relationships">
<Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
<Relationship Id="rId3" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
    'xl/styles.xml': STYLES,
    'xl/worksheets/sheet1.xml': sheetXml({ widths: [40, ...MONTHS.map(() => 6), 8], rows: summary, fitWide: true }),
    'xl/worksheets/sheet2.xml': sheetXml({
      widths: [9, 11, 7, 11, 9, 24, 28, 28, 60, 18, 6],
      rows: caseRows,
      freeze: true,
      filter: `A1:K${last}`,
      validation: { range: `G2:G${last}`, list: `Summary!$A$${firstCategory}:$A$${lastCategory}` },
      fitWide: true,
    }),
  }
}

export async function downloadCaseWorkbook({ cases, year, departmentName }) {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  for (const [path, xml] of Object.entries(workbookParts({ cases, year, departmentName }))) zip.file(path, xml)
  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${departmentName} cases ${year}`.replace(/[\\/:*?"<>|]/g, '-') + '.xlsx'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
