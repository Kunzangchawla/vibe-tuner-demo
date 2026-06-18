import type { ReactNode } from 'react'

// On a laptop the demo sits in a phone-shaped frame; on a phone it fills the
// screen. Either way the app's internal layout is identical (~390px wide).
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-ink sm:flex sm:items-center sm:justify-center sm:py-6">
      <div
        className="relative mx-auto h-full w-full overflow-hidden bg-ink sm:h-[844px] sm:max-h-[92vh] sm:w-[390px] sm:rounded-[44px] sm:border sm:border-white/10 sm:shadow-2xl"
        style={{ contain: 'paint' }}
      >
        {children}
      </div>
    </div>
  )
}
