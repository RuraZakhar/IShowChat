const colors = ['#258fde', '#8861d9', '#0a9c94', '#e48140', '#d75785', '#4b73d6']

export function Avatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('')
  const hash = Array.from(name).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0)
  return <span aria-hidden="true" className="avatar" style={{ backgroundColor: colors[((hash ^ (hash >>> 8)) >>> 0) % colors.length] }}>{initials.toUpperCase()}</span>
}
