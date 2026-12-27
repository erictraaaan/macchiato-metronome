export const MIN_BPM = 30
export const MAX_BPM = 280
export const DEFAULT_BPM = 120

/**
 * 0 = Rest (muted)
 * 1 = Ghost (soft click)
 * 2 = Normal beat
 * 3 = Downbeat accent
 */
export type AccentLevel = 0 | 1 | 2 | 3

export type SoundId = 'woodblock' | 'tick' | 'sine' | 'rim' | 'beep'

export type Subdivision = 1 | 2 | 3 | 4

export interface SoundOption {
  id: SoundId
  label: string
  description: string
}

export interface PatternPreset {
  id: string
  label: string
  hint: string
  steps: readonly AccentLevel[]
  /** Number of steps that fit inside one beat (BPM pulse). */
  stepsPerBeat: number
  /** Whether user subdivision (1x–4x) can be layered onto each step. */
  allowSubdivision: boolean
  /** Optional grouping marker (indices where a visual bar divider sits). */
  barBreak?: number
}

export const SOUND_OPTIONS: readonly SoundOption[] = [
  { id: 'woodblock', label: 'Wood', description: 'Warm hollow woodblock' },
  { id: 'tick', label: 'Tick', description: 'Mechanical escapement' },
  { id: 'sine', label: 'Sine', description: 'Soft marimba sine tone' },
  { id: 'rim', label: 'Rim', description: 'Crisp rimshot clave' },
  { id: 'beep', label: 'Beep', description: 'Clean digital quartz' },
]

export const PATTERN_PRESETS: readonly PatternPreset[] = [
  {
    id: '4-4',
    label: '4/4',
    hint: 'Common time',
    steps: [3, 2, 2, 2],
    stepsPerBeat: 1,
    allowSubdivision: true,
  },
  {
    id: '3-4',
    label: '3/4',
    hint: 'Waltz',
    steps: [3, 2, 2],
    stepsPerBeat: 1,
    allowSubdivision: true,
  },
  {
    id: '2-4',
    label: '2/4',
    hint: 'March',
    steps: [3, 2],
    stepsPerBeat: 1,
    allowSubdivision: true,
  },
  {
    id: '5-4',
    label: '5/4',
    hint: '3 + 2 feel',
    steps: [3, 1, 1, 2, 1],
    stepsPerBeat: 1,
    allowSubdivision: true,
    barBreak: 3,
  },
  {
    id: '6-8',
    label: '6/8',
    hint: 'Compound duple',
    steps: [3, 1, 1, 2, 1, 1],
    stepsPerBeat: 3,
    allowSubdivision: false,
    barBreak: 3,
  },
  {
    id: '7-8',
    label: '7/8',
    hint: '2 + 2 + 3 feel',
    steps: [3, 1, 2, 1, 2, 1, 1],
    stepsPerBeat: 2,
    allowSubdivision: false,
  },
  {
    id: 'tresillo',
    label: 'Tresillo',
    hint: '3 + 3 + 2 groove',
    steps: [3, 0, 0, 2, 0, 0, 2, 0],
    stepsPerBeat: 2,
    allowSubdivision: false,
  },
  {
    id: 'clave',
    label: 'Son 3–2',
    hint: 'Classic clave',
    steps: [3, 0, 0, 2, 0, 0, 2, 0, 0, 0, 2, 0, 2, 0, 0, 0],
    stepsPerBeat: 2,
    allowSubdivision: false,
    barBreak: 8,
  },
  {
    id: 'bossa',
    label: 'Bossa',
    hint: 'Syncopated rim',
    steps: [3, 0, 0, 2, 0, 0, 2, 0, 0, 0, 2, 0, 0, 2, 0, 0],
    stepsPerBeat: 2,
    allowSubdivision: false,
    barBreak: 8,
  },
]

export const SUBDIVISION_OPTIONS: readonly { value: Subdivision; label: string; title: string }[] = [
  { value: 1, label: '1×', title: 'Quarter notes' },
  { value: 2, label: '2×', title: 'Eighth notes' },
  { value: 3, label: '3×', title: 'Triplets' },
  { value: 4, label: '4×', title: 'Sixteenth notes' },
]

export function getPatternById(id: string): PatternPreset {
  return PATTERN_PRESETS.find((preset) => preset.id === id) ?? PATTERN_PRESETS[0]
}

export function getTempoMarking(bpm: number): string {
  if (bpm < 45) return 'Grave'
  if (bpm < 60) return 'Largo'
  if (bpm < 66) return 'Larghetto'
  if (bpm < 76) return 'Adagio'
  if (bpm < 92) return 'Andante'
  if (bpm < 108) return 'Andantino'
  if (bpm < 120) return 'Moderato'
  if (bpm < 140) return 'Allegro'
  if (bpm < 168) return 'Vivace'
  if (bpm < 200) return 'Presto'
  return 'Prestissimo'
}

export function cycleAccent(level: AccentLevel): AccentLevel {
  // Tactile cycle: Accent -> Normal -> Ghost -> Rest -> Accent
  if (level === 3) return 2
  if (level === 2) return 1
  if (level === 1) return 0
  return 3
}

export function getAccentLabel(level: AccentLevel): string {
  if (level === 3) return 'accent'
  if (level === 2) return 'normal'
  if (level === 1) return 'soft'
  return 'rest'
}

export function clampBpm(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BPM
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(value)))
}
