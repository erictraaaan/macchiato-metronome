import {
  DEFAULT_BPM,
  PATTERN_PRESETS,
  SOUND_OPTIONS,
  clampBpm,
  getPatternById,
  type AccentLevel,
  type SoundId,
  type Subdivision,
} from './constants'

const STORAGE_KEY = 'macchiato-metronome:v1'

export interface SavedState {
  bpm: number
  sound: SoundId
  patternId: string
  steps: AccentLevel[]
  subdivision: Subdivision
  volume: number
}

const VALID_SOUNDS = new Set<string>(SOUND_OPTIONS.map((option) => option.id))
const VALID_PATTERNS = new Set<string>(PATTERN_PRESETS.map((preset) => preset.id))
const VALID_SUBDIVISIONS = new Set<number>([1, 2, 3, 4])

export function getDefaultState(): SavedState {
  const initialPattern = PATTERN_PRESETS[0]
  return {
    bpm: DEFAULT_BPM,
    sound: 'woodblock',
    patternId: initialPattern.id,
    steps: [...initialPattern.steps],
    subdivision: 1,
    volume: 0.78,
  }
}

export function loadSavedState(): SavedState {
  const fallback = getDefaultState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<SavedState>

    const patternId =
      typeof parsed.patternId === 'string' && VALID_PATTERNS.has(parsed.patternId)
        ? parsed.patternId
        : fallback.patternId
    const preset = getPatternById(patternId)

    const validSteps =
      Array.isArray(parsed.steps) &&
      parsed.steps.length === preset.steps.length &&
      parsed.steps.every((value) => value === 0 || value === 1 || value === 2 || value === 3)
        ? (parsed.steps as AccentLevel[])
        : [...preset.steps]

    const sound: SoundId =
      typeof parsed.sound === 'string' && VALID_SOUNDS.has(parsed.sound)
        ? (parsed.sound as SoundId)
        : fallback.sound

    const subdivision: Subdivision =
      preset.allowSubdivision &&
      typeof parsed.subdivision === 'number' &&
      VALID_SUBDIVISIONS.has(parsed.subdivision)
        ? (parsed.subdivision as Subdivision)
        : 1

    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : fallback.volume

    return {
      bpm: typeof parsed.bpm === 'number' ? clampBpm(parsed.bpm) : fallback.bpm,
      sound,
      patternId,
      steps: validSteps,
      subdivision,
      volume,
    }
  } catch {
    return fallback
  }
}

export function persistState(state: SavedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota or privacy-mode errors cleanly.
  }
}
