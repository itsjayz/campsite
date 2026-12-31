import { Bark } from './bark'
import { shells, lift } from './fireworks'
import { spring, distance, grove } from './trail'
import type { CampState } from './camp'
import type { Walk } from './walk'
import type { Evening } from './clock'
import { beats } from './arrival'
import { pluck, stroke } from './strings'
import type { Bang } from './crackers'

const pan = (x: number) => Math.max(-0.93, Math.min(0.93, x))
const guitarLevel = 0.34
type Channel = {
  gain: GainNode
  filter: BiquadFilterNode
  stereo: StereoPannerNode
  src: AudioBufferSourceNode
}

// The wind, leaves, water, fire and short impacts share one noise buffer.
// They read different stretches through separate filters and envelopes.
export class Soundscape {
  private context?: AudioContext
  private master?: GainNode
  private bark?: Bark
  private noise?: AudioBuffer
  private air!: Channel
  private leaves!: Channel
  private water!: Channel
  private fire!: Channel
  private voices = new Set<AudioBufferSourceNode>()
  private close?: GainNode
  private engine?: { gain: GainNode; stop: (at: number) => void }
  private strings = new Map<number, AudioBuffer>()
  private sounding = 0
  private guitar?: GainNode
  private ringing: (
    | { src: AudioBufferSourceNode; gain: GainNode }
    | undefined
  )[] = []
  private nextSnap = 0
  private nextStep = 0
  private previous = NaN
  private nextMix = 0
  private nextSong = 0
  private nextBurst = 0
  muted = false
  unlock() {
    if (!window.AudioContext) return
    if (!this.context) {
      const c = (this.context = new AudioContext())
      this.master = c.createGain()
      this.master.gain.value = this.muted || document.hidden ? 0 : 2.1
      // Bangs may add up past full scale. Round them off instead of clipping.
      // Everything below the knee passes through untouched.
      const range = 4,
        knee = 0.72
      const input = c.createGain(),
        limit = c.createWaveShaper()
      input.gain.value = 1 / range
      limit.curve = Float32Array.from({ length: 8193 }, (_, i) => {
        const x = (i / 4096 - 1) * range,
          a = Math.abs(x)
        const over = (1 - knee) * Math.tanh((a - knee) / (1 - knee))
        return a <= knee ? x : Math.sign(x) * (knee + over) * 0.98
      })
      this.master.connect(input).connect(limit).connect(c.destination)
      const closeSounds = c.createGain()
      closeSounds.gain.value = 0.57
      closeSounds.connect(this.master)
      this.close = closeSounds
      this.bark = new Bark(c, closeSounds)
      this.noise = c.createBuffer(1, c.sampleRate * 6, c.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      this.air = this.channel('lowpass', 280)
      this.leaves = this.channel('bandpass', 1760)
      this.water = this.channel('bandpass', 740)
      this.fire = this.channel('lowpass', 445)
      this.volume()
    }
    if (this.context.state === 'suspended') void this.context.resume()
  }
  private volume() {
    if (this.context)
      this.master!.gain.setTargetAtTime(
        this.muted || document.hidden ? 0 : 2.1,
        this.context.currentTime,
        0.02,
      )
  }
  toggle() {
    this.muted = !this.muted
    if (this.muted) this.bark?.simmer(false)
    this.volume()
  }
  visibility = () => {
    this.previous = NaN
    if (document.hidden) this.bark?.simmer(false)
    this.volume()
  }
  destroy() {
    if (this.context) void this.context.close()
  }
  // A single-cylinder thump that climbs the ramp, idles and cuts, followed
  // by the stand, the dog landing and the engine ticking as it cools.
  arrival() {
    const c = this.context
    if (!c || this.engine) return
    const t = c.currentTime + 0.05
    const gain = c.createGain(),
      filter = c.createBiquadFilter(),
      stereo = c.createStereoPanner()
    filter.type = 'lowpass'
    filter.Q.value = 2.2
    filter.frequency.setValueAtTime(240, t)
    filter.frequency.linearRampToValueAtTime(430, t + beats.arrive - 0.8)
    filter.frequency.linearRampToValueAtTime(190, t + beats.arrive)
    stereo.pan.setValueAtTime(0.75, t)
    stereo.pan.linearRampToValueAtTime(0.12, t + beats.arrive)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.07, t + 1.2)
    gain.gain.linearRampToValueAtTime(0.2, t + beats.arrive - 0.6)
    gain.gain.linearRampToValueAtTime(0.12, t + beats.arrive)
    gain.gain.setValueAtTime(0.12, t + beats.cut - 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + beats.cut + 0.3)
    filter.connect(gain).connect(stereo).connect(this.master!)
    const oscillators = [
      ['sawtooth', 1, 1],
      ['square', 2, 0.28],
      ['sine', 0.5, 0.9],
    ].map(([type, mult, level]) => {
      const o = c.createOscillator(),
        g = c.createGain()
      o.type = type as OscillatorType
      const f = (v: number) => v * (mult as number)
      o.frequency.setValueAtTime(f(21), t)
      o.frequency.linearRampToValueAtTime(f(27), t + beats.arrive - 1.1)
      o.frequency.linearRampToValueAtTime(f(15), t + beats.arrive)
      o.frequency.linearRampToValueAtTime(f(12.5), t + beats.cut + 0.3)
      g.gain.value = level as number
      o.connect(g).connect(filter)
      o.start(t)
      o.stop(t + beats.cut + 0.4)
      return o
    })
    this.engine = {
      gain,
      stop: (at) => {
        gain.gain.cancelScheduledValues(at)
        gain.gain.setTargetAtTime(0.0001, at, 0.05)
        for (const o of oscillators) o.stop(at + 0.3)
      },
    }
    const at = (s: number) => s - (c.currentTime - t) + 0.05
    this.pulse('highpass', 2600, 0.09, 0.1, 0.002, 0.05, at(beats.stand))
    this.pulse('lowpass', 330, 0.2, 0.1, 0.004, 0.12, at(beats.stand))
    this.pulse('lowpass', 260, 0.16, 0, 0.01, 0.14, at(beats.land))
    this.pulse('bandpass', 1450, 0.04, 0, 0.01, 0.1, at(beats.land + 0.05))
    for (const s of [5.7, 6.8, 7.9])
      this.pulse('bandpass', 3400, 0.025, 0.15, 0.001, 0.03, at(s))
  }
  skipArrival() {
    if (this.context && this.engine) this.engine.stop(this.context.currentTime)
  }
  resetTake() {
    this.skipArrival()
    this.engine = undefined
    this.previous = NaN
    this.nextSnap = this.nextStep = this.nextMix = this.nextSong = this.nextBurst = 0
    this.bark?.simmer(false)
    if (!this.context) return
    const now = this.context.currentTime
    for (const v of this.voices) v.stop(now)
    this.voices.clear()
    this.fire.gain.gain.setTargetAtTime(0, now, 0.02)
  }
  // Work the samples out ahead of the first strum, one per turn, so taking
  // the guitar out never stalls the picture.
  tune(notes: number[]) {
    const c = this.context
    if (!c) return
    const [note, ...rest] = notes
    if (note === undefined) return
    this.sample(note)
    setTimeout(() => this.tune(rest), 30)
  }
  private sample(note: number) {
    let buffer = this.strings.get(note)
    if (!buffer) {
      const c = this.context!
      const wave = pluck(440 * 2 ** ((note - 69) / 12), c.sampleRate, 3.6)
      buffer = c.createBuffer(1, wave.length, c.sampleRate)
      buffer.getChannelData(0).set(wave)
      this.strings.set(note, buffer)
    }
    return buffer
  }
  // Everything the guitar plays, with a trace of the open air around it.
  private get instrument() {
    if (this.guitar) return this.guitar
    const c = this.context!
    const bus = (this.guitar = c.createGain())
    bus.gain.value = guitarLevel
    const air = c.createConvolver(),
      wet = c.createGain()
    const tail = c.createBuffer(2, Math.floor(c.sampleRate * 0.55), c.sampleRate)
    for (let side = 0; side < 2; side++) {
      const d = tail.getChannelData(side)
      let soft = 0
      for (let i = 0; i < d.length; i++) {
        soft += (Math.random() * 2 - 1 - soft) * 0.35
        d[i] = soft * Math.exp((-7 * i) / d.length)
      }
    }
    air.buffer = tail
    wet.gain.value = 0.16
    bus.connect(this.close!)
    bus.connect(air).connect(wet).connect(this.close!)
    return bus
  }
  private rest(string: number, at: number, soft: number) {
    const old = this.ringing[string]
    if (!old) return
    old.gain.gain.setTargetAtTime(0, at, soft)
    old.src.stop(at + soft * 7)
    this.ringing[string] = undefined
  }
  private pick(note: number, string: number, at: number, level: number) {
    const c = this.context!
    // A string can only sound one note, so the new one stops the old.
    this.rest(string, at, 0.006)
    const src = c.createBufferSource(),
      gain = c.createGain(),
      tone = c.createBiquadFilter()
    src.buffer = this.sample(note)
    // Softer strokes are rounder as well as quieter.
    tone.type = 'lowpass'
    tone.frequency.value = 2100 + 3400 * level * level
    tone.Q.value = 0.4
    gain.gain.value = level
    src.connect(tone).connect(gain).connect(this.instrument)
    src.onended = () => gain.disconnect()
    src.start(at)
    this.ringing[string] = { src, gain }
  }
  // One stroke across the held chord. Strings it does not use are muted by
  // the fretting hand.
  strum(strings: readonly (number | null)[], up = false) {
    const c = this.context
    if (!c || this.muted || document.hidden) return
    const t = c.currentTime + 0.004
    strings.forEach((note, i) => {
      if (note === null) this.rest(i, t, 0.05)
    })
    for (const hit of stroke(strings, up))
      this.pick(hit.note, hit.string, t + hit.at, hit.level)
  }
  // Single guitar notes sit in the song's key. The bansuri is a breathy sine with a
  // small glide into the note and a late vibrato. D pentatonic, as in raag
  // Bhoopali: Sa Re Ga Pa Dha.
  note(kind: 'guitar' | 'flute', index: number) {
    const c = this.context
    if (!c || this.muted || document.hidden) return
    if (kind === 'guitar')
      return this.pick(
        [58, 60, 62, 65, 67][index],
        [3, 4, 4, 5, 5][index],
        c.currentTime,
        0.9,
      )
    if (this.sounding > 7) return
    const f = [293.66, 329.63, 369.99, 440, 493.88][index]
    const t = c.currentTime
    const out = c.createGain(),
      stereo = c.createStereoPanner()
    stereo.pan.value = -0.08
    out.connect(stereo).connect(this.close!)
    this.sounding++
    const done = () => {
      this.sounding--
      out.disconnect()
    }
    const o = c.createOscillator(),
      over = c.createOscillator(),
      lfo = c.createOscillator(),
      depth = c.createGain(),
      soft = c.createGain()
    o.type = 'sine'
    over.type = 'triangle'
    o.frequency.setValueAtTime(f * 0.982, t)
    o.frequency.exponentialRampToValueAtTime(f, t + 0.13)
    over.frequency.setValueAtTime(f * 2 * 0.982, t)
    over.frequency.exponentialRampToValueAtTime(f * 2, t + 0.13)
    lfo.frequency.value = 5.1
    depth.gain.setValueAtTime(0, t)
    depth.gain.linearRampToValueAtTime(f * 0.006, t + 0.6)
    lfo.connect(depth)
    depth.connect(o.frequency)
    soft.gain.value = 0.07
    o.connect(out)
    over.connect(soft).connect(out)
    const breath = c.createBufferSource(),
      band = c.createBiquadFilter(),
      air = c.createGain()
    breath.buffer = this.noise!
    band.type = 'bandpass'
    band.frequency.value = f * 2
    band.Q.value = 1.6
    air.gain.setValueAtTime(0.0001, t)
    air.gain.exponentialRampToValueAtTime(0.05, t + 0.05)
    air.gain.exponentialRampToValueAtTime(0.012, t + 0.3)
    breath.connect(band).connect(air).connect(out)
    out.gain.setValueAtTime(0.0001, t)
    out.gain.exponentialRampToValueAtTime(0.2, t + 0.09)
    out.gain.setValueAtTime(0.2, t + 0.75)
    out.gain.exponentialRampToValueAtTime(0.0001, t + 1.25)
    for (const n of [o, over, lfo]) {
      n.start(t)
      n.stop(t + 1.3)
    }
    breath.start(t, Math.random() * 4)
    breath.stop(t + 1.3)
    o.onended = done
  }
  // The tent zip, a run of small teeth, and the rustle of the bag.
  zip(closing: boolean) {
    if (!this.context || this.muted || document.hidden) return
    for (let i = 0; i < 9; i++)
      this.pulse(
        'bandpass',
        (closing ? 1900 : 2900) + (closing ? 130 : -130) * i,
        0.075,
        -0.3,
        0.004,
        0.05,
        0.08 + i * 0.062,
      )
    this.pulse('bandpass', 900, 0.06, -0.3, 0.09, 0.5, closing ? 0.7 : 0)
  }
  // Three simple calls: a falling whistle, a quick trill and a two-note song.
  private song(level: number) {
    const c = this.context!
    const kind = Math.floor(Math.random() * 3),
      base = [2350, 3500, 2850][kind] * (0.94 + Math.random() * 0.14)
    const notes = [2, 6, 3][kind]
    const gap = [0.24, 0.075, 0.17][kind],
      long = [0.17, 0.05, 0.13][kind]
    const t = c.currentTime + 0.02
    const out = c.createGain(),
      stereo = c.createStereoPanner()
    out.gain.value = level * (0.45 + Math.random() * 0.55)
    stereo.pan.value = Math.random() * 1.5 - 0.75
    out.connect(stereo).connect(this.close!)
    const o = c.createOscillator(),
      g = c.createGain()
    o.type = 'sine'
    g.gain.value = 0
    o.connect(g).connect(out)
    for (let i = 0; i < notes; i++) {
      const at = t + i * gap
      const f = base * [1 - i * 0.13, 1 + (i % 2) * 0.09, [1, 1.22, 0.9][i % 3]][kind]
      o.frequency.setValueAtTime(f * 1.06, at)
      o.frequency.exponentialRampToValueAtTime(f * 0.94, at + long)
      g.gain.setValueAtTime(0, at)
      g.gain.linearRampToValueAtTime(1, at + long * 0.25)
      g.gain.linearRampToValueAtTime(0, at + long)
    }
    o.onended = () => out.disconnect()
    o.start(t)
    o.stop(t + notes * gap + 0.1)
  }
  barkAtEdge() {
    if (!this.muted && !document.hidden) this.bark?.play()
  }
  private channel(type: BiquadFilterType, freq: number, loop = true) {
    const c = this.context!
    const src = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      gain = c.createGain(),
      stereo = c.createStereoPanner()
    src.buffer = this.noise!
    src.loop = loop
    filter.type = type
    filter.frequency.value = freq
    filter.Q.value = type === 'bandpass' ? 1.1 : 0.3
    gain.gain.value = 0
    src.connect(filter).connect(gain).connect(stereo).connect(this.master!)
    if (loop) src.start(0, Math.random() * 5)
    return { src, filter, gain, stereo }
  }
  private pulse(
    type: BiquadFilterType,
    freq: number,
    level: number,
    position: number,
    attack: number,
    decay: number,
    delay = 0,
  ) {
    if (this.voices.size >= 36 || level < 0.002) return
    const t = this.context!.currentTime + delay
    const { src, filter, gain, stereo } = this.channel(type, freq, false)
    stereo.pan.value = pan(position)
    filter.frequency.setValueAtTime(freq, t)
    filter.frequency.exponentialRampToValueAtTime(freq * 0.46, t + decay)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level, t + attack)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + attack + decay)
    this.voices.add(src)
    src.onended = () => this.voices.delete(src)
    src.start(t, Math.random() * 2.5)
    src.stop(t + attack + decay + 0.01)
  }
  // A shell opening beyond the lake. Distance takes the sharp edge off, so it
  // is a dull, wide boom that rolls away, then comes back off the slopes.
  private distant(level: number, position: number) {
    if (level < 0.01) return
    const c = this.context!,
      t = c.currentTime
    this.pulse('lowpass', 210, 3.1 * level, position, 0.04, 2.5)
    this.pulse('lowpass', 430, 0.9 * level, position, 0.022, 0.5)
    this.pulse('lowpass', 150, 1.7 * level, -position * 0.6, 0.22, 3, 0.55)
    const o = c.createOscillator(),
      gain = c.createGain(),
      stereo = c.createStereoPanner()
    o.type = 'sine'
    o.frequency.setValueAtTime(82, t)
    o.frequency.exponentialRampToValueAtTime(38, t + 0.5)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.34 * level, t + 0.035)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.3)
    stereo.pan.value = pan(position) * 0.4
    o.connect(gain).connect(stereo).connect(this.master!)
    o.onended = () => stereo.disconnect()
    o.start(t)
    o.stop(t + 1.32)
    // The guitar gives way a little, then comes back.
    if (!this.guitar) return
    const g = this.guitar.gain
    g.cancelScheduledValues(t)
    g.setTargetAtTime(guitarLevel * (1 - 0.3 * Math.min(1, level)), t, 0.03)
    g.setTargetAtTime(guitarLevel, t + 0.3, 0.25)
  }
  // Short shaped bursts for the firecrackers, on the shared noise buffer.
  crackers(bangs: Bang[], listener: number) {
    if (!this.context || this.muted || document.hidden) return
    for (const { sound, level, x } of bangs) {
      const at = (x - listener) / 330
      if (sound === 'light')
        this.pulse('highpass', 3100, 0.08 * level, at, 0.03, 0.22)
      else if (sound === 'fizz')
        this.pulse(
          'highpass',
          3600 + Math.random() * 1700,
          0.17 * level,
          at,
          0.02,
          0.09,
        )
      else if (sound === 'whirr')
        this.pulse(
          'bandpass',
          1500 + Math.random() * 1300,
          0.24 * level,
          at,
          0.012,
          0.06,
        )
      else if (sound === 'crack') {
        this.pulse('highpass', 1500, 0.5 * level, at, 0.001, 0.06)
        this.pulse('lowpass', 620, 1.3 * level, at, 0.001, 0.12)
      } else this.distant(level, at)
    }
  }
  update(w: Walk, state: CampState, clock: Evening, gust: number) {
    const c = this.context
    if (!c || document.hidden || this.muted) {
      this.previous = NaN
      return
    }
    const now = c.currentTime
    if (now < this.nextMix) return
    this.nextMix = now + 0.04
    const p = w.player,
      t = state.time
    // Canvas walls take the edge off everything outside.
    const hush = w.asleep ? 0.5 : 1
    const exposure = 0.64 + 0.36 * Math.min(1, distance(p, grove) / 315)
    const breeze =
      exposure *
      (0.68 +
        0.18 * Math.sin(t * 0.64) +
        0.12 * Math.sin(t * 1.73) +
        gust * 0.58)
    function mix(ch: Channel, level: number, position: number, hz: number) {
      ch.gain.gain.setTargetAtTime(level * hush, now, 0.16)
      ch.stereo.pan.setTargetAtTime(pan(position), now, 0.17)
      ch.filter.frequency.setTargetAtTime(hz * (w.asleep ? 0.62 : 1), now, 0.23)
    }
    mix(this.air, 0.26 * breeze, Math.sin(0.35 * t) * 0.42, 164 + breeze * 233)
    mix(
      this.leaves,
      0.012 * breeze + 0.022 * gust,
      Math.sin(0.71 * t) * 0.6,
      1280 + 680 * breeze,
    )
    mix(
      this.water,
      0.16 * Math.max(0, 1 - distance(p, spring) / 431) ** 2,
      (spring.x - p.x) / 250,
      1070 + 83 * Math.sin(t),
    )
    // Birds answer the first light, then settle into the morning.
    const { dawn } = clock
    if (dawn && dawn.age > 9 && now >= this.nextSong) {
      const chorus = Math.min(1, (dawn.age - 9) / 22) * (1 - 0.45 * dawn.day)
      this.nextSong = now + 0.35 + Math.random() * (3.6 - 2.5 * chorus)
      this.song((0.022 + 0.04 * chorus) * hush)
    }
    if (!w.settled && p.moving && now >= this.nextStep) {
      this.nextStep = now + 0.325
      this.pulse(
        'bandpass',
        1120 + Math.random() * 950,
        0.047,
        Math.random() * 0.32 - 0.16,
        0.024,
        0.21,
      )
      this.pulse('lowpass', 405, 0.13, 0, 0.014, 0.17)
    }
    const seconds = clock.sky.seconds
    if (seconds > this.previous && seconds - this.previous < 0.32) {
      for (const s of shells) {
        if (s.at > seconds) break
        const arrival = s.at + s.delay
        if (arrival <= this.previous || arrival > seconds) continue
        // Crowded shells melt into one roll instead of piling up.
        if (s.fan || s.at > clock.sky.last + lift || now < this.nextBurst)
          continue
        this.nextBurst = now + 0.2
        const dir = (s.x - p.x) / 580
        const level =
          Math.min(1.2, s.radius / 90) *
          (1 - 0.55 * Math.min(1, Math.abs(dir))) *
          (p.y > 600 ? 0.5 : 1)
        this.distant(0.8 * level * hush, dir)
      }
    }
    this.previous = seconds
    this.bark!.simmer(
      (state.kettle === 'heating' || state.cooking > 0) &&
        state.fire === 3 &&
        state.atCamp(w),
    )
    if (!w.site) return
    const heat =
      [0, 0.16, 0.5, 1][state.fire] *
      state.blaze *
      Math.max(0, 1 - distance(w.site, p) / 399) ** 2
    const dir = (w.site.x - p.x) / 234
    mix(
      this.fire,
      heat * (0.23 + 0.05 * Math.sin(t * 4.3)),
      dir,
      431 + 54 * Math.sin(t * 1.4),
    )
    if (heat > 0.02 && now > this.nextSnap) {
      this.nextSnap = now + 0.055 + Math.random() ** 2 * 0.51
      const level = heat * (0.08 + 0.29 * Math.random())
      const side = dir + Math.random() * 0.25 - 0.125
      this.pulse(
        'bandpass',
        850 + Math.random() * 2850,
        level,
        side,
        0.001,
        0.035 + Math.random() * 0.1,
      )
      if (Math.random() < 0.38)
        this.pulse('highpass', 2460, level * 0.29, side, 0.001, 0.043, 0.027)
    }
  }
}
