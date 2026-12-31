import type { CampActions } from './actions'
import type { CampState } from './camp'
import type { Torch } from './torch'
import type { Walk } from './walk'
import { offer, thumb, unturn, type Act, type Icon } from './touch'

// Small line icons on a 24 px grid.
const art: Record<Icon | 'sound' | 'mute' | 'full', string> = {
  hand: 'M8 12V6.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v6V7a1.5 1.5 0 0 1 3 0v7c0 4-2 6-5 6s-4.500-1.500-7-6c-.7-1.500 1-2.500 2-1.200z',
  pack: 'M7 9a5 5 0 0 1 10 0v10H7zM10 4.500V3h4v1.500M7 13H5v5h2M17 13h2v5h-2M10 13h4v3h-4z',
  tent: 'M12 5 3 19h18zM12 10l-4 9M12 10l4 9M10.500 3 12 5l1.500-2',
  bed: 'M4 17V9M4 14h16v3M20 14c0-2-1-3-3-3H9v3M6.500 11.500h.1',
  chair: 'M7 4v9h9M7 13l-1 7M16 13l1 7M16 13V9M9 17h6',
  fire: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.500 1 2 1.500 2C10.500 8 10.500 5 12 3zM5 21h14',
  log: 'M4 15l12-7 4 4.500L8 20zM4 15a2.600 2.600 0 0 0 4 5M11 11l-2-4',
  cup: 'M5 10h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 12h2a2 2 0 0 1 0 4h-2M8.500 7c-1-1.500 1-2 0-4M12.500 7c-1-1.500 1-2 0-4',
  pan: 'M3 13h12a6 4 0 0 1-12 0zM15 13l6-3M7 9.500c-1-1.500 1-2 0-4M11 9.500c-1-1.500 1-2 0-4',
  rocket: 'M12 3l3 4v7H9V7zM9 11l-2 4h2M15 11l2 4h-2M12 14v7',
  torch: 'M4 10h7l4-3v10l-4-3H4zM18 8l2-1.500M18.500 12H21M18 16l2 1.500',
  ball: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M6.500 6.500c4 3 4 8 0 11M17.500 6.500c-4 3-4 8 0 11',
  guitar:
    'M20 4l-8 8M18 3l3 3M12.500 9.500c-2-1-4 0-4.500 2-3 0-5 3-3.500 6s5.500 3 7 0c.3-1 .5-1.500 1-2 1.500-.8 2.500-3 1-5M9 15h.1',
  flute: 'M3 18 19 4l2 2L5 20zM9 13.500h.1M12 11h.1M15 8.300h.1',
  stand:
    'M12 3.500a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600M12 9v6M8 11l4-2 4 2M12 15l-3 6M12 15l3 6',
  moon: 'M15.500 4.500a8 8 0 1 0 4 11a7 7 0 0 1-4-11zM5 5h3.500L5 9h3.500',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400',
  sound: 'M4 10v4h3l5 4V6l-5 4zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  mute: 'M4 10v4h3l5 4V6l-5 4zM16 9.500l5 5M21 9.500l-5 5',
  full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
}
const svg = (icon: keyof typeof art) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${art[icon]}"/></svg>`

