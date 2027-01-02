import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { invoiceLines, invoiceTotal } from './invoice'

const money = n => `$${Number(n).toFixed(2)}`
// Dates entered by hand are stored as midnight UTC. Read those as that calendar day, so they
// do not print a day early in Eastern time.
function formatDate(value) {
  const date = new Date(value)
  const dateOnly = date.getUTCHours() === 0 && date.getUTCMinutes() === 0 && date.getUTCSeconds() === 0
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', ...(dateOnly && { timeZone: 'UTC' }) })
}

const s = {
  copy: { fontFamily: 'Arial, sans-serif', color: '#111827', maxWidth: '760px', margin: '0 auto', padding: '28px', textAlign: 'left', fontSize: '13px', lineHeight: 1.5 },
  title: { fontSize: '20px', fontWeight: '700', color: '#1a56a0' },
  label: { fontSize: '11px', fontWeight: '700', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.5px' },
  table: { width: '100%', borderCollapse: 'collapse', margin: '16px 0' },
  th: { padding: '7px 8px', textAlign: 'left', borderBottom: '2px solid #111827', fontSize: '11px', textTransform: 'uppercase' },
  td: { padding: '7px 8px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' },
  num: { textAlign: 'right', whiteSpace: 'nowrap' },
  fill: { display: 'flex', gap: '24px', marginTop: '18px' },
  blank: { flex: 1, borderBottom: '1px solid #111827', paddingTop: '14px' },
}

function PrintInvoice({ caseId, onClose }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: caseData }, { data: details }] = await Promise.all([
        supabase.from('cases').select('case_number, date_submitted, location, submitter_name, submitter_email, requestor_id').eq('id', caseId).single(),
        supabase.from('details_91a').select('*').eq('case_id', caseId).single(),
      ])
      setData(caseData && details ? { caseData, details } : null)
      setLoading(false)
    }
    load()
  }, [caseId])

  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>Loading invoice...</div>
  if (!data) return (
    <div style={{ padding: '60px', textAlign: 'center', color: '#6b7280' }}>
      The invoice could not be loaded. <button onClick={onClose}>← Back to Case</button>
    </div>
  )

  const { caseData, details } = data
  const lines = invoiceLines(details)
  const total = invoiceTotal(details)
  const paid = parseFloat(details.fees_collected) || 0

  const copy = name => (
    <div style={s.copy} className="invoice-copy">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
        <div>
          <div style={s.title}>City of Franklin, New Hampshire</div>
          <div>City Manager's Office</div>
          <div>316 Central Street, Franklin, NH 03235</div>
          <div>(603) 934-3900 x 250 · cmoffice@franklinnh.gov</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={s.title}>INVOICE</div>
          <div style={s.label}>{name}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', marginTop: '20px' }}>
        <div>
          <div style={s.label}>Requestor</div>
          <div>{caseData.submitter_name || 'Name not provided'}</div>
          {caseData.submitter_email && <div>{caseData.submitter_email}</div>}
          {caseData.requestor_id && <div>Requestor ID {caseData.requestor_id}</div>}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div><strong>Case #{caseData.case_number}</strong></div>
          <div>Requested {formatDate(caseData.date_submitted)}</div>
          <div>Invoice date {formatDate(new Date())}</div>
        </div>
      </div>

      <div style={{ marginTop: '14px' }}>
        <div style={s.label}>Right-to-Know request</div>
        <div>{caseData.location}</div>
      </div>

      <table style={s.table}>
        <thead>
          <tr>
            <th style={s.th}>Description</th>
            <th style={{ ...s.th, ...s.num }}>Qty</th>
            <th style={{ ...s.th, ...s.num }}>Rate</th>
            <th style={{ ...s.th, ...s.num }}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(line => (
            <tr key={line.label}>
              <td style={s.td}>{line.label}</td>
              <td style={{ ...s.td, ...s.num }}>{line.qty}</td>
              <td style={{ ...s.td, ...s.num }}>{line.rate ? money(line.rate) : 'No charge'}</td>
              <td style={{ ...s.td, ...s.num }}>{money(line.qty * line.rate)}</td>
            </tr>
          ))}
          <tr>
            <td colSpan={3} style={{ ...s.td, ...s.num, fontWeight: '700' }}>Total</td>
            <td style={{ ...s.td, ...s.num, fontWeight: '700' }}>{money(total)}</td>
          </tr>
          {paid > 0 && (
            <>
              <tr>
                <td colSpan={3} style={{ ...s.td, ...s.num }}>Received</td>
                <td style={{ ...s.td, ...s.num }}>{money(paid)}</td>
              </tr>
              <tr>
                <td colSpan={3} style={{ ...s.td, ...s.num, fontWeight: '700' }}>Balance due</td>
                <td style={{ ...s.td, ...s.num, fontWeight: '700' }}>{money(Math.max(total - paid, 0))}</td>
              </tr>
            </>
          )}
        </tbody>
      </table>

      <p><strong>Payment:</strong> cash or check, by appointment only, with the City Manager's Office. Make checks payable to <strong>City of Franklin NH</strong>.</p>
      <p>There is no charge to come in and inspect available responsive records. Charges are for copies provided under the New Hampshire Right-to-Know Law (RSA 91-A:4). No staff time is charged.</p>

      <div style={s.fill}>
        <div style={s.blank}>Amount received</div>
        <div style={s.blank}>Cash / Check #</div>
      </div>
      <div style={s.fill}>
        <div style={s.blank}>Date received</div>
        <div style={s.blank}>Received by</div>
      </div>
    </div>
  )

  return (
    <div>
      <div style={{ textAlign: 'center', padding: '16px', backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }} className="no-print">
        <button onClick={() => window.print()} style={{ padding: '8px 20px', backgroundColor: '#1a56a0', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', marginRight: '10px' }}>
          🖨️ Print / Save as PDF
        </button>
        <button onClick={onClose} style={{ padding: '8px 20px', backgroundColor: '#ffffff', color: '#374151', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}>
          ← Back to Case
        </button>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { margin: 0; }
          .invoice-copy + .invoice-copy { break-before: page; }
        }
        @media screen {
          .invoice-copy + .invoice-copy { border-top: 2px dashed #d1d5db; }
        }
      `}</style>

      {copy('Requestor copy')}
      {copy('Office copy')}
    </div>
  )
}

export default PrintInvoice
