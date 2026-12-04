import { buildEraLayer, keyBeep, type EraLayer } from './eraSoundscapes'

/**
 * Cinematic audio, synthesised live with the Web Audio API: every sound is original
 * and nothing is downloaded. Off by default; it only starts after the visitor turns
 * it on (a user gesture), as browsers require.
 */
class AudioController {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private hum: { gain: GainNode; osc: OscillatorNode } | null = null
  private enabled = false
  private energy = 0
  private outdoor: GainNode | null = null
  private indoor: { gain: GainNode; reverb: ConvolverNode; hum: GainNode; panner: PannerNode } | null = null
  private scene: 'exterior' | 'atrium' | 'journey' = 'exterior'
  private journey: { gain: GainNode; reverb: ConvolverNode } | null = null
  private eraLayer: EraLayer | null = null
  private eraPlace: string | null = null

  get isEnabled() {
    return this.enabled
  }

  async enable() {
    if (!this.ctx) this.build()
    if (!this.ctx || !this.master) return
    await this.ctx.resume()
    this.enabled = true
    const t = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setValueAtTime(this.master.gain.value, t)
    this.master.gain.linearRampToValueAtTime(0.9, t + 1.8)
    if (this.scene === 'journey' && this.eraPlace && !this.eraLayer) this.setEra(this.eraPlace)
  }

  disable() {
    if (!this.ctx || !this.master) return
    this.enabled = false
    const t = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setValueAtTime(this.master.gain.value, t)
    this.master.gain.linearRampToValueAtTime(0, t + 0.5)
    const ctx = this.ctx
    window.setTimeout(() => {
      if (!this.enabled) ctx.suspend()
    }, 600)
  }

  private build() {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    this.ctx = ctx
    const master = ctx.createGain()
    master.gain.value = 0
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -18
    master.connect(comp).connect(ctx.destination)
    this.master = master

    // Deep ambience: two detuned low sines through a gentle low-pass
    const drone = ctx.createGain()
    drone.gain.value = 0.07
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 240
    drone.connect(lp).connect(master)
    for (const [f, d] of [
      [55, 0],
      [82.4, 4],
      [110.3, -3],
    ] as const) {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f
      o.detune.value = d
      const g = ctx.createGain()
      g.gain.value = f > 100 ? 0.25 : 0.6
      o.connect(g).connect(drone)
      o.start()
    }

    // Wind: filtered noise with a slow sweeping band-pass
    const noise = this.noiseBuffer(ctx, 4)
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 500
    bp.Q.value = 0.7
    const windGain = ctx.createGain()
    windGain.gain.value = 0.035
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.06
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 260
    lfo.connect(lfoGain).connect(bp.frequency)
    lfo.start()
    const outdoor = ctx.createGain()
    outdoor.gain.value = this.scene === 'exterior' ? 1 : 0
    outdoor.connect(master)
    this.outdoor = outdoor
    src.connect(bp).connect(windGain).connect(outdoor)
    src.start()

    // Portal hum: soft triangle with slow tremolo, scaled by portal energy
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = 164.8
    const humLp = ctx.createBiquadFilter()
    humLp.type = 'lowpass'
    humLp.frequency.value = 520
    const gain = ctx.createGain()
    gain.gain.value = 0
    const trem = ctx.createOscillator()
    trem.frequency.value = 0.8
    const tremGain = ctx.createGain()
    tremGain.gain.value = 0.004
    trem.connect(tremGain).connect(gain.gain)
    trem.start()
    osc.connect(humLp).connect(gain).connect(outdoor)
    osc.start()
    this.hum = { gain, osc }
    this.setEnergy(this.energy)
    this.buildIndoor(ctx, master)
    this.buildJourney(ctx, master)
  }

