import type { Evening } from './clock'

const icons = {
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400',
  moon: 'M15.500 4.500a8 8 0 1 0 4 11a7 7 0 0 1-4-11z',
}
// Switches between night and sunrise.
export function sunriseButton(clock: Evening, changed: () => void) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'sunrise-button'
  b.hidden = true
  b.addEventListener('pointerdown', (e) => e.stopPropagation())
  b.addEventListener('click', () => {
    if (clock.dawn) clock.nightfall()
    else clock.sunrise()
    // Hand the keyboard back to the camper.
    b.blur()
    changed()
    update(true)
  })
  document.querySelector('#camp')!.appendChild(b)
  let shown: boolean | undefined
  function update(playing: boolean) {
    if (b.hidden === playing) b.hidden = !playing
    const day = !!clock.dawn
    if (day === shown) return
    shown = day
    const name = day ? 'Night' : 'Sunrise'
    b.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      icons[day ? 'moon' : 'sun'] +
      '"/></svg><span>' +
      name +
      '</span>'
    b.setAttribute('aria-label', day ? 'Back to night' : 'Start the sunrise')
  }
  return {
    update,
    clean: (hide: boolean) => {
      b.style.visibility = hide ? 'hidden' : ''
    },
    destroy: () => b.remove(),
  }
}
