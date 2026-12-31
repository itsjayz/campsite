import type Phaser from 'phaser'
import { program } from './gl'

// Everything Phaser draws passes through here once per frame: night grading,
// a coloured light map and bloom from emissive pixels. It never bends the
// picture, so uprights stay upright. Without WebGL2 the plain canvas still shows.
export type Lamp = {
  x: number
  y: number
  r: number
  color: string
  a: number
  // A beam points along angle with a half-width of spread radians.
  angle?: number
  spread?: number
}
export type Grade = {
  camper: Phaser.GameObjects.Image
  view: { x: number; y: number; width: number; height: number }
  night: number
  deep: number
  flash: [number, number, number]
  time: number
}
const QUAD = `out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); uv=p*.5+.5; gl_Position=vec4(p,0.,1.);}`
const LIT = `
uniform sampler2D scene, lamps; uniform vec4 view; uniform float night, deep, time; uniform vec3 flash;
float cloud(vec2 p){
  p += vec2(time*9., time*2.);
  return smoothstep(.1,.95, sin(p.x*.0061+1.7*sin(p.y*.0047))*sin(p.y*.0083+1.2*cos(p.x*.0039))+.25*sin(p.x*.017-p.y*.013));
}
vec3 lit(vec2 s){
  vec2 t = vec2(s.x, 1.-s.y);
  vec3 c = texture(scene, t).rgb;
  vec2 w = view.xy + s*view.zw;
  float ground = smoothstep(-30., 40., w.y), water = smoothstep(-60., -44., w.y)*(1.-ground);
  vec3 sky = mix(vec3(.96), vec3(.74,.78,.9), deep);
  vec3 lake = mix(vec3(.72,.8,.95), vec3(.5,.58,.78), deep);
  vec3 land = mix(vec3(.42,.5,.74), vec3(.23,.295,.52), deep);
  vec3 dark = mix(mix(sky, lake, water), land, ground);
  vec3 amb = mix(vec3(1.), dark, night);
  amb *= 1. - ground*.2*cloud(w)*(1.-.5*night);
  vec3 l = texture(lamps, t).rgb;
  // On the ground only pixels at the heart of a lamp count, so pale fur and
  // acorns stay unlit. Flames, sparks and lamps shine by themselves whatever the hour.
  float m = max(c.r,max(c.g,c.b)), n = min(c.r,min(c.g,c.b));
  float self_ = smoothstep(.72,1., m)*smoothstep(.12,.5, m-n) + smoothstep(.93,1.,n);
  self_ *= mix(1., smoothstep(.4,.72, max(l.r,max(l.g,l.b))), ground);
  amb = mix(amb, max(amb,vec3(1.2)), min(1.,self_)*night);
  amb += flash*(ground*.5+water*.45+.05);
  // The camp art already carries painted firelight, so lamps lift dark ground
  // well above its evening tone but only bring bright paint back to full.
  float lum = dot(c, vec3(.35,.5,.15));
  vec3 cap = vec3(mix(2.5, .96, smoothstep(.05,.6,lum)));
  vec3 lift = amb + l*mix(.25,1.45,night);
  vec3 over = max(lift-cap*.7, vec3(0.));
  lift = min(lift, cap*.7) + cap*.3*(1.-exp(-over/(cap*.3)));
  return c*max(lift, min(amb,cap)) + l*l*.03*night;
}`
const OUT = `
in vec2 uv; out vec4 o; uniform sampler2D b0,b1,actor; uniform vec4 actorBounds; ${LIT}
void main(){
  vec2 s = vec2(uv.x, 1.-uv.y);
  // Texel-snapped linear filtering keeps pixels crisp at any window size.
  vec2 size = vec2(textureSize(scene,0)), px = s*size, f = fract(px), fw = fwidth(px);
  px = floor(px) + clamp(f/fw*.9,0.,.5) + clamp((f-1.)/fw*.9+.5,0.,.5);
  vec3 c = lit(px/size);
  vec2 t = vec2(s.x,1.-s.y);
  vec3 g = texture(b0,t).rgb*.75 + texture(b1,t).rgb*.95;
  c += g*mix(.25,1.25,night);
  c = c/(1.+max(vec3(0.),c-.82)*.55);
  vec2 v = uv-.5; c *= 1.-dot(v,v)*mix(.12,.5,night);
  // The camper already has painted shadows and a warm edge. Limit the
  // extra light to preserve the ink outlines, including under the cap.
  // Use the visible scene colour, so branches still occlude the camper.
  vec2 at = (s*view.zw + view.xy - actorBounds.xy)/actorBounds.zw;
  if(all(greaterThanEqual(at,vec2(0.))) && all(lessThan(at,vec2(1.)))){
    float mask = texture(actor, vec2(at.x,1.-at.y)).a;
    vec3 painted = texture(scene,vec2(px.x/size.x,1.-px.y/size.y)).rgb;
    float lamp = texture(lamps,t).r;
    float warmth = smoothstep(.11,.58,lamp);
    vec3 shade = mix(vec3(.60,.70,.88),vec3(.96,.94,.96),warmth);
    c = mix(c,painted*mix(vec3(1.),shade,night),smoothstep(.45,.94,mask)*.97);
  }
  o = vec4(c,1.);
}`
const BRIGHT = `
in vec2 uv; out vec4 o; ${LIT}
void main(){
  vec2 s = vec2(uv.x,1.-uv.y); vec2 e = .5/vec2(textureSize(scene,0)); vec3 sum=vec3(0.);
  for(int i=0;i<4;i++){
    vec3 c = lit(s+e*vec2(i%2==0?-1.5:1.5, i<2?-1.5:1.5));
    float m = max(c.r,max(c.g,c.b)), n = min(c.r,min(c.g,c.b));
    // Saturated warm pixels count as emissive sooner than pale snow.
    sum += c*smoothstep(.84,1.14, m + .22*(m-n));
  }
  o = vec4(min(sum*.25,vec3(1.)),1.);
}`
const BLUR = `
in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 dir;
void main(){ vec3 c=texture(src,uv).rgb*.227; 
 c+=(texture(src,uv+dir*1.385).rgb+texture(src,uv-dir*1.385).rgb)*.316;
 c+=(texture(src,uv+dir*3.231).rgb+texture(src,uv-dir*3.231).rgb)*.0703; o=vec4(c,1.); }`

