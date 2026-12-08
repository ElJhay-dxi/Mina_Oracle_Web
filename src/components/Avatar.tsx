import { initials } from '../lib/format'

// Soft coloured circle with initials; the colour is stable per name
const tones = ['#e8f1fd', '#eaf7ee', '#fdf1e6', '#f3ecfd', '#fdecef', '#e9f6f7']
const inks = ['#0b5cad', '#1d7a3e', '#a2560b', '#6b3fb3', '#b42346', '#127277']

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const index = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % tones.length
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.38, background: tones[index], color: inks[index] }}
      aria-hidden
    >
      {initials(name)}
    </span>
  )
}