export function touchControls(o: {
  state: CampState
  walk: Walk
  actions: CampActions
  torch: Torch
  press: (code: string) => void
  nearRocket: () => boolean
  muted: () => boolean
  fullscreen?: () => void
}) {
  const camp = document.querySelector<HTMLElement>('#camp')!
  const root = document.createElement('div')
  root.className = 'touch-ui'
  root.innerHTML = `<div class="stick-zone" aria-hidden="true"><div class="stick-base"><i></i></div></div>
<div class="seat"></div><div class="near"></div><div class="tools"></div><div class="main"></div>
<div class="notes" role="group" aria-label="Bansuri notes"></div><div class="corner"></div>`
  camp.appendChild(root)
  const part = (name: string) => root.querySelector<HTMLElement>('.' + name)!

  // Act on touch-down. A click without a pointer comes from a keyboard or a
  // screen reader, which send no pointer events.
  function button(
    html: string,
    name: string,
    run: () => void,
    parent: Element,
  ) {
    const b = document.createElement('button')
    b.type = 'button'
    b.innerHTML = html
    b.setAttribute('aria-label', name)
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      e.stopPropagation()
      if (e.button) return
      b.classList.add('down')
      run()
    })
    for (const end of ['pointerup', 'pointercancel', 'pointerleave'])
      b.addEventListener(end, () => b.classList.remove('down'))
    b.addEventListener('click', (e) => {
      if (e.detail === 0) run()
    })
    parent.appendChild(b)
    return b
  }

  const stick = { x: 0, y: 0 }
  const zone = part('stick-zone'),
    base = part('stick-base'),
    knob = base.querySelector('i')!
  const radius = 44
  let thumbId = -1,
    from = { x: 0, y: 0 }
  function release() {
    stick.x = stick.y = 0
    if (thumbId < 0) return
    const id = thumbId
    thumbId = -1
    if (zone.hasPointerCapture(id)) zone.releasePointerCapture(id)
    base.classList.remove('held')
    base.style.left = base.style.top = base.style.bottom = ''
    knob.style.transform = ''
  }
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    if (thumbId >= 0 || e.button) return
    thumbId = e.pointerId
    zone.setPointerCapture(e.pointerId)
    from = { x: e.clientX, y: e.clientY }
    const r = zone.getBoundingClientRect()
    const turned = camp.classList.contains('turned')
    base.style.left = (turned ? e.clientY - r.top : e.clientX - r.left) + 'px'
    base.style.top = (turned ? r.right - e.clientX : e.clientY - r.top) + 'px'
    base.style.bottom = 'auto'
    base.classList.add('held')
  })
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== thumbId) return
    const { x, y } = unturn(
      e.clientX - from.x,
      e.clientY - from.y,
      camp.classList.contains('turned'),
    )
    const k = Math.min(1, radius / (Math.hypot(x, y) || 1))
    knob.style.transform = `translate(${x * k}px, ${y * k}px)`
    Object.assign(stick, thumb(x, y, radius))
  })
  for (const end of [
    'pointerup',
    'pointercancel',
    'lostpointercapture',
  ] as const)
    zone.addEventListener(end, (e) => {
      if (e.pointerId === thumbId) release()
    })
  const hiddenPage = () => {
    if (document.hidden) release()
  }
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', hiddenPage)

  const corner = part('corner')
  const skip = button(
    'Skip',
    'Skip the ride in',
    () => o.press('Escape'),
    corner,
  )
  skip.className = 'skip'
  const pack = button(svg('pack'), 'Open pack', () => o.press('KeyB'), corner)
  const sound = button(
    svg('sound'),
    'Mute sound',
    () => o.press('KeyM'),
    corner,
  )
  // Fullscreen needs a finished gesture on some browsers, so it waits for click.
  let full: HTMLButtonElement | undefined
  if (o.fullscreen) {
    full = document.createElement('button')
    full.type = 'button'
    full.innerHTML = svg('full')
    full.setAttribute('aria-label', 'Fullscreen')
    full.onclick = () => o.fullscreen!()
    corner.appendChild(full)
  }
  const notes = part('notes')
  for (let i = 1; i <= 5; i++)
    button(String(i), 'Note ' + i, () => o.press('Digit' + i), notes)

  // Reuse buttons in place, so a held finger never loses its target.
  function group(name: string, round: boolean) {
    const box = part(name)
    const slots: { b: HTMLButtonElement; act?: Act; key: string }[] = []
    return (acts: (Act | null)[]) => {
      acts.forEach((act, i) => {
        const slot = (slots[i] ??= (() => {
          const made: (typeof slots)[number] = { b: null!, key: '-' }
          made.b = button('', '', () => made.act && o.press(made.act.code), box)
          return made
        })())
        slot.act = act ?? undefined
        const key = act ? act.icon + act.label + act.name + !!act.on : ''
        if (slot.key === key) return
        slot.key = key
        slot.b.hidden = false
        slot.b.disabled = !act
        slot.b.innerHTML = act
          ? svg(act.icon) + '<span>' + act.label + '</span>'
          : round
            ? svg('hand')
            : ''
        slot.b.setAttribute('aria-label', act?.name ?? 'Nothing to do here')
        slot.b.classList.toggle('on', !!act?.on)
        if (act?.on !== undefined)
          slot.b.setAttribute('aria-pressed', String(act.on))
        else slot.b.removeAttribute('aria-pressed')
      })
      for (const slot of slots.slice(acts.length)) {
        if (slot.key === 'off') continue
        slot.key = 'off'
        slot.act = undefined
        slot.b.hidden = true
      }
    }
  }
  const main = group('main', true),
    near = group('near', false),
    tools = group('tools', false),
    seat = group('seat', false)
  const show = (el: HTMLElement, on: boolean) => {
    if (el.hidden === on) el.hidden = !on
  }
  let silent: boolean | undefined

  function update(phase: 'title' | 'arrival' | 'play') {
    const { state, walk, actions, torch } = o
    const play = phase === 'play',
      free = play && !state.panel
    show(root, phase === 'arrival' || free)
    show(skip, phase === 'arrival')
    show(pack, play)
    show(sound, play)
    if (full) show(full, play)
    show(zone, free && !walk.settled)
    if (!free || walk.settled) release()
    const quiet = o.muted()
    if (quiet !== silent) {
      silent = quiet
      sound.innerHTML = svg(quiet ? 'mute' : 'sound')
      sound.setAttribute('aria-label', quiet ? 'Unmute sound' : 'Mute sound')
    }
    if (!free) {
      main([])
      near([])
      tools([])
      seat([])
      show(notes, false)
      return
    }
    const next = offer(state, walk, {
      busy: actions.busy,
      nearRocket: o.nearRocket(),
      torch: torch.on,
    })
    root.classList.toggle('seated', walk.settled)
    main(walk.settled ? [] : [next.main])
    near(next.near)
    tools(next.tools)
    seat(next.seat)
    show(notes, next.notes)
  }
  update('title')
  return {
    stick,
    update,
    clean(hidden: boolean) {
      root.style.visibility = hidden ? 'hidden' : ''
      if (hidden) release()
    },
    destroy() {
      release()
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', hiddenPage)
      root.remove()
    },
  }
}
