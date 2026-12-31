// "I Love You So" by The Walters, as commonly charted with a capo on the
// third fret. Chord names are the shapes held. They sound three frets higher.
export const capo = 3
const open = [40, 45, 50, 55, 59, 64]
const shape = (key: string, name: string, frets: string) => ({
  key,
  name,
  frets,
  // Low string first. Null strings are not struck.
  strings: [...frets].map((f, i) =>
    f === 'x' ? null : open[i] + capo + Number(f),
  ),
})
export const chords = [
  shape('J', 'Am7', 'x02010'),
  shape('K', 'G', '320003'),
  shape('L', 'D', 'xx0232'),
  shape('U', 'B7', 'x21202'),
]
// Six lines of verse lead to the title line, sung over each of the last four.
export const song = [
  { name: 'Verse', lines: 6, chords: [0, 1] },
  { name: 'I love you so', lines: 4, chords: [0, 2, 1, 3] },
]
const steps = song.flatMap((part) =>
  Array.from({ length: part.lines }, (_, line) =>
    part.chords.map((chord, beat) => ({ part, line, chord, beat })),
  ).flat(),
)
export const length = steps.length

// Follows the player's own pace. Strumming the same chord again, or a wrong
// one, always sounds and never loses the place.
export class GuitarGuide {
  step = 0
  rounds = 0
  last = -1
  get place() {
    return steps[this.step]
  }
  get next() {
    return this.place.chord
  }
  strum(code: string) {
    const i = chords.findIndex((c) => 'Key' + c.key === code)
    if (i < 0) return
    this.last = i
    if (i === this.next) {
      this.step = (this.step + 1) % length
      if (!this.step) this.rounds++
    }
    return chords[i]
  }
}
