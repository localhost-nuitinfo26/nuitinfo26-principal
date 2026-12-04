/**
 * Original soundscapes for the Chronos journey, synthesised live with the Web
 * Audio API (nothing is downloaded): one layer per place, cross-faded by the
 * AudioController. Levels are kept low and similar from era to era; sound is
 * never needed to understand anything.
 */
export interface EraLayer {
  out: GainNode
  stop(): void
}

type Ctx = AudioContext

function noiseBuffer(ctx: Ctx, seconds: number, brown = false) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    if (brown) {
      last = (last + 0.02 * w) / 1.02
      d[i] = last * 3.5
    } else d[i] = w
  }
  return buf
}

/** A looping noise bed through a filter. */
function bed(ctx: Ctx, dest: AudioNode, type: BiquadFilterType, freq: number, q: number, gain: number, brown = true) {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx, 3, brown)
  src.loop = true
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  const g = ctx.createGain()
  g.gain.value = gain
  src.connect(f).connect(g).connect(dest)
  src.start()
  return { src, f, g }
}

function drone(ctx: Ctx, dest: AudioNode, freqs: number[], type: OscillatorType, gain: number, lp = 800) {
  const out = ctx.createGain()
  out.gain.value = gain
  const f = ctx.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.value = lp
  out.connect(f).connect(dest)
  const oscs = freqs.map((fr, i) => {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = fr
    o.detune.value = (i % 2 ? 1 : -1) * 4
    const g = ctx.createGain()
    g.gain.value = 1 / freqs.length
    // slow breathing per voice
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.04 + i * 0.013
    const lg = ctx.createGain()
    lg.gain.value = 0.35 / freqs.length
    lfo.connect(lg).connect(g.gain)
    lfo.start()
    o.connect(g).connect(out)
    o.start()
    return [o, lfo]
  })
  return { out, f, stop: () => oscs.flat().forEach((o) => o.stop()) }
}

function tone(ctx: Ctx, dest: AudioNode, freq: number, dur: number, gain: number, type: OscillatorType = 'sine', at = 0, pan = 0, glideTo?: number) {
  const t = ctx.currentTime + at
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur * 0.8)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, dur / 4))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  const p = ctx.createStereoPanner()
  p.pan.value = pan
  o.connect(g).connect(p).connect(dest)
  o.start(t)
  o.stop(t + dur + 0.05)
}

let clickBuf: AudioBuffer | null = null
function click(ctx: Ctx, dest: AudioNode, freq: number, gain: number, at = 0, decay = 0.025) {
  if (!clickBuf || clickBuf.sampleRate !== ctx.sampleRate) {
    clickBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate)
    const d = clickBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5)
  }
  const t = ctx.currentTime + at
  const s = ctx.createBufferSource()
  s.buffer = clickBuf
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  f.Q.value = 1.5
  const g = ctx.createGain()
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay * 2)
  s.connect(f).connect(g).connect(dest)
  s.start(t)
}

/** Repeats `fn` at random intervals between a and b seconds. */
function every(a: number, b: number, fn: () => void) {
  let id = 0
  const loop = () => {
    id = window.setTimeout(() => {
      fn()
      loop()
    }, (a + Math.random() * (b - a)) * 1000)
  }
  loop()
  return () => window.clearTimeout(id)
}

const PENTA = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7]

