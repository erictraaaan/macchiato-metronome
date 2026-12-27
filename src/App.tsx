import { useEffect, useRef, useState } from 'react'
import { BeatGrid } from './components/BeatGrid'
import {
  LogoMark,
  MinusIcon,
  PlayIcon,
  PlusIcon,
  ResetIcon,
  StopIcon,
  SubdivisionIcon,
  VolumeIcon,
} from './components/Icons'
import { MetronomeEngine, type StepEvent } from './metronome/audioEngine'
import {
  MAX_BPM,
  MIN_BPM,
  PATTERN_PRESETS,
  SOUND_OPTIONS,
  SUBDIVISION_OPTIONS,
  clampBpm,
  cycleAccent,
  getPatternById,
  getTempoMarking,
  type AccentLevel,
  type SoundId,
  type Subdivision,
} from './metronome/constants'
import { loadSavedState, persistState, type SavedState } from './metronome/storage'
import './App.css'

const TAP_RESET_MS = 2400
const MAX_TAP_SAMPLES = 6

export function App() {
  const [settings, setSettings] = useState<SavedState>(() => loadSavedState())
  const [isPlaying, setIsPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [activeStep, setActiveStep] = useState(-1)
  const [activeSub, setActiveSub] = useState(0)
  const [activeAccent, setActiveAccent] = useState<AccentLevel>(0)
  const [beatTick, setBeatTick] = useState(0)
  const [swingSide, setSwingSide] = useState<-1 | 1>(1)
  const [swingDurationSec, setSwingDurationSec] = useState(0.5)

  const [isEditingBpm, setIsEditingBpm] = useState(false)
  const [bpmDraft, setBpmDraft] = useState('')
  const [tapFeedback, setTapFeedback] = useState(false)

  const engineRef = useRef<MetronomeEngine | null>(null)
  const bpmInputRef = useRef<HTMLInputElement | null>(null)
  const tapTimesRef = useRef<number[]>([])
  const tapResetTimerRef = useRef<number | null>(null)
  const tapPulseTimerRef = useRef<number | null>(null)
  const initialSettingsRef = useRef<SavedState>(settings)

  const activePattern = getPatternById(settings.patternId)
  const effectiveSubdivision: Subdivision = activePattern.allowSubdivision
    ? settings.subdivision
    : 1

  const isPatternModified = settings.steps.some(
    (value, index) => value !== activePattern.steps[index],
  )

  const tempoMarking = getTempoMarking(settings.bpm)
  const bpmPercent = ((settings.bpm - MIN_BPM) / (MAX_BPM - MIN_BPM)) * 100
  const volumePercent = muted ? 0 : settings.volume * 100

  // Create Web Audio engine once and clean up on unmount.
  useEffect(() => {
    const initial = initialSettingsRef.current
    const initialPattern = getPatternById(initial.patternId)

    const handleStep = (event: StepEvent) => {
      setActiveStep(event.stepIndex)
      setActiveSub(event.subIndex)
      setActiveAccent(event.accent)
      if (event.subIndex === 0) {
        setBeatTick((prev) => prev + 1)
        setSwingDurationSec(Math.min(1.5, Math.max(0.14, event.stepDurationSec)))
        setSwingSide((prev) => (prev === 1 ? -1 : 1))
      }
    }

    const engine = new MetronomeEngine(
      {
        bpm: initial.bpm,
        sound: initial.sound,
        volume: initial.volume,
        steps: initial.steps,
        stepsPerBeat: initialPattern.stepsPerBeat,
        subdivision: initialPattern.allowSubdivision ? initial.subdivision : 1,
        muted: false,
      },
      handleStep,
    )

    engineRef.current = engine

    return () => {
      engine.dispose()
      engineRef.current = null
      if (tapResetTimerRef.current !== null) window.clearTimeout(tapResetTimerRef.current)
      if (tapPulseTimerRef.current !== null) window.clearTimeout(tapPulseTimerRef.current)
    }
  }, [])

  // Keep engine synced with live settings without restarting the beat.
  useEffect(() => {
    engineRef.current?.updateConfig({
      bpm: settings.bpm,
      sound: settings.sound,
      volume: settings.volume,
      steps: settings.steps,
      stepsPerBeat: activePattern.stepsPerBeat,
      subdivision: effectiveSubdivision,
      muted,
    })
  }, [
    settings.bpm,
    settings.sound,
    settings.volume,
    settings.steps,
    activePattern.stepsPerBeat,
    effectiveSubdivision,
    muted,
  ])

  // Persist user preferences in localStorage.
  useEffect(() => {
    persistState(settings)
  }, [settings])

  // Auto-focus inline BPM input when opened.
  useEffect(() => {
    if (isEditingBpm) {
      bpmInputRef.current?.select()
    }
  }, [isEditingBpm])

  function togglePlayback() {
    const engine = engineRef.current
    if (!engine) return

    if (isPlaying) {
      engine.stop()
      setIsPlaying(false)
      setActiveStep(-1)
      setActiveSub(0)
      setActiveAccent(0)
    } else {
      setSwingDurationSec(Math.min(1.5, Math.max(0.14, 60 / settings.bpm / activePattern.stepsPerBeat)))
      setSwingSide(1)
      setIsPlaying(true)
      engine.start()
    }
  }

  function updateBpm(nextBpm: number) {
    setSettings((prev) => ({ ...prev, bpm: clampBpm(nextBpm) }))
  }

  function handleSelectSound(sound: SoundId) {
    setSettings((prev) => ({ ...prev, sound }))
    if (!isPlaying && !muted) {
      engineRef.current?.previewSound(sound)
    }
  }

  function handleSelectPattern(patternId: string) {
    const nextPreset = getPatternById(patternId)
    setSettings((prev) => ({
      ...prev,
      patternId: nextPreset.id,
      steps: [...nextPreset.steps],
      subdivision: nextPreset.allowSubdivision ? prev.subdivision : 1,
    }))
    setActiveStep(isPlaying ? 0 : -1)
    setActiveSub(0)
  }

  function handleCycleStep(index: number) {
    setSettings((prev) => {
      const nextSteps = [...prev.steps]
      const current = nextSteps[index] ?? 0
      nextSteps[index] = cycleAccent(current)
      return { ...prev, steps: nextSteps }
    })
  }

  function handleResetPattern() {
    setSettings((prev) => ({
      ...prev,
      steps: [...activePattern.steps],
    }))
  }

  function handleSelectSubdivision(subdivision: Subdivision) {
    if (!activePattern.allowSubdivision) return
    setSettings((prev) => ({ ...prev, subdivision }))
  }

  function handleVolumeChange(value: number) {
    const clamped = Math.min(1, Math.max(0, value))
    if (muted && clamped > 0) setMuted(false)
    setSettings((prev) => ({ ...prev, volume: clamped }))
  }

  function handleTapTempo() {
    const now = performance.now()
    const history = tapTimesRef.current

    if (history.length > 0 && now - history[history.length - 1] > TAP_RESET_MS) {
      tapTimesRef.current = [now]
    } else {
      history.push(now)
      if (history.length > MAX_TAP_SAMPLES) {
        history.shift()
      }
    }

    if (tapTimesRef.current.length >= 2) {
      const intervals: number[] = []
      for (let i = 1; i < tapTimesRef.current.length; i++) {
        intervals.push(tapTimesRef.current[i] - tapTimesRef.current[i - 1])
      }
      const avgMs = intervals.reduce((sum, item) => sum + item, 0) / intervals.length
      if (avgMs > 0) {
        updateBpm(60000 / avgMs)
      }
    }

    setTapFeedback(true)
    if (tapPulseTimerRef.current !== null) window.clearTimeout(tapPulseTimerRef.current)
    tapPulseTimerRef.current = window.setTimeout(() => setTapFeedback(false), 140)

    if (tapResetTimerRef.current !== null) window.clearTimeout(tapResetTimerRef.current)
    tapResetTimerRef.current = window.setTimeout(() => {
      tapTimesRef.current = []
    }, TAP_RESET_MS)
  }

  function openBpmEditor() {
    setBpmDraft(String(settings.bpm))
    setIsEditingBpm(true)
  }

  function commitBpmEditor() {
    const parsed = Number.parseInt(bpmDraft, 10)
    if (Number.isFinite(parsed)) {
      updateBpm(parsed)
    }
    setIsEditingBpm(false)
  }

  // Global keyboard shortcuts (Space, T, Arrow keys, M).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isFormField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)

      if (isFormField) {
        // Let range sliders keep native arrow behavior, only skip Space on buttons/inputs
        return
      }

      if (event.code === 'Space' && !(target && target.tagName === 'BUTTON')) {
        event.preventDefault()
        togglePlayback()
      } else if (event.key === 't' || event.key === 'T') {
        event.preventDefault()
        handleTapTempo()
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault()
        setMuted((prev) => !prev)
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
        event.preventDefault()
        updateBpm(settings.bpm + (event.shiftKey ? 5 : 1))
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
        event.preventDefault()
        updateBpm(settings.bpm - (event.shiftKey ? 5 : 1))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const pulseClass =
    isPlaying && activeSub === 0 && activeAccent === 3
      ? 'instrument--accent-pulse'
      : isPlaying && activeSub === 0 && activeAccent > 0
        ? 'instrument--beat-pulse'
        : ''

  return (
    <div className="page">
      <div className="ambient-glow" aria-hidden="true" />

      <main className="app-shell">
        <header className="brand-bar">
          <div className="brand">
            <LogoMark size={20} className="brand__icon" />
            <h1 className="brand__title">macchiato</h1>
            <span className="brand__divider" aria-hidden="true">/</span>
            <span className="brand__subtitle">metronome</span>
          </div>

          <button
            type="button"
            id="mute-toggle-btn"
            className={`icon-chip ${muted ? 'icon-chip--muted' : ''}`}
            onClick={() => setMuted((prev) => !prev)}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={muted}
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
          >
            <VolumeIcon muted={muted || settings.volume === 0} size={15} />
            <span>{muted ? 'Muted' : `${Math.round(settings.volume * 100)}%`}</span>
          </button>
        </header>

        <section
          className={`instrument ${isPlaying ? 'instrument--playing' : ''} ${pulseClass}`}
          aria-label="Metronome controls"
        >
          {/* Pendulum rail */}
          <div className="pendulum-rail" aria-hidden="true">
            <div className="pendulum-rail__center" />
            <div
              className={`pendulum-rail__marker ${
                activeAccent === 3 && isPlaying ? 'pendulum-rail__marker--accent' : ''
              }`}
              style={{
                transform: isPlaying
                  ? `translateX(${swingSide * 44}%)`
                  : 'translateX(0%)',
                transitionDuration: isPlaying ? `${swingDurationSec}s` : '0.28s',
              }}
            />
          </div>

          {/* Tempo display & controls */}
          <div className="tempo-section">
            <div className="tempo-meta">
              <span className="tempo-marking">{tempoMarking}</span>
              <span className="tempo-meter">
                {activePattern.label}
                {activePattern.allowSubdivision && effectiveSubdivision > 1
                  ? ` · ${effectiveSubdivision}×`
                  : ''}
              </span>
            </div>

            <div className="tempo-hero">
              <button
                type="button"
                id="bpm-decrease-btn"
                className="step-btn"
                onClick={(event) => updateBpm(settings.bpm - (event.shiftKey ? 5 : 1))}
                disabled={settings.bpm <= MIN_BPM}
                aria-label="Decrease BPM"
                title="Decrease BPM (↓ or Shift+click for −5)"
              >
                <MinusIcon size={18} />
              </button>

              <div className="bpm-readout-wrap">
                {isEditingBpm ? (
                  <input
                    ref={bpmInputRef}
                    id="bpm-input"
                    type="number"
                    min={MIN_BPM}
                    max={MAX_BPM}
                    inputMode="numeric"
                    className="bpm-input"
                    value={bpmDraft}
                    onChange={(event) => setBpmDraft(event.target.value)}
                    onBlur={commitBpmEditor}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        commitBpmEditor()
                      } else if (event.key === 'Escape') {
                        setIsEditingBpm(false)
                      }
                    }}
                    aria-label="Enter BPM value"
                  />
                ) : (
                  <button
                    type="button"
                    id="bpm-readout-btn"
                    className="bpm-readout"
                    onClick={openBpmEditor}
                    title="Click to type a BPM"
                    aria-label={`Current tempo ${settings.bpm} BPM. Click to edit.`}
                  >
                    <span
                      key={isPlaying && activeSub === 0 && activeAccent === 3 ? beatTick : 'idle'}
                      className={`bpm-readout__number ${
                        isPlaying && activeSub === 0 && activeAccent === 3
                          ? 'bpm-readout__number--pulse'
                          : ''
                      }`}
                    >
                      {settings.bpm}
                    </span>
                    <span className="bpm-readout__unit">BPM</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                id="bpm-increase-btn"
                className="step-btn"
                onClick={(event) => updateBpm(settings.bpm + (event.shiftKey ? 5 : 1))}
                disabled={settings.bpm >= MAX_BPM}
                aria-label="Increase BPM"
                title="Increase BPM (↑ or Shift+click for +5)"
              >
                <PlusIcon size={18} />
              </button>
            </div>

            <div className="slider-row">
              <span className="slider-bound">{MIN_BPM}</span>
              <input
                id="bpm-slider"
                type="range"
                min={MIN_BPM}
                max={MAX_BPM}
                step={1}
                value={settings.bpm}
                onChange={(event) => updateBpm(Number(event.target.value))}
                className="range-slider range-slider--peach"
                style={{ '--slider-progress': `${bpmPercent}%` } as React.CSSProperties}
                aria-label="Tempo slider in BPM"
              />
              <span className="slider-bound">{MAX_BPM}</span>
            </div>
          </div>

          {/* Primary transport row */}
          <div className="transport-row">
            <button
              type="button"
              id="play-toggle-btn"
              className={`play-btn ${isPlaying ? 'play-btn--active' : ''}`}
              onClick={togglePlayback}
              aria-pressed={isPlaying}
            >
              {isPlaying ? <StopIcon size={16} /> : <PlayIcon size={17} />}
              <span>{isPlaying ? 'Stop' : 'Start'}</span>
            </button>

            <button
              type="button"
              id="tap-tempo-btn"
              className={`tap-btn ${tapFeedback ? 'tap-btn--flash' : ''}`}
              onClick={handleTapTempo}
              title="Tap repeatedly to set tempo (T)"
            >
              Tap
            </button>
          </div>

          {/* Beat pattern visualizer & editor */}
          <div className="panel-section">
            <div className="section-header">
              <span className="section-label">Pattern</span>
              <div className="section-header__right">
                <span className="section-hint">{activePattern.hint}</span>
                {isPatternModified && (
                  <button
                    type="button"
                    id="reset-pattern-btn"
                    className="reset-btn"
                    onClick={handleResetPattern}
                    title="Reset pattern to preset defaults"
                  >
                    <ResetIcon size={12} />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            <BeatGrid
              steps={settings.steps}
              activeStep={activeStep}
              activeSub={activeSub}
              subdivision={effectiveSubdivision}
              isPlaying={isPlaying}
              barBreak={activePattern.barBreak}
              onCycleStep={handleCycleStep}
            />

            <div className="preset-strip" role="group" aria-label="Rhythmic pattern presets">
              {PATTERN_PRESETS.map((preset) => {
                const selected = preset.id === settings.patternId
                return (
                  <button
                    key={preset.id}
                    type="button"
                    id={`pattern-${preset.id}`}
                    className={`preset-pill ${selected ? 'preset-pill--active' : ''}`}
                    onClick={() => handleSelectPattern(preset.id)}
                    aria-pressed={selected}
                    title={preset.hint}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Sound voice selector */}
          <div className="panel-section">
            <div className="section-header">
              <span className="section-label">Sound</span>
              <span className="section-hint">
                {SOUND_OPTIONS.find((option) => option.id === settings.sound)?.description}
              </span>
            </div>

            <div className="segmented" role="group" aria-label="Metronome sound">
              {SOUND_OPTIONS.map((option) => {
                const selected = option.id === settings.sound
                return (
                  <button
                    key={option.id}
                    type="button"
                    id={`sound-${option.id}`}
                    className={`segmented__btn ${selected ? 'segmented__btn--active' : ''}`}
                    onClick={() => handleSelectSound(option.id)}
                    aria-pressed={selected}
                    title={option.description}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Subdivision & volume footer inside instrument */}
          <div className="utility-row">
            <div className="utility-group">
              <span className="section-label">Subdivision</span>
              <div
                className={`sub-strip ${activePattern.allowSubdivision ? '' : 'sub-strip--disabled'}`}
                role="group"
                aria-label="Beat subdivision"
              >
                {SUBDIVISION_OPTIONS.map((option) => {
                  const selected = effectiveSubdivision === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      id={`subdivision-${option.value}`}
                      className={`sub-btn ${selected ? 'sub-btn--active' : ''}`}
                      onClick={() => handleSelectSubdivision(option.value)}
                      disabled={!activePattern.allowSubdivision}
                      aria-pressed={selected}
                      title={
                        activePattern.allowSubdivision
                          ? option.title
                          : 'Built into this rhythmic pattern'
                      }
                    >
                      <SubdivisionIcon value={option.value} />
                      <span>{option.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="utility-group utility-group--volume">
              <span className="section-label">Volume</span>
              <div className="volume-control">
                <button
                  type="button"
                  id="volume-mute-icon-btn"
                  className="volume-icon-btn"
                  onClick={() => setMuted((prev) => !prev)}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  <VolumeIcon muted={muted || settings.volume === 0} size={15} />
                </button>
                <input
                  id="volume-slider"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={muted ? 0 : settings.volume}
                  onChange={(event) => handleVolumeChange(Number(event.target.value))}
                  className="range-slider range-slider--teal"
                  style={{ '--slider-progress': `${volumePercent}%` } as React.CSSProperties}
                  aria-label="Master volume"
                />
              </div>
            </div>
          </div>
        </section>

        <footer className="shortcuts-bar" aria-label="Keyboard shortcuts">
          <span><kbd>Space</kbd> play</span>
          <span><kbd>T</kbd> tap</span>
          <span><kbd>↑</kbd><kbd>↓</kbd> tempo</span>
          <span><kbd>M</kbd> mute</span>
          <span className="shortcuts-bar__tip">click any step to accent or mute</span>
        </footer>
      </main>
    </div>
  )
}

export default App
