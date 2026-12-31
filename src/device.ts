// Phones and tablets get touch controls and a full-width landscape stage.
// ?touch=1 or ?touch=0 overrides detection for review on a desktop.
const query =
  typeof location === 'undefined'
    ? null
    : new URLSearchParams(location.search).get('touch')
export const touch =
  query === '1' ||
  (query !== '0' &&
    typeof matchMedia === 'function' &&
    matchMedia('(hover: none) and (pointer: coarse)').matches)
