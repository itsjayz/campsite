import { program } from './gl'
import { pathPoint } from './assets/steps'
import { halfWidth, lateral, projected, rises } from './elevation'
import { random } from './pixels'
import {
  bike,
  bottom,
  east,
  paths,
  pines,
  rim,
  rocks,
  spring,
  west,
} from './trail'
import { ramp } from './arrival'
import type { Point } from './world'

const { sin, cos, hypot, min, max, floor } = Math
const STRIDE = 5

// Root positions for every blade on the mountain, sorted by projected height
// so any camera view is one contiguous range of instances.
function scatter() {
  const cell = 24
  const tracks = new Map<number, [number, number, number][]>()
  const cellKey = (a: number, b: number) => (a + 500) * 1000 + b + 500
  const mark = (x: number, y: number, w: number) => {
    const key = cellKey(floor(x / cell), floor(y / cell))
    const list = tracks.get(key)
    if (list) list.push([x, y, w])
    else tracks.set(key, [[x, y, w]])
  }
  for (const [n, path] of paths.entries())
    for (let i = 0; i < path.length - 1; i++)
      for (let j = 0; j < 24; j++) {
        const p = pathPoint(path, i, j / 24)
        mark(p.x, p.y, n > 5 ? 11 : p.y < 400 ? 22 : 34)
      }
  for (let i = 0; i < ramp.length - 1; i++)
    for (let j = 0; j < 30; j++) {
      const f = j / 30
      mark(
        ramp[i][0] + (ramp[i + 1][0] - ramp[i][0]) * f,
        ramp[i][1] + (ramp[i + 1][1] - ramp[i][1]) * f,
        22,
      )
    }
  // 0 in the middle of a track, 1 clear of it.
  const clear = (x: number, y: number) => {
    let best = 1
    const a = floor(x / cell),
      b = floor(y / cell)
    for (let i = a - 2; i <= a + 2; i++)
      for (let j = b - 2; j <= b + 2; j++)
        for (const [u, v, w] of tracks.get(cellKey(i, j)) ?? []) {
          const reach = w * 0.8 + 14
          if (Math.abs(x - u) >= reach) continue
          const d = hypot(x - u, (y - v) / 0.62) - w * 0.8
          if (d < 14) best = min(best, max(0, d / 14))
        }
    return best
  }
  const r = random(9091)
  const blades: [number, number, number, number, number][] = []
  for (let y = 24; y < 1880; y += 4.6) {
    const left = west(y) + 5,
      right = east(y) - 5
    for (let x = left; x < right; x += 4.4) {
      const u = x + r(4.4),
        v = y + r(4.6)
      if (v < rim(u) + 3 || v > bottom(u) - 5) continue
      // Broad drifts of tall straw, with shorter and greener hollows.
      const drift =
        0.5 +
        0.22 * sin(u / 87 + 1.3 * sin(v / 71)) +
        0.18 * cos(v / 49 - u / 133) +
        0.12 * sin(u / 29 + v / 37)
      if (r() > 0.5 + drift * 0.6) continue
      if (
        rises.some(
          (s) =>
            v > s.top - 5 && v < s.foot + 5 && lateral(s, u) < halfWidth + 9,
        )
      )
        continue
      if (hypot((u - spring.x) / 66, (v - spring.y - 20) / 72) < 1) continue
      const lot = hypot((u - bike.x + 20) / 160, (v - bike.y + 4) / 72)
      if (
        lot < 0.94 ||
        rocks.some(([a, b, w, h]) => hypot((u - a) / w, (v - b) / h) < 1)
      )
        continue
      const open = min(clear(u, v), (lot - 0.94) * 5)
      if (open <= 0.04 || r() > 0.25 + open) continue
      const shade = pines.some(([a, b]) => hypot(u - a, (v - b) / 0.5) < 46)
        ? 0.62
        : 1
      const h = (6 + 11 * drift + r(6)) * (0.35 + 0.65 * open) * shade
      const p = projected({ x: u, y: v })
      blades.push([p.x, p.y, h, drift + r(0.44) - 0.22, r(6.283)])
    }
  }
  blades.sort((a, b) => a[1] - b[1])
  const data = new Float32Array(blades.length * STRIDE)
  blades.forEach((blade, i) => data.set(blade, i * STRIDE))
  return data
}

