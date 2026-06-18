import { motion, useMotionValue, useTransform } from 'framer-motion'
import type { Match } from '../services/inventory'
import { HotelImage } from './HotelImage'

export function HotelCard({
  hotel,
  index,
  total,
  onBook,
}: {
  hotel: Match
  index: number
  total: number
  onBook: () => void
}) {
  const x = useMotionValue(0)
  // A "book" hint slides in from the right as you drag the card left.
  const hintOpacity = useTransform(x, [-120, -40, 0], [1, 0.4, 0])
  const cardScale = useTransform(x, [-160, 0], [0.96, 1])

  return (
    <section className="relative h-full w-full shrink-0 snap-start snap-always overflow-hidden">
      {/* Reveal behind the card */}
      <div className="absolute inset-0 flex items-center justify-end bg-ink pr-10">
        <motion.div style={{ opacity: hintOpacity }} className="text-right">
          <p className="font-display text-2xl" style={{ color: 'var(--accent)' }}>
            book →
          </p>
          <p className="text-xs text-mist/60">release to open</p>
        </motion.div>
      </div>

      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.7, right: 0 }}
        style={{ x, scale: cardScale }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -110) onBook()
        }}
        className="absolute inset-0"
      >
        <HotelImage src={hotel.image} alt={hotel.name} vibe={hotel.vibe} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30" />

        {/* counter */}
        <div className="absolute right-5 top-6 rounded-full bg-black/40 px-3 py-1 text-xs text-mist/80 backdrop-blur-sm">
          {index + 1} / {total}
        </div>

        <div className="absolute inset-x-0 bottom-0 p-6">
          <p className="text-xs uppercase tracking-widest text-mist/60">
            {hotel.area} · {hotel.city}
          </p>
          <h3 className="mt-1 font-display text-3xl text-mist">{hotel.name}</h3>
          <p className="mt-2 max-w-[300px] text-sm leading-relaxed text-mist/80">
            {hotel.blurb}
          </p>
          <p className="mt-3 text-sm" style={{ color: 'var(--accent)' }}>
            {hotel.why}
          </p>

          <div className="mt-4 flex items-center justify-between">
            <span className="font-display text-xl text-mist">
              {hotel.currency === 'EUR' ? '€' : hotel.currency === 'GBP' ? '£' : '$'}
              {hotel.pricePerNight}
              <span className="text-sm text-mist/50"> / night</span>
            </span>
            <button
              onClick={onBook}
              className="rounded-full px-5 py-2.5 font-display text-base text-ink"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              book →
            </button>
          </div>
          <p className="mt-3 text-center text-[11px] text-mist/40">
            swipe left to book · scroll for the next
          </p>
        </div>
      </motion.div>
    </section>
  )
}
