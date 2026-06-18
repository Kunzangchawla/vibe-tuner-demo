import { useState } from 'react'
import type { Vibe } from '../lib/vibe'
import { lerp } from '../lib/vibe'

// A vibe-derived gradient so a card always looks intentional even if the
// remote photo fails to load.
export function vibeGradient(vibe: Vibe): string {
  // hue: day-cool (205) → golden (35) → night-magenta (290)
  const hue =
    vibe.light < 0.6
      ? lerp(205, 38, vibe.light / 0.6)
      : lerp(38, 290, (vibe.light - 0.6) / 0.4)
  const sat = Math.round(lerp(35, 75, vibe.polish))
  const top = `hsl(${Math.round(hue)}, ${sat}%, ${Math.round(lerp(62, 30, vibe.light))}%)`
  const bottom = `hsl(${Math.round((hue + 25) % 360)}, ${sat}%, ${Math.round(
    lerp(28, 10, vibe.light),
  )}%)`
  return `linear-gradient(160deg, ${top}, ${bottom})`
}

export function HotelImage({
  src,
  alt,
  vibe,
  className,
}: {
  src: string
  alt: string
  vibe: Vibe
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const gradient = vibeGradient(vibe)

  return (
    <div
      className={className}
      style={{ background: gradient, position: 'absolute', inset: 0 }}
    >
      {!failed && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      )}
    </div>
  )
}
