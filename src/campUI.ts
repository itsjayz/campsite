import { capo, chords } from './guitar'
import { touch } from './device'
import { plain } from './touch'
import type { Evening } from './clock'
import type { CampActions } from './actions'
import { recipes, fuels, type CampState } from './camp'
import { fuel } from './assets/forage'
import type { Walk } from './walk'
import { box } from './crackers'
import { piece } from './assets/crackers'

// Touch players never read key names.
const said = new Map<string, string>()
function words(text: string) {
  if (!touch) return text
  let out = said.get(text)
  if (out === undefined) said.set(text, (out = plain(text)))
  return out
}

export function campUI(
  state: CampState,
  walk: Walk,
  actions: CampActions,
  clock: Evening,
  light: (kind: number) => void,
  interact: () => void,
  nearRocket: () => boolean,
  strum: (code: string) => boolean,
) {
  const root = document.createElement('div')
  root.className = 'camp-ui'
  root.innerHTML = `<div class="prompt"></div><div class="time-note" role="status"></div>
 <section hidden class="guitar-guide" aria-label="Guitar practice"><div class="song">I Love You So · The Walters · Capo ${capo}</div>
 <div class="call" aria-live="polite"></div><div class="bar" aria-hidden="true"></div>
 <div class="frets"></div><small></small></section>
 <section hidden class="pack-list"><small>FIELD KIT</small><h2>Your pack</h2>
 <p>Tent · Bedroll · Chair · Table · Lantern</p><p>Fire pit · Tinder · Kettle · Chai</p>
 <p>Guitar · Bansuri  <kbd>I when seated</kbd></p>
 <p>Torch  <kbd>T</kbd> · Firecrackers  <kbd>C</kbd></p>
 <p>Fetch  <kbd>P</kbd> · Camp cooking  <kbd>K</kbd></p>
 <p>Sleep in the tent  <kbd>Z at night</kbd></p>
 <small>FOREST FINDS</small><p class="items"></p>
 <small class="mode"></small>

 <footer>B or Esc to close</footer></section>
 <section class="fire-kit" hidden><div class="ingredients"></div><p></p></section>
 <section hidden class="fire-kit kitchen"><div class="ingredients"></div><p>Collect berries or mushrooms on the trail · Esc to close</p></section>
 <section class="fire-kit cracker-box" hidden><div class="ingredients"></div><p>4 · Place rocket, then E to light   ·   G repeats   ·   Esc to close</p></section>`
  document.querySelector('#camp')!.appendChild(root)
  if (touch) {
    for (const p of root.querySelectorAll('.fire-kit p, .kitchen p'))
      p.textContent = plain(p.textContent!)
    for (const kit of root.querySelectorAll('.pack-list, .fire-kit')) {
      const shut = document.createElement('button')
      shut.type = 'button'
      shut.className = 'shut'
      shut.textContent = '×'
      shut.setAttribute('aria-label', 'Close')
      shut.onclick = close
      kit.appendChild(shut)
    }
  }
  const guide = root.querySelector<HTMLElement>('.guitar-guide')!
  const call = guide.querySelector('.call')!
  const tips = guide.querySelector('small')!
  const bar = guide.querySelector('.bar')!
  const keys = chords.map(({ key, name, frets }) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.innerHTML =
      '<kbd>' + key + '</kbd><span>' + name + '<i>' + frets + '</i></span>'
    button.setAttribute('aria-label', name)
    button.onclick = (e) => {
      button.blur()
      if (!touch || e.detail === 0) strum('Key' + key)
    }
    if (touch)
      button.onpointerdown = (e) => {
        e.preventDefault()
        strum('Key' + key)
      }
    guide.querySelector('.frets')!.appendChild(button)
    return button
  })
  const prompt = root.querySelector('.prompt')!
  const pack = root.querySelector<HTMLElement>('.pack-list')!
  const fire = root.querySelector<HTMLElement>('.fire-kit')!
  const feedback = fire.querySelector('p')!
  const items = pack.querySelector('.items')!
  function close() {
    state.panel = null
  }
  const note = root.querySelector<HTMLElement>('.time-note')!
  const mode = pack.querySelector<HTMLElement>('.mode')!
  let hideAt = 6
  note.textContent = words(clock.label + '   /   M · Mute')
  function sound(muted: boolean) {
    note.textContent = muted ? 'Sound off' : 'Sound on'
    hideAt = state.time + 1.4
  }
  pack.addEventListener('click', close)
  const buttons = fuels.map((name, i) => {
    const b = document.createElement('button')
    b.innerHTML =
      '<kbd>' +
      (i + 1) +
      '</kbd><canvas width="44" height="32"></canvas>' +
      name
    const c = b.querySelector('canvas')!.getContext('2d')!
    c.translate(22, 16)
    fuel(c, i)
    b.onclick = () => {
      b.blur()
      actions.feed(i)
    }
    fire.querySelector('.ingredients')!.appendChild(b)
    return b
  })
  const kitchen = root.querySelector<HTMLElement>('.kitchen')!
  const meals = recipes.map((name, i) => {
    const b = document.createElement('button')
    b.innerHTML = '<kbd>' + (i + 1) + '</kbd>' + name
    b.onclick = () => {
      b.blur()
      actions.cook(i)
    }
    kitchen.querySelector('.ingredients')!.appendChild(b)
    return b
  })
  const tin = root.querySelector<HTMLElement>('.cracker-box')!
  function strike(kind: number) {
    close()
    light(kind)
  }
  box.forEach((name, i) => {
    const b = document.createElement('button')
    b.innerHTML =
      '<kbd>' +
      (i + 1) +
      '</kbd><canvas width="44" height="32"></canvas>' +
      name
    const c = b.querySelector('canvas')!.getContext('2d')!
    c.translate(22, 28)
    piece(c, i)
    b.onclick = () => {
      b.blur()
      strike(i)
    }
    tin.querySelector('.ingredients')!.appendChild(b)
  })
  function key(code: string) {
    if (actions.busy && !/^Digit[123]$/.test(code)) return
    // Only waking up is possible from inside the bag.
    if (walk.asleep) {
      if (/^(Escape|KeyE|KeyZ)$/.test(code)) state.wake(walk)
      return
    }
    if (code === 'Escape') {
      if (state.panel) close()
      else walk.stand()
    } else if (code === 'KeyB' && state.panel !== 'fire')
      state.panel = state.panel === 'bag' ? null : 'bag'
    else if (code === 'KeyC' && state.panel !== 'fire')
      state.panel = state.panel === 'crackers' ? null : 'crackers'
    else if (code === 'KeyG' && !state.panel) light(-1)
    else if (/^Digit[1-6]$/.test(code) && state.panel === 'crackers')
      strike(Number(code.slice(-1)) - 1)
    else if (code === 'KeyK') state.kitchen(walk)
    else if (state.panel === 'cook' && /^Digit[12]$/.test(code))
      actions.cook(Number(code.slice(-1)) - 1)
    else if (code === 'KeyZ') actions.sleep()
    else if (code === 'KeyR') state.rest(walk)
    else if (code === 'KeyI') state.switchInstrument(walk)
    else if (code === 'KeyE') interact()
    else if (/^Digit[123]$/.test(code) && state.panel === 'fire')
      actions.feed(Number(code.slice(-1)) - 1)
  }
  // The title and opening ride keep the camp interface out of the frame.
  function hold(on: boolean) {
    root.hidden = on
    if (!on) {
      note.textContent = words(clock.label + '   /   M · Mute')
      hideAt = state.time + 6
    }
  }
  function clean(hide: boolean) {
    root.style.visibility = hide ? 'hidden' : ''
  }
  function update() {
    const playing = walk.seated && state.instrument === 'guitar' && !state.panel
    if (guide.hidden === playing) guide.hidden = !playing
    if (playing) {
      const { next, last, rounds, step, place } = state.guide
      const text = words(
        (rounds > 0 && !step
          ? 'Lovely. Once more'
          : place.part.name + ' ' + (place.line + 1) + '/' + place.part.lines) +
          '  ·  ' +
          'Play ' +
          chords[next].key +
          ' for ' +
          chords[next].name,
      )
      const instructions = words(state.hint(walk))
      if (tips.textContent !== instructions) tips.textContent = instructions
      if (call.textContent !== text) {
        call.textContent = text
        bar.innerHTML = place.part.chords
          .map((chord, i) => {
            const mark = i === place.beat ? ' class="now"' : ''
            return '<b' + mark + '>' + chords[chord].name + '</b>'
          })
          .join('')
      }
      keys.forEach((key, i) => {
        key.classList.toggle('next', i === next)
        key.classList.toggle(
          'played',
          i === last && state.time - state.noteAt < 0.32,
        )
      })
    }
    note.hidden = playing || state.time > hideAt || !!state.panel
    prompt.classList.toggle('seated', walk.settled)
    const hint = words(
      playing || actions.busy
        ? ''
        : !state.panel && nearRocket()
          ? 'E  ·  Light rocket'
          : state.hint(walk),
    )
    if (kitchen.hidden === (state.panel === 'cook'))
      kitchen.hidden = state.panel !== 'cook'
    if (!kitchen.hidden)
      meals.forEach((b, i) => {
        b.disabled = !state.canCook(i)
      })
    if (prompt.textContent !== hint) prompt.textContent = hint
    if (pack.hidden === (state.panel === 'bag'))
      pack.hidden = state.panel !== 'bag'
    if (fire.hidden === (state.panel === 'fire'))
      fire.hidden = state.panel !== 'fire'
    if (tin.hidden === (state.panel === 'crackers'))
      tin.hidden = state.panel !== 'crackers'
    if (!pack.hidden) {
      if (mode.textContent !== clock.label) {
        mode.textContent = clock.label
      }
      const counts =
        'Wood bundles  ' +
        state.wood +
        '    ·    Acorns  ' +
        state.acorns +
        '    ·    Berries  ' +
        state.berries +
        '    ·    Mushrooms  ' +
        state.mushrooms
      if (items.textContent !== counts) items.textContent = counts
    }
    if (!fire.hidden) {
      const text = words(
        state.notice ||
          [
            'Choose what to light first',
            'A small flame catches…',
            'The twigs are burning',
          ][state.fire] + '   ·   Esc to leave',
      )
      if (feedback.textContent !== text) feedback.textContent = text
      buttons.forEach((b, i) => b.classList.toggle('used', i < state.fire))
    }
  }
  return { key, update, clean, sound, hold, destroy: () => root.remove() }
}