  /** The Chronos journey bus: a medium room reverb shared by the era soundscapes. */
  private buildJourney(ctx: AudioContext, master: GainNode) {
    const gain = ctx.createGain()
    gain.gain.value = this.scene === 'journey' ? 1 : 0
    gain.connect(master)
    const len = Math.floor(ctx.sampleRate * 1.8)
    const ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.6)
    }
    const reverb = ctx.createConvolver()
    reverb.buffer = ir
    const wet = ctx.createGain()
    wet.gain.value = 0.4
    reverb.connect(wet).connect(gain)
    this.journey = { gain, reverb }
  }

  /** Cross-fade to the soundscape of a place of the journey (corridor or an era). */
  setEra(place: string) {
    this.eraPlace = place
    if (!this.ctx || !this.journey || !this.enabled) return
    if (this.eraLayer && this.eraLayerPlace === place) return
    this.eraLayer?.stop()
    this.eraLayer = buildEraLayer(this.ctx, this.journey.gain, this.journey.reverb, place)
    this.eraLayerPlace = place
  }
  private eraLayerPlace: string | null = null

  /** Time travel: a soft rising sweep and a resolving chord (no harsh transients). */
  travel() {
    if (!this.ctx || !this.master || !this.enabled) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 3)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 1.1
    bp.frequency.setValueAtTime(250, t)
    bp.frequency.exponentialRampToValueAtTime(2200, t + 2.2)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.08, t + 1.4)
    g.gain.linearRampToValueAtTime(0, t + 2.8)
    src.connect(bp).connect(g).connect(this.master)
    src.start(t)
    src.stop(t + 3)
    ;[392, 587.3, 784].forEach((f, i) => this.chime(f, 2.6, 0.016, 2 + i * 0.12))
  }

  /** A key press on the simulated 2006 keypad. */
  key() {
    if (!this.ctx || !this.master || !this.enabled) return
    keyBeep(this.ctx, this.master)
  }

  /** The atrium: a large-hall reverb, a soft pad, and the Core's hum placed in 3D (HRTF). */
  private buildIndoor(ctx: AudioContext, master: GainNode) {
    const gain = ctx.createGain()
    gain.gain.value = this.scene === 'atrium' ? 1 : 0
    gain.connect(master)
    // synthetic impulse response: 3.2 s exponentially decaying stereo noise
    const len = Math.floor(ctx.sampleRate * 3.2)
    const ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2)
    }
    const reverb = ctx.createConvolver()
    reverb.buffer = ir
    const wet = ctx.createGain()
    wet.gain.value = 0.55
    reverb.connect(wet).connect(gain)
    // pad: a quiet open chord, slowly breathing
    const pad = ctx.createGain()
    pad.gain.value = 0.018
    const padLp = ctx.createBiquadFilter()
    padLp.type = 'lowpass'
    padLp.frequency.value = 900
    pad.connect(padLp)
    padLp.connect(gain)
    padLp.connect(reverb)
    for (const f of [130.8, 196, 261.6, 329.6]) {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f
      const g = ctx.createGain()
      g.gain.value = 0.5
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.05 + Math.random() * 0.05
      const lg = ctx.createGain()
      lg.gain.value = 0.3
      lfo.connect(lg).connect(g.gain)
      lfo.start()
      o.connect(g).connect(pad)
      o.start()
    }
    // the Core's hum, positioned at the globe
    const panner = ctx.createPanner()
    panner.panningModel = 'HRTF'
    panner.distanceModel = 'inverse'
    panner.refDistance = 3
    panner.rolloffFactor = 1.1
    panner.positionX.value = 0
    panner.positionY.value = 6.3
    panner.positionZ.value = 0
    const hum = ctx.createGain()
    hum.gain.value = 0.05
    const h1 = ctx.createOscillator()
    h1.type = 'sine'
    h1.frequency.value = 98
    const h2 = ctx.createOscillator()
    h2.type = 'triangle'
    h2.frequency.value = 196.4
    const h2g = ctx.createGain()
    h2g.gain.value = 0.25
    h1.connect(hum)
    h2.connect(h2g).connect(hum)
    h1.start()
    h2.start()
    hum.connect(panner)
    panner.connect(gain)
    panner.connect(reverb)
    this.indoor = { gain, reverb, hum, panner }
  }

  /** Cross-fade between the exterior and atrium soundscapes. */
  setScene(scene: 'exterior' | 'atrium' | 'journey') {
    this.scene = scene
    if (scene !== 'journey') {
      this.eraLayer?.stop()
      this.eraLayer = null
      this.eraLayerPlace = null
    }
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.outdoor?.gain.setTargetAtTime(scene === 'exterior' ? 1 : 0, t, 0.8)
    this.indoor?.gain.gain.setTargetAtTime(scene === 'atrium' ? 1 : 0, t, 0.8)
    this.journey?.gain.gain.setTargetAtTime(scene === 'journey' ? 1 : 0, t, 0.8)
  }

  /** Camera position and facing, for the spatialised Core hum. */
  setListener(p: { x: number; y: number; z: number }, f: { x: number; y: number; z: number }) {
    if (!this.ctx || !this.enabled || this.scene !== 'atrium') return
    const l = this.ctx.listener
    const t = this.ctx.currentTime
    if (l.positionX) {
      l.positionX.setTargetAtTime(p.x, t, 0.05)
      l.positionY.setTargetAtTime(p.y, t, 0.05)
      l.positionZ.setTargetAtTime(p.z, t, 0.05)
      l.forwardX.setTargetAtTime(f.x, t, 0.05)
      l.forwardY.setTargetAtTime(f.y, t, 0.05)
      l.forwardZ.setTargetAtTime(f.z, t, 0.05)
    } else {
      l.setPosition(p.x, p.y, p.z)
      l.setOrientation(f.x, f.y, f.z, 0, 1, 0)
    }
  }

  /** Short tone routed through the hall reverb when indoors. */
  private chime(freq: number, dur: number, gain: number, delay = 0, type: OscillatorType = 'sine') {
    if (!this.ctx || !this.master || !this.enabled) return
    const t = this.ctx.currentTime + delay
    const o = this.ctx.createOscillator()
    o.type = type
    o.frequency.value = freq
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g)
    g.connect(this.master)
    if (this.indoor && this.scene === 'atrium') g.connect(this.indoor.reverb)
    if (this.journey && this.scene === 'journey') g.connect(this.journey.reverb)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  /** NOUR materialising: a rising shimmer. */
  materialize() {
    ;[523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => this.chime(f, 2.4, 0.016, i * 0.22))
  }

  /** Selecting something in the hall. */
  select() {
    this.chime(880, 0.6, 0.02)
    this.chime(1318.5, 0.8, 0.012, 0.05)
  }

  /** Crossing a journey gate. */
  gate() {
    ;[392, 523.3, 784].forEach((f, i) => this.chime(f, 3.5, 0.03, i * 0.15))
  }

  /** A soft footstep on polished stone. */
  step() {
    if (!this.ctx || !this.master || !this.enabled || this.scene === 'exterior') return
    const ctx = this.ctx
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    if (!this.stepBuf) {
      this.stepBuf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate)
      const d = this.stepBuf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6)
    }
    src.buffer = this.stepBuf
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 900 + Math.random() * 500
    bp.Q.value = 1.4
    const g = ctx.createGain()
    g.gain.value = 0.05
    src.connect(bp).connect(g)
    g.connect(this.master)
    if (this.scene === 'atrium' && this.indoor) g.connect(this.indoor.reverb)
    if (this.scene === 'journey' && this.journey) g.connect(this.journey.reverb)
    src.start(t)
  }
  private stepBuf: AudioBuffer | null = null

  private noiseBuffer(ctx: AudioContext, seconds: number) {
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
    const d = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02 // brown-ish noise
      d[i] = last * 3.5
    }
    return buf
  }

  /** 0 … 1 portal energy (activation, hover, entrance). */
  setEnergy(e: number) {
    this.energy = e
    if (!this.ctx || !this.hum) return
    const t = this.ctx.currentTime
    this.hum.gain.gain.setTargetAtTime(0.012 + e * 0.02, t, 0.4)
    this.hum.osc.frequency.setTargetAtTime(164.8 * (1 + e * 0.06), t, 0.4)
  }

  private tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0) {
    if (!this.ctx || !this.master || !this.enabled) return
    const t = this.ctx.currentTime + delay
    const o = this.ctx.createOscillator()
    o.type = type
    o.frequency.value = freq
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.08, dur / 4))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.master)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  hover() {
    this.tone(1318.5, 0.35, 0.025)
    this.tone(1975.5, 0.5, 0.012, 'sine', 0.04)
  }

  activate() {
    // a slow, open fifth chord: the portal coming online
    ;[261.6, 392, 523.3, 784].forEach((f, i) => this.tone(f, 3.2, 0.03 - i * 0.004, 'sine', i * 0.18))
  }

  enter() {
    if (!this.ctx || !this.master || !this.enabled) return
    const ctx = this.ctx
    const t = ctx.currentTime
    // rising tone
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(70, t)
    o.frequency.exponentialRampToValueAtTime(420, t + 3.2)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(200, t)
    lp.frequency.exponentialRampToValueAtTime(2400, t + 3.2)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.05, t + 2.6)
    g.gain.linearRampToValueAtTime(0, t + 3.6)
    o.connect(lp).connect(g).connect(this.master)
    o.start(t)
    o.stop(t + 3.8)
    // whoosh
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer(ctx, 4)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 1.2
    bp.frequency.setValueAtTime(300, t)
    bp.frequency.exponentialRampToValueAtTime(3200, t + 3.3)
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0, t)
    ng.gain.linearRampToValueAtTime(0.16, t + 3)
    ng.gain.linearRampToValueAtTime(0, t + 3.8)
    src.connect(bp).connect(ng).connect(this.master)
    src.start(t)
    src.stop(t + 4)
    // arrival chime
    this.tone(523.3, 4, 0.04, 'sine', 3.3)
    this.tone(784, 4, 0.025, 'sine', 3.4)
  }
}

export const audio = new AudioController()
