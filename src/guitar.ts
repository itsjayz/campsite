// Open-position guitar voicings, low string first. No automatic playback.
export const chords = [
  { key: 'J', name: 'C', strings: [48, 52, 55, 60, 64] },
  { key: 'K', name: 'Am', strings: [45, 52, 57, 60, 64] },
  { key: 'L', name: 'Dm', strings: [50, 57, 62, 65] },
  { key: 'U', name: 'G', strings: [43, 47, 50, 55, 59, 67] },
] as const
export class GuitarGuide {
  next = 0
  rounds = 0
  last = -1
  strum(code: string) {
    const i = chords.findIndex((c) => 'Key' + c.key === code)
    if (i < 0) return
    this.last = i
    if (i === this.next) {
      this.next = (i + 1) % chords.length
      if (!this.next) this.rounds++
    }
    return chords[i]
  }
}
