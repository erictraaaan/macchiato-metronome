import { getAccentLabel, type AccentLevel, type Subdivision } from '../metronome/constants'

interface BeatGridProps {
  steps: readonly AccentLevel[]
  activeStep: number
  activeSub: number
  subdivision: Subdivision
  isPlaying: boolean
  barBreak?: number
  onCycleStep: (index: number) => void
}

export function BeatGrid({
  steps,
  activeStep,
  activeSub,
  subdivision,
  isPlaying,
  barBreak,
  onCycleStep,
}: BeatGridProps) {
  const isDense = steps.length > 8

  return (
    <div
      className={`beat-grid ${isDense ? 'beat-grid--dense' : ''}`}
      role="group"
      aria-label="Rhythmic pattern steps. Click any step to cycle accent level."
    >
      {steps.map((level, index) => {
        const isActive = isPlaying && activeStep === index
        const isBarStart = barBreak !== undefined && index === barBreak
        const showNumber = !isDense || index % 2 === 0 || isBarStart

        return (
          <button
            key={`${index}-${steps.length}`}
            type="button"
            id={`beat-step-${index + 1}`}
            className={[
              'beat-step',
              `beat-step--level-${level}`,
              isActive ? 'beat-step--active' : '',
              isBarStart ? 'beat-step--bar-start' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onCycleStep(index)}
            aria-label={`Beat ${index + 1}, ${getAccentLabel(level)}`}
            title={`Beat ${index + 1}: ${getAccentLabel(level)} (click to change)`}
          >
            <span className="beat-step__track">
              <span className="beat-step__pill" />
            </span>

            {subdivision > 1 && !isDense && (
              <span className="beat-step__subs" aria-hidden="true">
                {Array.from({ length: subdivision }).map((_, subIdx) => (
                  <span
                    key={subIdx}
                    className={`beat-step__sub ${
                      isActive && activeSub === subIdx && level > 0
                        ? 'beat-step__sub--active'
                        : ''
                    }`}
                  />
                ))}
              </span>
            )}

            <span className={`beat-step__index ${showNumber ? '' : 'beat-step__index--quiet'}`}>
              {index + 1}
            </span>
          </button>
        )
      })}
    </div>
  )
}
