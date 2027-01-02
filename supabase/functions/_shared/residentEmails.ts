// Wording of the status emails sent to residents.

const SITE = 'https://franklin-service-requests-39a5.vercel.app'

const RESOLVED = {
  subject: 'Your Service Request Has Been Resolved',
  intro: 'Good news! Your service request has been resolved.',
  label: 'Resolved',
  good: true,
}

// "Your request is closed" wording, which depends on how it was closed.
const OUTCOMES: Record<string, typeof RESOLVED> = {
  'Completed': {
    subject: 'Your Service Request Has Been Completed',
    intro: 'Good news! The work on your service request has been completed.',
    label: 'Completed',
    good: true,
  },
  'Not Municipally Maintained': {
    subject: 'Update on Your Service Request',
    intro: 'Your request has been closed because the location or item you reported is not maintained by the City.',
    label: 'Not Municipally Maintained',
    good: false,
  },
  'Lacks Resources to Resolve': {
    subject: 'Update on Your Service Request',
    intro: 'Your request has been closed because the City does not currently have the resources to resolve it.',
    label: 'Lacks Resources to Resolve',
    good: false,
  },
  'Unfounded': {
    subject: 'Update on Your Service Request',
    intro: 'Your request has been closed because the reported issue could not be confirmed.',
    label: 'Unfounded',
    good: false,
  },
}

const AMBER = { background: '#fef3c7', border: '#fcd34d', text: '#92400e' }
const GREEN = { background: '#d1fae5', border: '#6ee7b7', text: '#065f46' }

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function caseClosedEmail(outcome?: string) {
  const wording = (outcome && OUTCOMES[outcome]) || RESOLVED
  return { ...wording, colors: wording.good ? GREEN : AMBER }
}

// This function can be called from the public site, so the answer may only go to a City address.
export const isCityEmail = (value?: string) => /^[^\s@<>",;?&]+@(franklinnh\.gov|franklin\.lib\.nh\.us)$/i.test(value || '')

// Sent while the case is still open, when staff need something from the resident.
export function moreInfoEmail({ caseNumber, location, question, replyEmail }: { caseNumber: string, location?: string, question: string, replyEmail?: string }) {
  const contact = isCityEmail(replyEmail) ? replyEmail as string : 'cmoffice@franklinnh.gov'
  const number = escapeHtml(String(caseNumber))
  return {
    replyTo: contact,
    subject: `More Information Needed for Your Service Request — Case #${caseNumber}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1a56a0; padding: 24px 32px;">
          <h1 style="color: #e8eef6; margin: 0; font-size: 20px;">City of Franklin, NH</h1>
          <p style="color: #93afd4; margin: 4px 0 0 0; font-size: 13px;">Service Request Update</p>
        </div>
        <div style="padding: 32px; border: 1px solid #e5e7eb;">
          <p style="font-size: 15px; color: #111827;">We need a little more information to act on your service request. Your case is still open.</p>
          <div style="background-color: ${AMBER.background}; border: 1px solid ${AMBER.border}; border-radius: 6px; padding: 16px; margin: 20px 0; text-align: center;">
            <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: ${AMBER.text}; margin-bottom: 4px;">Case Number</div>
            <div style="font-size: 28px; font-weight: 700; color: ${AMBER.text};">#${number}</div>
          </div>
          <p style="font-size: 14px; color: #374151;"><strong>Location / Subject:</strong> ${location ? escapeHtml(location) : '—'}</p>
          <div style="background-color: #fffbeb; border-left: 3px solid #f59e0b; padding: 12px 16px; font-size: 14px; color: #374151; line-height: 1.6; margin: 16px 0;"><strong>What we need from you:</strong><br />${escapeHtml(question).replace(/\n/g, '<br />')}</div>
          <p style="font-size: 14px; color: #374151; line-height: 1.6;">Reply to this email, or write to <a href="mailto:${escapeHtml(contact)}?subject=${encodeURIComponent(`Case #${caseNumber}`)}" style="color: #1a56a0;">${escapeHtml(contact)}</a>. Please include your case number.</p>
          <div style="margin: 24px 0;">
            <a href="${SITE}/?page=track" style="background-color: #1a56a0; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">View Your Case</a>
          </div>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
          <div style="background-color: #f9fafb; border-left: 3px solid #d1d5db; padding: 12px 16px; font-size: 12px; color: #6b7280; line-height: 1.6;">
            Replies to this email go to ${escapeHtml(contact)}.
          </div>
        </div>
        <div style="padding: 16px 32px; text-align: center; font-size: 11px; color: #9ca3af;">
          City of Franklin, New Hampshire &nbsp;|&nbsp; Service Request System
        </div>
      </div>
    `,
  }
}
