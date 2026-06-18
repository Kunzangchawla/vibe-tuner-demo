import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { PhoneFrame } from './components/PhoneFrame'
import { Landing } from './components/Landing'
import { WorldPick } from './components/WorldPick'
import { Tuner } from './components/Tuner'
import { ExpressLane } from './components/ExpressLane'
import { ResultsFeed } from './components/ResultsFeed'
import { Booking } from './components/Booking'
import { Confirmation } from './components/Confirmation'
import { accentForLight, type VibeVector, type World } from './lib/vibe'
import { getMatches, type Match } from './services/inventory'

type Step = 'landing' | 'world' | 'tuner' | 'express' | 'results' | 'booking' | 'confirm'

interface Trip {
  city: string
  dates: { start: string; end: string }
  world: World | null
  matches: Match[]
  selected: Match | null
}

const EMPTY: Trip = {
  city: 'anywhere',
  dates: { start: '', end: '' },
  world: null,
  matches: [],
  selected: null,
}

export default function App() {
  const [step, setStep] = useState<Step>('landing')
  const [trip, setTrip] = useState<Trip>(EMPTY)

  // When a vibe is chosen (tuner or express), match and head to the feed.
  const applyVibe = (vibe: VibeVector) => {
    document.documentElement.style.setProperty('--accent', accentForLight(vibe.light))
    const matches = getMatches(vibe, trip.city, trip.dates)
    setTrip((t) => ({ ...t, world: vibe.world, matches, selected: null }))
    setStep('results')
  }

  const restart = () => {
    document.documentElement.style.setProperty('--accent', accentForLight(0.5))
    setTrip(EMPTY)
    setStep('landing')
  }

  return (
    <PhoneFrame>
      <AnimatePresence mode="wait">
        {step === 'landing' && (
          <Landing
            key="landing"
            onStart={(city, dates) => {
              setTrip((t) => ({ ...t, city, dates }))
              setStep('world')
            }}
          />
        )}

        {step === 'world' && (
          <WorldPick
            key="world"
            city={trip.city}
            onPick={(world) => {
              setTrip((t) => ({ ...t, world }))
              setStep('tuner')
            }}
            onExpress={() => setStep('express')}
          />
        )}

        {step === 'tuner' && trip.world && (
          <Tuner
            key="tuner"
            world={trip.world}
            onDone={applyVibe}
            onBack={() => setStep('world')}
            onExpress={() => setStep('express')}
          />
        )}

        {step === 'express' && (
          <ExpressLane key="express" onDone={applyVibe} onBack={() => setStep('world')} />
        )}

        {step === 'results' && (
          <ResultsFeed
            key="results"
            matches={trip.matches}
            onBook={(hotel) => {
              setTrip((t) => ({ ...t, selected: hotel }))
              setStep('booking')
            }}
            onRetune={() => setStep(trip.world ? 'tuner' : 'world')}
          />
        )}

        {step === 'booking' && trip.selected && (
          <Booking
            key="booking"
            hotel={trip.selected}
            dates={trip.dates}
            onConfirm={() => setStep('confirm')}
            onBack={() => setStep('results')}
          />
        )}

        {step === 'confirm' && trip.selected && (
          <Confirmation key="confirm" hotel={trip.selected} onRestart={restart} />
        )}
      </AnimatePresence>
    </PhoneFrame>
  )
}
