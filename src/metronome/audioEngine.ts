import type { AccentLevel, SoundId, Subdivision } from './constants'

export interface StepEvent {
  stepIndex: number
  subIndex: number
  accent: AccentLevel
  stepDurationSec: number
  audioTime: number
  isDownbeat: boolean
}

export interface EngineConfig {
  bpm: number
  sound: SoundId
  volume: number
  steps: readonly AccentLevel[]
  stepsPerBeat: number
  subdivision: Subdivision
  muted: boolean
}

const LOOKAHEAD_MS = 25
const SCHEDULE_AHEAD_SEC = 0.12

/**
 * Sample-accurate Web Audio API lookahead scheduler with 5 synthesized voices.
 * Keeps audio playback rock-solid and aligns visual callbacks to AudioContext time.
 */
export class MetronomeEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null

  private timerId: number | null = null
  private rafId: number | null = null
  private isPlaying = false

  private config: EngineConfig
  private onStep: (event: StepEvent) => void

  private currentStep = 0
  private currentSub = 0
  private nextNoteTime = 0
  private visualQueue: StepEvent[] = []

  constructor(initialConfig: EngineConfig, onStep: (event: StepEvent) => void) {
    this.config = { ...initialConfig, steps: [...initialConfig.steps] }
    this.onStep = onStep
  }

  public updateConfig(next: EngineConfig): void {
    const prevLen = this.config.steps.length
    this.config = { ...next, steps: [...next.steps] }

    if (this.currentStep >= this.config.steps.length || prevLen !== this.config.steps.length) {
      this.currentStep = this.currentStep % Math.max(1, this.config.steps.length)
      this.currentSub = 0
    }

    if (this.masterGain && this.ctx) {
      const targetGain = this.config.muted ? 0 : this.config.volume
      this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.015)
    }
  }

  public start(): void {
    if (this.isPlaying) return
    const ctx = this.ensureContext()
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }

    this.isPlaying = true
    this.currentStep = 0
    this.currentSub = 0
    this.visualQueue = []
    this.nextNoteTime = ctx.currentTime + 0.04

    this.scheduler()
    this.timerId = window.setInterval(() => this.scheduler(), LOOKAHEAD_MS)
    this.startVisualLoop()
  }

  public stop(): void {
    if (!this.isPlaying) return
    this.isPlaying = false

    if (this.timerId !== null) {
      window.clearInterval(this.timerId)
      this.timerId = null
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.visualQueue = []
  }

  public previewSound(sound: SoundId): void {
    const ctx = this.ensureContext()
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }
    this.triggerVoice(sound, ctx.currentTime + 0.005, 3, false)
  }

  public dispose(): void {
    this.stop()
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
      this.masterGain = null
      this.noiseBuffer = null
    }
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.config.muted ? 0 : this.config.volume
      this.masterGain.connect(this.ctx.destination)
      this.noiseBuffer = this.createNoiseBuffer(this.ctx)
    }
    return this.ctx
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.08)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1
    }
    return buffer
  }

  private scheduler(): void {
    if (!this.isPlaying || !this.ctx) return

    while (this.nextNoteTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      const steps = this.config.steps
      const stepIndex = this.currentStep % steps.length
      const subIndex = this.currentSub
      const stepAccent = steps[stepIndex] ?? 0
      const effectiveSub = this.config.subdivision
      const subDurationSec = 60 / this.config.bpm / Math.max(1, this.config.stepsPerBeat) / effectiveSub
      const stepDurationSec = subDurationSec * effectiveSub

      const isSubClick = subIndex > 0
      const accentToPlay: AccentLevel = isSubClick
        ? stepAccent === 0
          ? 0
          : 1
        : stepAccent

      if (accentToPlay > 0) {
        this.triggerVoice(this.config.sound, this.nextNoteTime, accentToPlay, isSubClick)
      }

      this.visualQueue.push({
        stepIndex,
        subIndex,
        accent: accentToPlay,
        stepDurationSec,
        audioTime: this.nextNoteTime,
        isDownbeat: stepIndex === 0 && subIndex === 0,
      })

      this.nextNoteTime += subDurationSec
      this.currentSub += 1
      if (this.currentSub >= effectiveSub) {
        this.currentSub = 0
        this.currentStep = (this.currentStep + 1) % steps.length
      }
    }
  }

  private startVisualLoop(): void {
    const draw = () => {
      if (!this.isPlaying || !this.ctx) return
      const now = this.ctx.currentTime

      let latest: StepEvent | null = null
      while (this.visualQueue.length > 0 && this.visualQueue[0].audioTime <= now + 0.008) {
        latest = this.visualQueue.shift() ?? null
      }

      if (latest) {
        this.onStep(latest)
      }

      this.rafId = window.requestAnimationFrame(draw)
    }

    this.rafId = window.requestAnimationFrame(draw)
  }

  private triggerVoice(sound: SoundId, time: number, accent: AccentLevel, isSub: boolean): void {
    if (!this.ctx || !this.masterGain) return

    const ctx = this.ctx
    const gainScale =
      accent === 3 ? 1.0 : accent === 2 ? 0.72 : isSub ? 0.34 : 0.45

    switch (sound) {
      case 'woodblock':
        this.playWoodblock(ctx, time, accent, isSub, gainScale)
        break
      case 'tick':
        this.playTick(ctx, time, accent, isSub, gainScale)
        break
      case 'sine':
        this.playSine(ctx, time, accent, isSub, gainScale)
        break
      case 'rim':
        this.playRim(ctx, time, accent, isSub, gainScale)
        break
      case 'beep':
        this.playBeep(ctx, time, accent, isSub, gainScale)
        break
    }
  }

  private playWoodblock(
    ctx: AudioContext,
    time: number,
    accent: AccentLevel,
    isSub: boolean,
    gainScale: number,
  ): void {
    const baseFreq = accent === 3 ? 1160 : accent === 2 ? 840 : isSub ? 680 : 740

    const osc = ctx.createOscillator()
    const overtone = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const env = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(baseFreq * 1.15, time)
    osc.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.012)

    overtone.type = 'sine'
    overtone.frequency.setValueAtTime(baseFreq * 2.1, time)

    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(baseFreq * 1.1, time)
    filter.Q.setValueAtTime(3.2, time)

    env.gain.setValueAtTime(0.0001, time)
    env.gain.linearRampToValueAtTime(gainScale * 0.9, time + 0.0025)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.065)

    const overtoneGain = ctx.createGain()
    overtoneGain.gain.value = 0.25

    osc.connect(filter)
    overtone.connect(overtoneGain)
    overtoneGain.connect(filter)
    filter.connect(env)
    env.connect(this.masterGain!)

    osc.start(time)
    overtone.start(time)
    osc.stop(time + 0.075)
    overtone.stop(time + 0.075)
  }

  private playTick(
    ctx: AudioContext,
    time: number,
    accent: AccentLevel,
    isSub: boolean,
    gainScale: number,
  ): void {
    // Filtered noise transient (escapement click)
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource()
      noise.buffer = this.noiseBuffer

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(
        accent === 3 ? 3400 : accent === 2 ? 2500 : isSub ? 1900 : 2100,
        time,
      )
      filter.Q.setValueAtTime(2.6, time)

      const env = ctx.createGain()
      env.gain.setValueAtTime(0.0001, time)
      env.gain.linearRampToValueAtTime(gainScale * 0.95, time + 0.001)
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.022)

      noise.connect(filter)
      filter.connect(env)
      env.connect(this.masterGain!)

      noise.start(time)
      noise.stop(time + 0.03)
    }

    // Tiny woody ping body
    const ping = ctx.createOscillator()
    const pingEnv = ctx.createGain()
    ping.type = 'sine'
    ping.frequency.setValueAtTime(accent === 3 ? 2100 : 1550, time)
    ping.frequency.exponentialRampToValueAtTime(900, time + 0.014)

    pingEnv.gain.setValueAtTime(0.0001, time)
    pingEnv.gain.linearRampToValueAtTime(gainScale * 0.28, time + 0.001)
    pingEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.018)

    ping.connect(pingEnv)
    pingEnv.connect(this.masterGain!)
    ping.start(time)
    ping.stop(time + 0.025)
  }

  private playSine(
    ctx: AudioContext,
    time: number,
    accent: AccentLevel,
    isSub: boolean,
    gainScale: number,
  ): void {
    // Musical fifth interval (A5 / D5 / A4)
    const freq = accent === 3 ? 880 : accent === 2 ? 587.33 : isSub ? 440 : 493.88

    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, time)

    env.gain.setValueAtTime(0.0001, time)
    env.gain.linearRampToValueAtTime(gainScale * 0.55, time + 0.005)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.095)

    osc.connect(env)
    env.connect(this.masterGain!)
    osc.start(time)
    osc.stop(time + 0.11)
  }

  private playRim(
    ctx: AudioContext,
    time: number,
    accent: AccentLevel,
    isSub: boolean,
    gainScale: number,
  ): void {
    const body = ctx.createOscillator()
    const bodyEnv = ctx.createGain()
    const bodyFreq = accent === 3 ? 460 : accent === 2 ? 340 : isSub ? 280 : 300

    body.type = 'triangle'
    body.frequency.setValueAtTime(bodyFreq * 1.4, time)
    body.frequency.exponentialRampToValueAtTime(bodyFreq * 0.65, time + 0.018)

    bodyEnv.gain.setValueAtTime(0.0001, time)
    bodyEnv.gain.linearRampToValueAtTime(gainScale * 0.68, time + 0.0015)
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.045)

    body.connect(bodyEnv)
    bodyEnv.connect(this.masterGain!)
    body.start(time)
    body.stop(time + 0.055)

    if (this.noiseBuffer) {
      const snap = ctx.createBufferSource()
      snap.buffer = this.noiseBuffer

      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.setValueAtTime(accent === 3 ? 2200 : 1800, time)

      const snapEnv = ctx.createGain()
      snapEnv.gain.setValueAtTime(0.0001, time)
      snapEnv.gain.linearRampToValueAtTime(gainScale * 0.55, time + 0.001)
      snapEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.028)

      snap.connect(hp)
      hp.connect(snapEnv)
      snapEnv.connect(this.masterGain!)
      snap.start(time)
      snap.stop(time + 0.035)
    }
  }

  private playBeep(
    ctx: AudioContext,
    time: number,
    accent: AccentLevel,
    isSub: boolean,
    gainScale: number,
  ): void {
    const freq = accent === 3 ? 1320 : accent === 2 ? 880 : isSub ? 660 : 740

    const osc = ctx.createOscillator()
    const lp = ctx.createBiquadFilter()
    const env = ctx.createGain()

    osc.type = 'square'
    osc.frequency.setValueAtTime(freq, time)

    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(accent === 3 ? 3200 : 2200, time)

    env.gain.setValueAtTime(0.0001, time)
    env.gain.linearRampToValueAtTime(gainScale * 0.24, time + 0.002)
    env.gain.setValueAtTime(gainScale * 0.2, time + 0.025)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.05)

    osc.connect(lp)
    lp.connect(env)
    env.connect(this.masterGain!)
    osc.start(time)
    osc.stop(time + 0.06)
  }
}
