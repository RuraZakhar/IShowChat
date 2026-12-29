const clock = new Intl.DateTimeFormat('uk-UA', {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function messageTime(value?: string) {
  if (!value) return null
  // SQL datetime2 stores UTC but the history API may omit the zone suffix.
  const zoned = /(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? value : value + 'Z'
  const date = new Date(zoned)
  if (Number.isNaN(date.getTime())) return null
  return { iso: date.toISOString(), label: clock.format(date), full: date.toLocaleString() }
}
