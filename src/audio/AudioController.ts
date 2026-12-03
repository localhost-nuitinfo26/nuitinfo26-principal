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
    src.connect(bp).connect(windGain).connect(master)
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
    osc.connect(humLp).connect(gain).connect(master)
    osc.start()
    this.hum = { gain, osc }
    this.setEnergy(this.energy)
  }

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