export function post(source: HTMLCanvasElement) {
  const canvas = document.createElement('canvas')
  canvas.className = 'stage'
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!gl) return
  const out = program(gl, QUAD, OUT),
    bright = program(gl, QUAD, BRIGHT),
    blur = program(gl, QUAD, BLUR)
  gl.bindVertexArray(gl.createVertexArray())
  const texture = () => {
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const target = (w: number, h: number) => {
    const t = texture()
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      w,
      h,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    )
    const f = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      t,
      0,
    )
    return { t, f, w, h }
  }
  const scene = texture(),
    lamps = texture(),
    actor = texture()
  const near = [target(320, 180), target(320, 180)]
  const wide = [target(80, 45), target(80, 45)]
  const map = document.createElement('canvas')
  map.width = 320
  map.height = 180
  const m = map.getContext('2d')!
  source.after(canvas)
  const bind = (unit: number, t: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
  }
  function fit() {
    const {
      offsetLeft: x,
      offsetTop: y,
      offsetWidth: w,
      offsetHeight: h,
    } = source
    const s = canvas.style
    const next = `${x},${y},${w},${h}`
    if (canvas.dataset.fit === next) return
    canvas.dataset.fit = next
    s.left = x + 'px'
    s.top = y + 'px'
    s.width = w + 'px'
    s.height = h + 'px'
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.max(320, Math.min(1920, Math.round(w * dpr)))
    canvas.height = Math.round((canvas.width * 9) / 16)
  }
  function paint(list: Lamp[], g: Grade) {
    m.setTransform(1, 0, 0, 1, 0, 0)
    m.globalCompositeOperation = 'source-over'
    m.globalAlpha = 1
    m.fillStyle = '#000'
    m.fillRect(0, 0, 320, 180)
    m.globalCompositeOperation = 'lighter'
    const k = 320 / g.view.width
    for (const l of list) {
      const x = (l.x - g.view.x) * k,
        y = (l.y - g.view.y) * k,
        r = l.r * k
      if (l.a <= 0 || x < -r || y < -r || x > 320 + r || y > 180 + r) continue
      m.save()
      m.translate(x, y)
      m.scale(1, 0.68)
      const fill = m.createRadialGradient(0, 0, 0, 0, 0, r)
      fill.addColorStop(0, '#' + l.color)
      fill.addColorStop(0.3, '#' + l.color + '9c')
      fill.addColorStop(0.65, '#' + l.color + '34')
      fill.addColorStop(1, '#' + l.color + '00')
      m.fillStyle = fill
      if (l.angle === undefined) {
        m.globalAlpha = Math.min(1, l.a)
        m.fillRect(-r, -r, 2 * r, 2 * r)
      } else {
        // Nested wedges give the beam a hot core and a soft edge.
        const a = Math.atan2(Math.sin(l.angle) / 0.68, Math.cos(l.angle))
        for (let i = 1; i <= 6; i++) {
          m.globalAlpha = Math.min(1, l.a) * 0.24
          m.beginPath()
          m.moveTo(0, 0)
          m.arc(0, 0, r, a - (l.spread! * i) / 6, a + (l.spread! * i) / 6)
          m.fill()
        }
      }
      m.restore()
    }
  }
  function uniforms(q: typeof out, g: Grade) {
    gl!.useProgram(q.p)
    gl!.uniform1i(q.u('scene'), 0)
    gl!.uniform1i(q.u('lamps'), 1)
    gl!.uniform4f(q.u('view'), g.view.x, g.view.y, g.view.width, g.view.height)
    gl!.uniform1f(q.u('night'), g.night)
    gl!.uniform1f(q.u('deep'), g.deep)
    gl!.uniform1f(q.u('time'), g.time)
    gl!.uniform3f(q.u('flash'), ...g.flash)
  }
  function soften(pair: typeof near, passes: number) {
    gl!.useProgram(blur.p)
    gl!.uniform1i(blur.u('src'), 2)
    for (let i = 0; i < passes * 2; i++) {
      const from = pair[i % 2],
        to = pair[1 - (i % 2)]
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, to.f)
      gl!.viewport(0, 0, to.w, to.h)
      bind(2, from.t)
      gl!.uniform2f(blur.u('dir'), i % 2 ? 0 : 1 / to.w, i % 2 ? 1 / to.h : 0)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    }
  }
  let lastBody: HTMLCanvasElement | undefined
  let lastFrame = -1
  return {
    canvas,
    render(list: Lamp[], g: Grade) {
      fit()
      paint(list, g)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      bind(0, scene)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source,
      )
      bind(1, lamps)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map)
      uniforms(bright, g)
      gl.bindFramebuffer(gl.FRAMEBUFFER, near[0].f)
      gl.viewport(0, 0, 320, 180)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      soften(near, 1)
      // The wide glow starts from the softened pass.
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, near[0].f)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, wide[0].f)
      gl.blitFramebuffer(
        0,
        0,
        320,
        180,
        0,
        0,
        80,
        45,
        gl.COLOR_BUFFER_BIT,
        gl.LINEAR,
      )
      soften(wide, 2)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      // Only the small current pose is needed for the coverage mask.
      const rider = g.camper
      const body = rider.texture.getSourceImage() as HTMLCanvasElement
      bind(4, actor)
      const frame = Math.floor(g.time * 15)
      if (lastFrame !== frame || body !== lastBody) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          body,
        )
        lastBody = body
        lastFrame = frame
      }
      uniforms(out, g)
      gl.uniform1i(out.u('actor'), 4)
      gl.uniform4f(
        out.u('actorBounds'),
        rider.visible ? rider.x - rider.displayOriginX : -5000,
        rider.y - rider.displayOriginY,
        rider.width,
        rider.height,
      )
      gl.uniform1i(out.u('b0'), 2)
      gl.uniform1i(out.u('b1'), 3)
      bind(2, near[0].t)
      bind(3, wide[0].t)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
