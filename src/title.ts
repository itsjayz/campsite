import { touch } from './device'

// One gesture enters camp and unlocks sound. No loading screen follows.
export function title(enter: () => void) {
  const root = document.createElement('div')
  root.className = 'title'
  root.innerHTML = `<div class="card"><small>31 DECEMBER · INDIA</small>
<h1>New Year’s Camp</h1>
<p>A quiet evening above a mountain lake, with your dog.</p>
<button type="button">Enter camp</button>
<footer>Headphones on · ${touch ? '' : 'Keyboard · '}Midnight IST</footer></div>`
  document.querySelector('.loading')?.remove()
  document.querySelector('#camp')!.appendChild(root)
  const button = root.querySelector('button')!
  button.onclick = () => enter()
  return {
    focus: () => button.focus({ preventScroll: true }),
    leave() {
      root.classList.add('leaving')
      setTimeout(() => root.remove(), 900)
    },
  }
}
