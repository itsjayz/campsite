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
  // Sunlight on the ground, 0 at night.
  day: number
}
const QUAD = `out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); uv=p*.5+.5; gl_Position=vec4(p,0.,1.);}`
const LIT = `
uniform sampler2D scene, lamps; uniform vec4 view; uniform float night, deep, time, day; uniform vec3 flash;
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
  // The low sun warms and lifts the slopes.
  amb *= mix(vec3(1.), vec3(1.34,1.2,.98), day*ground);
  vec3 l = texture(lamps, t).rgb;
  // On the ground only pixels at the heart of a lamp count, so pale fur and
  // acorns stay unlit. Flames, sparks and lamps shine by themselves whatever the hour.
  float m = max(c.r,max(c.g,c.b)), n = min(c.r,min(c.g,c.b));
  float self_ = smoothstep(.72,1., m)*smoothstep(.12,.5, m-n) + smoothstep(.93,1.,n);
  self_ *= mix(1., smoothstep(.4,.72, max(l.r,max(l.g,l.b))), ground);
  amb = mix(amb, max(amb,vec3(1.2)), min(1.,self_)*night);
  // Bursts catch the snow and the misty shore as well as the ground.
  float peaks = smoothstep(-225., -120., w.y)*(1.-ground)*(1.-water);
  amb += flash*(ground*.62+water*.4+peaks*.3+.05);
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
in vec2 uv; out vec4 o; uniform sampler2D b0,b1,actor; uniform vec4 actorBounds; uniform float upright; ${LIT}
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
    float mask = texture(actor, vec2(at.x,mix(1.-at.y,at.y,upright))).a;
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

// Given the game's own context, the scene is drawn into a texture here and
// graded onto the same canvas. Nothing is copied between canvases. Without
// one, a second canvas sits over the game and takes a copy of every frame.
export function post(
  source: HTMLCanvasElement,
  shared?: WebGL2RenderingContext,
) {
  const canvas = shared ? source : document.createElement('canvas')
  if (!shared) canvas.className = 'stage'
  const gl =
    shared ?? canvas.getContext('webgl2', { alpha: false, antialias: false })
  if (!gl) return
  const out = program(gl, QUAD, OUT),
    bright = program(gl, QUAD, BRIGHT),
    blur = program(gl, QUAD, BLUR)
  const vao = gl.createVertexArray()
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
  // The camper's pose is drawn without smoothing but masked with it.
  const soft = gl.createSampler()!
  gl.samplerParameteri(soft, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.samplerParameteri(soft, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.samplerParameteri(soft, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.samplerParameteri(soft, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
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
  const lamps = texture(),
    actor = texture()
  let scene = texture()
  type Target = ReturnType<typeof target>
  let frame: Target | undefined, near!: Target[], wide!: Target[]
  const map = document.createElement('canvas')
  // Small and uploaded every frame, so keep it out of GPU memory.
  const m = map.getContext('2d', { willReadFrequently: true })!
  // Light map and glow stay a quarter of the picture, whatever its width.
  let mw = 0,
    detail = 1920 * 1080
  const mh = 180
  function resize(w: number, h: number) {
    for (const t of [frame, ...(near ?? []), ...(wide ?? [])])
      if (t) {
        gl!.deleteTexture(t.t)
        gl!.deleteFramebuffer(t.f)
      }
    mw = Math.round((mh * w) / h / 4) * 4
    near = [target(mw, mh), target(mw, mh)]
    wide = [target(mw / 4, mh / 4), target(mw / 4, mh / 4)]
    map.width = mw
    map.height = mh
    if (!shared) return
    frame = target(w, h)
    scene = frame.t
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null)
  }
  resize(source.width, source.height)
  if (!shared) source.after(canvas)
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
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (shared) {
      // Phaser owns the element's place on the page. Only add pixels, up to
      // a full HD picture of any shape.
      const most = Math.sqrt((detail * w) / Math.max(1, h))
      const wide = Math.max(320, Math.round(Math.min(most, w * dpr)))
      const tall = Math.max(180, Math.round((wide * h) / Math.max(1, w)))
      if (canvas.width !== wide || canvas.height !== tall) {
        canvas.width = wide
        canvas.height = tall
      }
      return
    }
    const s = canvas.style
    const next = `${x},${y},${w},${h}`
    if (canvas.dataset.fit === next) return
    canvas.dataset.fit = next
    s.left = x + 'px'
    s.top = y + 'px'
    s.width = w + 'px'
    s.height = h + 'px'
    canvas.width = Math.max(320, Math.min(1920, Math.round(w * dpr)))
    canvas.height = Math.round((canvas.width * 9) / 16)
  }
  function paint(list: Lamp[], g: Grade) {
    // Painted upside down, the way WebGL reads it, so the upload is a copy.
    m.setTransform(1, 0, 0, -1, 0, mh)
    m.globalCompositeOperation = 'source-over'
    m.globalAlpha = 1
    m.fillStyle = '#000'
    m.fillRect(0, 0, mw, mh)
    m.globalCompositeOperation = 'lighter'
    const k = mw / g.view.width
    for (const l of list) {
      const x = (l.x - g.view.x) * k,
        y = (l.y - g.view.y) * k,
        r = l.r * k
      if (l.a <= 0 || x < -r || y < -r || x > mw + r || y > mh + r) continue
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
    gl!.uniform1f(q.u('day'), g.day)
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
  return {
    canvas,
    resize,
    // Output pixels only. The game always draws its art at full size.
    set detail(pixels: number) {
      detail = pixels
    },
    // Point the game's drawing at the scene texture.
    begin() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame!.f)
    },
    render(list: Lamp[], g: Grade) {
      fit()
      paint(list, g)
      gl.bindVertexArray(vao)
      gl.disable(gl.BLEND)
      gl.disable(gl.SCISSOR_TEST)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      bind(0, scene)
      if (!shared)
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          source,
        )
      bind(1, lamps)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map)
      uniforms(bright, g)
      gl.bindFramebuffer(gl.FRAMEBUFFER, near[0].f)
      gl.viewport(0, 0, mw, mh)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      soften(near, 1)
      // The wide glow starts from the softened pass.
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, near[0].f)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, wide[0].f)
      gl.blitFramebuffer(
        0,
        0,
        mw,
        mh,
        0,
        0,
        mw / 4,
        mh / 4,
        gl.COLOR_BUFFER_BIT,
        gl.LINEAR,
      )
      soften(wide, 2)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      // Only the small current pose is needed for the coverage mask.
      const rider = g.camper
      if (shared) {
        const pose = rider.texture.source[0].glTexture as unknown as {
          webGLTexture: WebGLTexture
        }
        bind(4, pose.webGLTexture)
        gl.bindSampler(4, soft)
      } else {
        const body = rider.texture.getSourceImage() as HTMLCanvasElement
        bind(4, actor)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          body,
        )
      }
      uniforms(out, g)
      gl.uniform1i(out.u('actor'), 4)
      gl.uniform1f(out.u('upright'), shared ? 1 : 0)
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
      gl.bindSampler(4, null)
      gl.bindVertexArray(null)
    },
  }
}
