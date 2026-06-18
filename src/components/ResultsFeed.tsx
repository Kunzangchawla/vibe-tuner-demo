import type { Match } from '../services/inventory'
import { HotelCard } from './HotelCard'

export function ResultsFeed({
  matches,
  onBook,
  onRetune,
}: {
  matches: Match[]
  onBook: (hotel: Match) => void
  onRetune: () => void
}) {
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-5">
        <button
          onClick={onRetune}
          className="rounded-full bg-black/40 px-3 py-1.5 text-xs text-mist/80 backdrop-blur-sm"
        >
          ← re-tune
        </button>
        <span className="rounded-full bg-black/40 px-3 py-1.5 text-xs text-mist/80 backdrop-blur-sm">
          your shortlist
        </span>
      </div>

      <div className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-scroll">
        {matches.map((m, i) => (
          <HotelCard
            key={m.id}
            hotel={m}
            index={i}
            total={matches.length}
            onBook={() => onBook(m)}
          />
        ))}

        {/* Finite feed: it ends — no infinite padding. */}
        <section className="flex h-full w-full shrink-0 snap-start flex-col items-center justify-center gap-5 p-8 text-center">
          <p className="font-display text-2xl text-mist">that's your shortlist.</p>
          <p className="max-w-[260px] text-sm text-mist/60">
            {matches.length} places, all matched to your feeling. want a different one?
          </p>
          <button
            onClick={onRetune}
            className="rounded-2xl px-6 py-3 font-display text-lg text-ink"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            re-tune for a different feeling
          </button>
        </section>
      </div>
    </div>
  )
}
