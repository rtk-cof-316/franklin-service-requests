// "What's new" announcements shown once to staff, in a pop-up after login.
//
// To announce a new change: add an entry at the TOP of this list with a new, never-reused
// `key`. Everyone in `audience` who hasn't acknowledged that key sees it on their next visit;
// clicking "Got it" records it in system_update_acks so it never shows for them again.
// Never change or reuse an existing key (that would hide it from people who haven't seen it,
// or re-show it to everyone who already has).
//
// audience: user_profiles.role values ('department', 'admin').
// items[].text supports **bold**.

export const SYSTEM_UPDATES = [
  {
    key: '2027-01-update',
    audience: ['department', 'admin'],
    date: 'January 2027',
    title: "What's new in the Service Request System",
    intro: 'A few changes, several of them based on your feedback:',
    items: [
      {
        heading: 'Choose your own statuses',
        text: 'Your department dashboard now asks which statuses you use, so your dropdown only shows those. Change them anytime with **Choose statuses**.',
      },
      {
        heading: 'New statuses',
        text: '**In Review** and **On Hold** keep a case open. **Completed** and **Not Municipally Maintained** close your side.',
      },
      {
        heading: 'More Info Needed',
        text: 'Write your question and the email address for the answer. The resident is sent both, and the case **stays open**. While you wait, set a **Follow-up Due Date** to pause reminders.',
      },
      {
        heading: 'Archive tab',
        text: 'Cases closed more than 30 days ago are now under the **Archive** tab, on your dashboard and on Check Status. For details on an archived case, email cmoffice@franklinnh.gov.',
      },
      {
        heading: 'Export to Excel',
        text: 'Pick a year and download your department\'s cases, including archived ones, and sort them into your own categories in Excel. Descriptions are in residents\' own words, so check them before sharing.',
      },
    ],
  },
  {
    key: '2026-12-department-update',
    audience: ['department', 'admin'],
    date: 'December 2026',
    title: "What's new in the Service Request System",
    intro: 'A few changes, several of them based on your feedback:',
    items: [
      {
        heading: 'Your own follow-up date',
        text: 'Waiting on a deadline? Set a **Follow-up Due Date** in **My Department Status**. Your reminder emails and the "Needs Update" flag pause until that date. Each department now has its own date: yours never affects another department, and theirs never affect you. It clears automatically when you close your side. Admins can set any department\'s date under **Assigned Departments** on the case.',
      },
      {
        heading: 'No more "still waiting" updates',
        text: 'The 7-day "Needs Update" banner now respects your follow-up date, so you don\'t need to post filler public updates while you wait.',
      },
      {
        heading: 'New Follow-up Due column',
        text: 'The case list on your dashboard now shows each case\'s follow-up date (admins see the soonest one and which department it belongs to). It turns **amber** when the date is 1 to 3 days away and **red** when it\'s due today or overdue.',
      },
      {
        heading: 'More departments to refer to',
        text: '**Police/Prosecutor, Finance, Parks & Rec, Library, Welfare,** and **City Clerks & Tax Collector** now use the system, so you can refer cases to them.',
      },
      {
        heading: 'Questions or ideas?',
        text: 'Use **Report an Issue / Request a Feature** in Staff Tools.',
      },
    ],
  },
]
