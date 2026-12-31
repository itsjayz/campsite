// A pair of descending, filtered pulses form a single short warning call.
export class Bark {
  private audio: AudioContext
  private output: AudioNode
  constructor(c: AudioContext, output: AudioNode) {
    this.audio = c
    this.output = output
  }
  private bubbles?: AudioBufferSourceNode
  simmer(active: boolean) {
    const c = this.audio
    if (!active) {
      this.bubbles?.stop()
      this.bubbles = undefined
      return
    }
    if (this.bubbles) return
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const wave = buf.getChannelData(0)
    for (let i = 0; i < wave.length; i++) wave[i] = (Math.random() - 0.5) * 0.11
    for (let k = 0; k < 46; k++) {
      const start = Math.floor(Math.random() * (wave.length - 2500))
      const f = 180 + Math.random() * 530
      for (let i = 0; i < 2400; i++) {
        const t = i / c.sampleRate
        wave[start + i] +=
          0.055 * Math.exp(-74 * t) * Math.sin(6.28 * f * t * (1 + 5 * t))
      }
    }
    const sound = (this.bubbles = c.createBufferSource())
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 1850
    sound.buffer = buf
    sound.loop = true
    sound.connect(filter).connect(this.output)
    sound.start()
  }
  play() {
    const c = this.audio
    const t = c.currentTime
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 780
    filter.Q.value = 1.2
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.exponentialRampToValueAtTime(0.18, t + 0.016)
    gain.gain.exponentialRampToValueAtTime(0.055, t + 0.085)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.21)
    filter.connect(gain).connect(this.output)
    for (const f of [286, 315]) {
      const voice = c.createOscillator()
      voice.type = 'sawtooth'
      voice.frequency.setValueAtTime(f * 0.68, t)
      voice.frequency.exponentialRampToValueAtTime(f, t + 0.035)
      voice.frequency.exponentialRampToValueAtTime(f * 0.43, t + 0.19)
      voice.connect(filter)
      voice.start(t)
      voice.stop(t + 0.22)
    }
  }
}