const VERT = `
layout(location=0) in vec2 corner;
layout(location=1) in vec4 blade;
layout(location=2) in float phase;
uniform vec4 view; uniform float time, flip; uniform vec4 actors; uniform vec3 camp;
out vec3 tint;
float gustAt(vec2 p){
  // Two trains of gusts roll across the slope from the west.
  float a = sin(dot(p, vec2(.0105,.0042)) - time*1.45 + 1.4*sin(p.y*.008 + time*.21));
  float b = sin(dot(p, vec2(.021,-.012)) - time*2.3 + 1.1*sin(p.x*.006));
  float g = smoothstep(.15,1.,a*.72+b*.34);
  return g;
}
void main(){
  vec2 root = blade.xy; float h = blade.z, v = corner.y;
  float g = gustAt(root);
  float sway = .1 + .1*sin(time*2.1 + phase + root.x*.03) + .05*sin(time*5.3 + phase*3.);
  float lean = sway + .78*g + .22*sin(phase*7.);
  // Grass trodden flat around the hearth and tent.
  vec2 c = (root - camp.xy)/vec2(168.,104.);
  float flat_ = camp.z*(1.-smoothstep(.62,1.05,length(c)));
  h *= 1.-.86*flat_;
  // Legs part the blades.
  for(int i=0;i<2;i++){
    vec2 a = i==0 ? actors.xy : actors.zw;
    vec2 d = (root-a)/vec2(1.,.62);
    float near = 1.-smoothstep(4.,19.,length(d));
    lean += sign(d.x+.01)*near*1.1; h *= 1.-.35*near;
  }
  vec2 p = root;
  p.x += lean*h*v*v + corner.x*(1.15*(1.-v)+.22);
  p.y -= h*v*(1.-.3*min(1.,abs(lean))*v);
  vec2 q = (p-view.xy)/view.zw;
  gl_Position = vec4(q.x*2.-1., (1.-q.y*2.)*flip, 0., 1.);
  float tone = clamp(blade.w,0.,1.);
  vec3 low = mix(vec3(.17,.22,.2), vec3(.27,.26,.2), tone);
  vec3 high = mix(vec3(.38,.45,.29), vec3(.74,.65,.42), tone);
  tint = mix(low, high, v*(.72+.28*sin(phase*5.)));
  tint += v*g*vec3(.17,.15,.09);
}`
const FRAG = `in vec3 tint; out vec4 o; void main(){ o = vec4(tint,1.); }`