export function buildEraLayer(ctx: Ctx, dest: AudioNode, reverb: AudioNode, place: string): EraLayer {
  const out = ctx.createGain()
  out.gain.value = 0
  out.connect(dest)
  const wet = ctx.createGain()
  wet.gain.value = 1
  out.connect(wet).connect(reverb)
  const stops: (() => void)[] = []
  const later: (() => void)[] = []
  const srcs: AudioScheduledSourceNode[] = []

  if (place === 'corridor') {
    // the instrument: a low drone, soft ticking, distant metallic resonances
    const d = drone(ctx, out, [49, 73.5, 98.2], 'sine', 0.08, 300)
    later.push(d.stop)
    stops.push(every(0.95, 1.05, () => click(ctx, out, 3200, 0.012)))
    stops.push(
      every(5, 9, () => {
        const f = 220 + Math.random() * 180
        ;[1, 2.76, 5.4].forEach((k, i) => tone(ctx, reverb, f * k, 4 - i, 0.006 / (i + 1)))
      }),
    )
  } else if (place === '2006') {
    // computer fans and mains hum, bursts of keyboard typing, a soft retro pad
    const fan = bed(ctx, out, 'lowpass', 420, 0.6, 0.05)
    srcs.push(fan.src)
    const hum = drone(ctx, out, [120], 'sine', 0.008, 400)
    later.push(hum.stop)
    const pad = drone(ctx, out, [220, 277.2, 329.6], 'square', 0.004, 650)
    later.push(pad.stop)
    stops.push(
      every(5, 11, () => {
        const n = 5 + Math.floor(Math.random() * 12)
        let t = 0
        for (let i = 0; i < n; i++) {
          t += 0.07 + Math.random() * 0.12
          click(ctx, out, 2200 + Math.random() * 900, 0.03, t, 0.02)
        }
      }),
    )
    stops.push(every(7, 15, () => [0, 0.06, 0.15].forEach((t) => click(ctx, out, 900, 0.012, t, 0.015))))
  } else if (place === '2016') {
    // modern electronic ambience and discreet notification blips
    const pad = drone(ctx, out, [220, 277.2, 329.6, 493.9], 'sawtooth', 0.006, 1100)
    later.push(pad.stop)
    const air = bed(ctx, out, 'bandpass', 900, 0.4, 0.01, false)
    srcs.push(air.src)
    stops.push(
      every(4, 8, () => {
        const pan = Math.random() * 1.4 - 0.7
        tone(ctx, out, 987.8, 0.12, 0.012, 'sine', 0, pan)
        tone(ctx, out, 1318.5, 0.18, 0.009, 'sine', 0.09, pan)
      }),
    )
  } else if (place === '2026') {
    // a quiet laboratory: air handling, a low hum, soft intelligent-system tones
    const air = bed(ctx, out, 'bandpass', 1400, 0.3, 0.014, false)
    srcs.push(air.src)
    const low = drone(ctx, out, [55, 82.4], 'sine', 0.03, 200)
    later.push(low.stop)
    stops.push(every(1.4, 3.8, () => tone(ctx, reverb, PENTA[Math.floor(Math.random() * PENTA.length)], 1.4, 0.006, 'sine', 0, Math.random() - 0.5)))
  } else if (place === '2036') {
    // nature in the city: wind in leaves, birdsong, a distant tram gliding by
    const wind = bed(ctx, out, 'bandpass', 1200, 0.5, 0.016, false)
    srcs.push(wind.src)
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.08
    const lg = ctx.createGain()
    lg.gain.value = 0.008
    lfo.connect(lg).connect(wind.g.gain)
    lfo.start()
    srcs.push(lfo)
    const murmur = bed(ctx, out, 'lowpass', 280, 0.5, 0.03)
    srcs.push(murmur.src)
    // water: a soft trickle from the pools and channels, with the odd droplet
    const trickle = bed(ctx, out, 'bandpass', 1900, 0.8, 0.01, false)
    srcs.push(trickle.src)
    const wl = ctx.createOscillator()
    wl.frequency.value = 0.31
    const wg = ctx.createGain()
    wg.gain.value = 0.005
    wl.connect(wg).connect(trickle.g.gain)
    wl.start()
    srcs.push(wl)
    stops.push(every(0.5, 1.6, () => tone(ctx, out, 900 + Math.random() * 900, 0.07, 0.004, 'sine', 0, Math.random() * 1.4 - 0.7, 1500 + Math.random() * 900)))
    stops.push(
      every(2, 6, () => {
        const base = 2500 + Math.random() * 1800
        const n = 3 + Math.floor(Math.random() * 4)
        const pan = Math.random() * 1.6 - 0.8
        for (let i = 0; i < n; i++) tone(ctx, out, base, 0.09, 0.008, 'sine', i * 0.13, pan, base * (1.2 + Math.random() * 0.3))
      }),
    )
    stops.push(
      every(22, 34, () => {
        const t = ctx.currentTime
        const o = ctx.createOscillator()
        o.type = 'triangle'
        o.frequency.setValueAtTime(170, t)
        o.frequency.linearRampToValueAtTime(215, t + 6)
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(0.01, t + 3)
        g.gain.linearRampToValueAtTime(0, t + 6.5)
        const f = ctx.createBiquadFilter()
        f.type = 'lowpass'
        f.frequency.value = 600
        o.connect(f).connect(g).connect(out)
        o.start(t)
        o.stop(t + 7)
      }),
    )
  } else if (place === '2046') {
    // hopeful and open: a slowly swelling major chord, organic breath, gentle bells
    const pad = drone(ctx, out, [146.8, 185, 220, 293.7, 329.6], 'triangle', 0.016, 2400)
    later.push(pad.stop)
    const breath = bed(ctx, out, 'bandpass', 700, 0.7, 0.008, false)
    srcs.push(breath.src)
    stops.push(every(6, 10, () => [587.3, 880, 739.9].forEach((f, i) => tone(ctx, reverb, f, 3.5, 0.007, 'sine', i * 0.35))))
  }

  const t = ctx.currentTime
  out.gain.setValueAtTime(0, t)
  out.gain.linearRampToValueAtTime(1, t + 1.6)
  return {
    out,
    stop() {
      const now = ctx.currentTime
      out.gain.cancelScheduledValues(now)
      out.gain.setValueAtTime(out.gain.value, now)
      out.gain.linearRampToValueAtTime(0, now + 1.2)
      stops.forEach((s) => s())
      window.setTimeout(() => {
        later.forEach((s) => s())
        srcs.forEach((s) => {
          try {
            s.stop()
          } catch {
            /* already stopped */
          }
        })
        out.disconnect()
        wet.disconnect()
      }, 1400)
    },
  }
}

/** The SMS keypad: a short beep per key press. */
export function keyBeep(ctx: Ctx, dest: AudioNode) {
  tone(ctx, dest, 1209, 0.07, 0.02, 'square')
}
