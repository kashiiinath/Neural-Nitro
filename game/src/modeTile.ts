import './modeTile.css'

const icons = [
  'M3 21V9l9-6 9 6v12H3ZM7 21V11h10v10M7 15h10M7 18h10',
  'M4 20V10h4v10M10 20V4h4v16M16 20V7h4v13M2 20h20',
  'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z',
]
const notes = [
  '40-car grid',
  'Six-round series',
  'Escape pursuit',
  'Central Patna',
]
export function modeTile(button: HTMLButtonElement, i: number, label: string) {
  const drive = i < 4
  button.className = drive ? 'drive-tile' : 'tool-tile'
  const art = drive
    ? '<div class="mode-photo"><span>0' + (i + 1) + '</span></div>'
    : '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
      icons[i - 4] +
      '"/></svg>'
  button.innerHTML =
    art +
    '<div class="mode-name"><b>' +
    label +
    '</b>' +
    (drive ? '<em>' + notes[i] + '</em>' : '') +
    '</div><i aria-hidden="true"></i>'
}

// Keep the direction keys aligned with the visible rows at both breakpoints.
export function moveMode(index: number, x: number, y: number) {
  if (x) return (index + x + 7) % 7
  const rows = matchMedia('(max-aspect-ratio: 1/1)').matches
    ? [
        [0, 1],
        [2, 3],
        [4, 5, 6],
      ]
    : [
        [0, 1, 2, 3],
        [4, 5, 6],
      ]
  const at = rows.findIndex((row) => row.includes(index))
  const row = rows[at],
    next = rows[(at + y + rows.length) % rows.length]
  return next[
    Math.floor(((row.indexOf(index) + 0.5) * next.length) / row.length)
  ]
}
