import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ENERGY_WORDS,
  TEXTURE_WORDS,
  comboToVibe,
  type EnergyWord,
  type TextureWord,
} from '../lib/express'
import type { VibeVector } from '../lib/vibe'

function WordColumn<T extends string>({
  title,
  words,
  selected,
  onSelect,
}: {
  title: string
  words: readonly T[]
  selected: T | null
  onSelect: (w: T) => void
}) {
  return (
    <div className="flex-1">
      <p className="mb-2 text-xs uppercase tracking-widest text-muted">{title}</p>
      <div className="flex flex-col gap-2">
        {words.map((w) => {
          const active = selected === w
          return (
            <button
              key={w}
              onClick={() => onSelect(w)}
              className="rounded-xl border px-4 py-3 text-left font-display text-lg transition-colors"
              style={{
                borderColor: active ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                background: active ? 'var(--accent)' : 'transparent',
                color: active ? '#14141A' : '#EDE9E3',
              }}
            >
              {w}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function ExpressLane({
  onDone,
  onBack,
}: {
  onDone: (v: VibeVector) => void
  onBack: () => void
}) {
  const [energy, setEnergy] = useState<EnergyWord | null>(null)
  const [texture, setTexture] = useState<TextureWord | null>(null)
  const ready = energy && texture

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex h-full w-full flex-col p-6"
    >
      <div className="flex items-center justify-between pt-10">
        <button onClick={onBack} className="text-sm text-mist/60">
          ← back
        </button>
        <span className="font-display text-sm text-mist/70">two words</span>
        <span className="w-10" />
      </div>

      <h2 className="mt-6 font-display text-2xl text-mist">name the feeling.</h2>
      <p className="mt-1 text-sm text-mist/60">pick one from each.</p>

      <div className="mt-6 flex flex-1 gap-3">
        <WordColumn title="energy" words={ENERGY_WORDS} selected={energy} onSelect={setEnergy} />
        <WordColumn title="texture" words={TEXTURE_WORDS} selected={texture} onSelect={setTexture} />
      </div>

      <button
        disabled={!ready}
        onClick={() => ready && onDone(comboToVibe(energy!, texture!))}
        className="mt-4 w-full rounded-xl py-4 font-display text-lg text-ink disabled:opacity-30"
        style={{ backgroundColor: 'var(--accent)' }}
      >
        {ready ? `${energy} · ${texture} →` : 'pick two words'}
      </button>
    </motion.div>
  )
}
