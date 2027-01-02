function ArchiveTabs({ tab, onChange, currentLabel, currentCount, archiveCount }) {
  const button = (key, label) => (
    <button
      type="button"
      aria-pressed={tab === key}
      onClick={() => onChange(key)}
      style={{
        padding: '9px 18px',
        fontSize: '13px',
        fontWeight: '700',
        borderRadius: '6px',
        border: '1px solid #1a56a0',
        backgroundColor: tab === key ? '#1a56a0' : '#ffffff',
        color: tab === key ? '#ffffff' : '#1a56a0',
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  )

  return (
    <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
      {button('current', `${currentLabel} (${currentCount})`)}
      {button('archive', `Archive (${archiveCount})`)}
    </div>
  )
}

export default ArchiveTabs
