import { touch } from './device.ts'

const tall = 720
// Even pixels keep the centre of the picture on a whole pixel.
export function stageSize(w: number, h: number) {
  const aspect = Math.min(2.6, Math.max(16 / 9, w / Math.max(1, h)))
  return { width: Math.round((tall * aspect) / 2) * 2, height: tall }
}
export function fitted(w: number, h: number) {
  const turned = h > w
  const box = turned ? { w: h, h: w } : { w, h }
  const stage = stageSize(box.w, box.h)
  const scale = Math.min(box.w / stage.width, box.h / stage.height)
  // Close the last pixel or two so no seam shows at the screen edge.
  const near = (size: number, full: number) =>
    full - size < 3 ? full : Math.round(size)
  return {
    turned,
    box,
    stage,
    canvas: {
      w: near(stage.width * scale, box.w),
      h: near(stage.height * scale, box.h),
    },
  }
}

// On a phone the camp always lies in landscape. Held upright, the whole
// stage is laid on its side, so it also works with rotation locked.
export function stage(
  camp: HTMLElement,
  changed: (size: { width: number; height: number }) => void,
) {
  let size = { width: 1280, height: tall }
  if (!touch) return { size, place: () => {} }
  camp.classList.add('touch')
  let canvas: HTMLCanvasElement | undefined
  function place(element = canvas) {
    canvas = element
    const { turned, box, stage, canvas: c } = fitted(innerWidth, innerHeight)
    camp.classList.toggle('turned', turned)
    Object.assign(camp.style, {
      position: 'fixed',
      left: '0',
      top: '0',
      width: box.w + 'px',
      height: box.h + 'px',
      transformOrigin: '0 0',
      transform: turned ? `translateX(${box.h}px) rotate(90deg)` : 'none',
    })
    if (canvas)
      Object.assign(canvas.style, {
        position: 'absolute',
        margin: '0',
        width: c.w + 'px',
        height: c.h + 'px',
        left: (box.w - c.w) / 2 + 'px',
        top: (box.h - c.h) / 2 + 'px',
      })
    if (stage.width !== size.width) {
      size = stage
      if (canvas) changed(size)
    }
  }
  const again = () => place()
  place()
  addEventListener('resize', again)
  addEventListener('orientationchange', () => setTimeout(again, 250))
  document.addEventListener('fullscreenchange', again)
  return {
    get size() {
      return size
    },
    place,
  }
}

// Android can hold the screen sideways once the page is fullscreen. iPhones
// allow neither, and rely on the turned stage above.
// The page goes fullscreen, not the camp: browsers strip the turn from a
// fullscreen element.
export async function goLandscape() {
  try {
    if (!document.fullscreenElement)
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    const o = screen.orientation as ScreenOrientation & {
      lock?: (to: string) => Promise<void>
    }
    await o.lock?.('landscape')
  } catch {
    // Not offered here. The camp is already laid out for it.
  }
}
export const canFullscreen = () =>
  typeof document !== 'undefined' && !!document.fullscreenEnabled