export type Meadow = ReturnType<typeof grass>
export const PATCH = { w: 96, h: 56 }
let roots: Float32Array | undefined
// With a shared context the blades go straight into a texture the game can
// draw. Otherwise they get a canvas of their own to copy from.
export function grass(
  width: number,
  height: number,
  zoom: number,
  shared?: { gl: WebGL2RenderingContext; texture: () => WebGLTexture },
) {
  const canvas = document.createElement('canvas')
  const pw = Math.round(PATCH.w * zoom),
    ph = Math.round(PATCH.h * zoom)
  if (!shared) {
    canvas.width = width
    canvas.height = height + ph
  }
  const gl =
    shared?.gl ?? canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!gl) return
  // Same multisampling as a canvas with antialias on, resolved by a blit.
  let smooth: WebGLFramebuffer | undefined,
    flat: WebGLFramebuffer | undefined,
    samples: WebGLRenderbuffer | undefined
  function fit(w: number, h: number) {
    width = w
    height = h
    if (!shared || !gl) return
    smooth ??= gl.createFramebuffer()!
    flat ??= gl.createFramebuffer()!
    samples ??= gl.createRenderbuffer()!
    gl.bindRenderbuffer(gl.RENDERBUFFER, samples)
    gl.renderbufferStorageMultisample(
      gl.RENDERBUFFER,
      Math.min(4, gl.getParameter(gl.MAX_SAMPLES)),
      gl.RGBA8,
      w,
      h + ph,
    )
    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth)
    gl.framebufferRenderbuffer(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.RENDERBUFFER,
      samples,
    )
    gl.bindFramebuffer(gl.FRAMEBUFFER, flat)
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      shared.texture(),
      0,
    )
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  fit(width, height)
  const { p, u } = program(gl, VERT, FRAG)
  const data = (roots ??= scatter())
  const count = data.length / STRIDE
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  // One blade: a tapering strip with three joints, shared by every instance.
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, 0, 1, 0, -1, 0.4, 1, 0.4, -1, 0.75, 1, 0.75, 0, 1]),
    gl.STATIC_DRAW,
  )
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const instances = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, instances)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  for (const i of [1, 2]) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribDivisor(i, 1)
  }
  const find = (y: number) => {
    let a = 0,
      b = count
    while (a < b) {
      const m = (a + b) >> 1
      if (data[m * STRIDE + 1] < y) a = m + 1
      else b = m
    }
    return a
  }
  let drawn = 0
  function range(y0: number, y1: number) {
    const from = find(y0),
      n = find(y1) - from
    if (n <= 0) return
    gl!.vertexAttribPointer(
      1,
      4,
      gl!.FLOAT,
      false,
      STRIDE * 4,
      from * STRIDE * 4,
    )
    gl!.vertexAttribPointer(
      2,
      1,
      gl!.FLOAT,
      false,
      STRIDE * 4,
      from * STRIDE * 4 + 16,
    )
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 7, n)
    drawn += n
  }
  return {
    canvas,
    count,
    resize: fit,
    patch: { w: pw, h: ph },
    get drawn() {
      return drawn
    },
    // The last strip of the canvas holds the few blades standing in front of
    // each walker's boots, drawn over their sprites.
    draw(
      view: { x: number; y: number; width: number; height: number },
      time: number,
      walkers: [Point, Point],
      site?: Point,
    ) {
      drawn = 0
      gl.useProgram(p)
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, instances)
      gl.enable(gl.SCISSOR_TEST)
      gl.disable(gl.BLEND)
      if (shared) gl.bindFramebuffer(gl.FRAMEBUFFER, smooth!)
      gl.uniform1f(u('flip'), shared ? -1 : 1)
      gl.uniform1f(u('time'), time)
      const [a, b] = walkers
      gl.uniform4f(u('actors'), a.x, a.y, b.x, b.y)
      gl.uniform3f(
        u('camp'),
        site ? site.x - 12 : 0,
        site ? site.y - 24 : 0,
        site ? 1 : 0,
      )
      const pass = (x: number, y: number, w: number, h: number) => {
        gl.viewport(x, y, w, h)
        gl.scissor(x, y, w, h)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      pass(0, shared ? 0 : ph, width, height)
      gl.uniform4f(u('view'), view.x, view.y, view.width, view.height)
      range(view.y - 4, view.y + view.height + 26)
      walkers.forEach((w, i) => {
        pass(i * pw, shared ? height : 0, pw, ph)
        gl.uniform4f(
          u('view'),
          w.x - PATCH.w / 2,
          w.y - PATCH.h + 16,
          PATCH.w,
          PATCH.h,
        )
        range(w.y + 1, w.y + 9)
      })
      gl.bindVertexArray(null)
      if (!shared) return
      gl.disable(gl.SCISSOR_TEST)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth!)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat!)
      const all = [0, 0, width, height + ph] as const
      gl.blitFramebuffer(...all, ...all, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0])
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    },
  }
}
