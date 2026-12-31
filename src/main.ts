import { Evening } from './clock'
import { illumination, lamplight } from './evening'
import { CampActions } from './actions'
import { working } from './assets/working'
import { campUI } from './campUI'
import { forage } from './assets/forage'
import { trailWind } from './trailWind'
import { projected } from './elevation'
import Phaser from 'phaser'
import './style.css'
import { meadow, wind } from './meadow'
import { CampState } from './camp'
import { WorldRenderer } from './renderer'
import { viewport } from './world'
import { campsite } from './assets/campsite'
import { companion } from './assets/walkers'
import { bounds, start } from './trail'
import { Walk } from './walk'
import { landscape } from './landscape'
import { Soundscape } from './audio'
import { capture, expose, stageTake, isShortcut } from './capture'
import { Arrival, dismountAt } from './arrival'
import { riding } from './assets/ride'
import { title } from './title'
import { grass, PATCH } from './grass'
import { post } from './post'
import { Torch } from './torch'
import { Crackers } from './crackers'
import { reflections } from './reflections'
import { crackerShow } from './assets/crackers'
import { wildlife } from './assets/wildlife'
import { piece } from './assets/crackers'
import { skyFlash, thrifty } from './fireworks'
import { touch } from './device'
import { stage as fitStage, goLandscape, canFullscreen } from './layout'
import { touchControls } from './touchUI'
import { sunUp } from './sunrise'
import { chords } from './guitar'
import { sunriseButton } from './sunriseButton'

const foundation = import.meta.env.MODE === 'foundation'
// Twice the original canvas, showing the same stretch of mountain.
const camp = document.querySelector<HTMLElement>('#camp')!
let game: Phaser.Game | undefined
const layout = fitStage(camp, ({ width, height }) => {
  game?.scale.setGameSize(width, height)
  layout.place()
})
const screen = foundation
  ? viewport
  : touch
    ? layout.size
    : { width: viewport.width * 2, height: viewport.height * 2 }
// One GPU context draws the scene, the grass and the light. Without WebGL2,
// or room for the panoramas, the game falls back to a plain canvas.
function gpu() {
  if (
    foundation ||
    new URLSearchParams(location.search).get('renderer') === 'canvas'
  )
    return
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: true,
    powerPreference: 'high-performance',
  })
  if (!gl) return
  const room = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
  if (room >= Math.max(bounds.width, bounds.height)) return { canvas, gl }
}
const shared = gpu()
class Camp extends Phaser.Scene {
  private state = new CampState()
  private walk = new Walk()
  private evening = new Evening()
  private ambience = new Soundscape()
  private world!: WorldRenderer
  private keys = new Set<string>()
  private handled = new WeakSet<KeyboardEvent>()
  // Phaser replays its queue when several key events share a frame. Accept
  // each press once, or a quick tap toggles something on and off again.
  private fresh(e: KeyboardEvent) {
    if (e.repeat || this.handled.has(e)) return false
    this.handled.add(e)
    return true
  }
  private drawWalk?: (dt: number) => void
  private drawGrass?: () => void
  create() {
    const world = (this.world = new WorldRenderer(
      this,
      foundation ? undefined : bounds,
      foundation ? 1 : 1.12,
    ))
    if (foundation) {
      world.layer('meadow', -3, (c) => meadow(c))
      world.layer('grass', 286, wind, true)
    } else this.createTrail(world)
    this.input.keyboard?.on('keydown-F', (e: KeyboardEvent) => {
      if (!e.repeat && !this.handled.has(e)) this.scale.toggleFullscreen()
    })
    world.render(0)
  }

  private createTrail(world: WorldRenderer) {
    const { trees, parked } = landscape(world, this.evening)
    const arrival = new Arrival()
    const ride = world.place(
      {
        id: 'riding',
        bounds: [-170, -90, 240, 111],
        pivot: { x: 0, y: 0 },
        animate: (c, t) => riding(c, t, arrival),
      },
      arrival.bikeFeet,
    )
    const showForage = forage(world, this.state)
    let gust = 0
    let graded = false
    world.viewLayer(
      'wind',
      3000,
      trailWind(this.walk.player, (value) => {
        gust = value
      }),
      () => {
        // The trails, and their gusts, end below the summit meadow.
        const on = world.view.y + world.view.height > 330
        if (!on) gust = 0
        return on
      },
    )
    world.viewLayer(
      'moon-shade',
      3001,
      illumination(
        this.evening,
        this.walk,
        this.state,
        world.far,
        () => graded,
      ),
      () => !graded || !!this.evening.dawn || this.evening.sky.night < 1,
    )
    let showCamp: ReturnType<typeof campsite> | undefined
    const walk = this.walk
    const actions = new CampActions(this.state, walk)
    const person = world.place(
      {
        id: 'walking',
        bounds: [-54, -68, 108, 80],
        pivot: { x: 0, y: 0 },
        animate: (c, t) =>
          working(
            c,
            walk.player,
            t,
            actions,
            arrival.done ? !walk.site : arrival.packed,
            this.state.fire,
            walk.fetch?.age,
          ),
      },
      walk.player,
    )
    const pet = world.place(
      {
        id: 'trotting',
        bounds: [-29, -42, 58, 55],
        pivot: { x: 0, y: 0 },
        animate: (c, t) => companion(c, walk, t),
      },
      walk.dog,
    )
    const torch = new Torch(),
      crackers = new Crackers()
    // The right hand, on whichever side the camper is facing.
    const hand = () => {
      const p = projected(walk.player),
        { x, y } = walk.player.heading
      return walk.seated && walk.site
        ? { x: p.x + 17, y: p.y - 56 }
        : { x: p.x + 10 * x - 5 * y, y: p.y - 25 + 3 * y }
    }
    const animals = wildlife(world, walk)
    const rocket = world.place(
      {
        id: 'planted-rocket',
        bounds: [-14, -28, 28, 34],
        pivot: { x: 0, y: 0 },
        paint: (c) => piece(c, 3),
      },
      walk.player,
    )
    rocket.image.visible = false
    const light = (kind: number) => {
      if (kind < 0) kind = crackers.last
      if (kind < 0) {
        this.state.panel = 'crackers'
        return
      }
      if (kind === 3) {
        if (walk.seated) return this.state.say('Stand up to set a rocket down.')
        if (crackers.planted)
          return this.state.say('Return to your rocket  ·  E to light')
        const q = crackers.placeRocket(
          walk.player,
          walk.player.heading,
          walk.site,
        )
        if (!q) return this.state.say('Find open ground for the rocket.')
        actions.handlePiece(Math.sign(q.x - walk.player.x), false, () => {
          crackers.planted = q
          crackers.last = 3
        })
        return
      }
      const refused = crackers.light(
        kind,
        this.state.time,
        walk.player,
        walk.seated ? { x: -1, y: 0.15 } : walk.player.heading,
        world.view.y + 98,
        walk.site,
      )
      if (refused) this.state.say(refused)
    }
    if (touch) thrifty()
    reflections(world, this.evening, () =>
      crackers
        .gleams(this.state.time)
        .map((g) => ({ ...g, x: g.x - world.far.x })),
    )
    world.viewLayer(
      'crackers',
      2990,
      crackerShow(crackers, () => this.state.time, hand),
      () => crackers.live.length > 0,
    )
    let hidden = false
    let snap = false
    let portraitCamp = false
    const interact = () => {
      if (
        !walk.seated &&
        !this.state.panel &&
        !actions.busy &&
        crackers.planted &&
        crackers.canReach(walk.player)
      ) {
        const face = crackers.planted.x < walk.player.x ? -1 : 1
        actions.handlePiece(face, true, () => {
          const refused = crackers.light(
            3,
            this.state.time,
            walk.player,
            walk.player.heading,
            world.view.y + 98,
            walk.site,
          )
          this.state.say(refused || 'Fuse lit  ·  Step back', 1.4)
        })
      } else actions.interact()
    }
    let upstroke = false
    const strum = (code: string) => {
      if (
        !walk.seated ||
        this.state.instrument !== 'guitar' ||
        this.state.panel
      )
        return false
      const guide = this.state.guide
      const before = guide.last
      const chord = guide.strum(code)
      if (!chord) return false
      // A quick second strum of the same chord comes back up the strings.
      const gap = this.state.time - this.state.noteAt
      upstroke = guide.last === before && gap < 0.62 && !upstroke
      this.state.play(guide.last)
      this.ambience.strum(chord.strings, upstroke)
      return true
    }
    const ui = campUI(
      this.state,
      walk,
      actions,
      this.evening,
      light,
      interact,
      () => !walk.seated && crackers.canReach(walk.player),
      strum,
    )

    // Blades are drawn on the GPU every frame, then sorted with the sprites:
    // one sheet under everything and a small clump in front of each walker.
    const zoom = this.cameras.main.zoom
    const renderer = this.renderer as Phaser.Renderer.WebGL.WebGLRenderer
    const size = () => this.scale.gameSize
    const patch = {
      w: Math.round(PATCH.w * zoom),
      h: Math.round(PATCH.h * zoom),
    }
    // Raw drawing has to hand the context back the way Phaser left it.
    const raw = (draw: () => void) => {
      if (!shared) return draw()
      const { gl } = shared
      renderer.pipelines.clear()
      draw()
      // Phaser writes its vertex layout into whichever array is bound.
      gl.bindVertexArray(null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.enable(gl.BLEND)
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, 0, renderer.width, renderer.height)
      gl.activeTexture(gl.TEXTURE0)
      renderer.pipelines.rebind()
    }
    type Wrapped = Phaser.Renderer.WebGL.Wrappers.WebGLTextureWrapper
    let turf: Wrapped | undefined
    const turfTexture = () => {
      const { width, height } = size()
      const { gl } = shared!
      if (!turf) {
        const n = gl.NEAREST,
          e = gl.CLAMP_TO_EDGE
        turf = renderer.createTexture2D(
          0,
          n,
          n,
          e,
          e,
          gl.RGBA,
          null as unknown as object,
          width,
          height + patch.h,
          true,
        )
      } else {
        const { wrapS, wrapT, minFilter, magFilter, format } = turf
        const tall = height + patch.h
        const blank = null as unknown as HTMLCanvasElement
        turf.update(
          blank,
          width,
          tall,
          false,
          wrapS,
          wrapT,
          minFilter,
          magFilter,
          format,
        )
      }
      return turf.webGLTexture!
    }
    const sow = () =>
      grass(
        size().width,
        size().height,
        zoom,
        shared && { gl: shared.gl, texture: turfTexture },
      )
    let blades: ReturnType<typeof grass>
    raw(() => (blades = sow()))
    const frames = (sheet: Phaser.Textures.Texture) => {
      const { width, height } = size(),
        { w, h } = patch
      for (const [name, x, y, fw, fh] of [
        ['field', 0, 0, width, height],
        ['player', 0, height, w, h],
        ['dog', w, height, w, h],
      ] as const) {
        if (sheet.has(name)) sheet.remove(name)
        sheet.add(name, 0, x, y, fw, fh)
      }
    }
    if (blades) {
      const { width, height } = size()
      const sheet = shared
        ? this.textures.addGLTexture('camp/blades', turf!)!
        : this.textures.create(
            'camp/blades',
            blades.canvas as unknown as HTMLImageElement,
            width,
            height + patch.h,
          )!
      frames(sheet)
      const names = ['field', 'player', 'dog']
      const images = names.map((frame) =>
        this.add
          .image(0, 0, 'camp/blades', frame)
          .setOrigin(0)
          .setScale(1 / zoom)
          .setDepth(-1),
      )
      const [field, ...tufts] = images
      const refit = () => {
        const { width, height } = size()
        raw(() => {
          if (shared) turfTexture()
          blades!.resize(width, height)
        })
        const source = sheet.source[0]
        source.width = width
        source.height = height + patch.h
        frames(sheet)
        images.forEach((image, i) =>
          image.setTexture('camp/blades', names[i]).setOrigin(0),
        )
      }
      this.scale.on(Phaser.Scale.Events.RESIZE, refit)
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        this.scale.off(Phaser.Scale.Events.RESIZE, refit),
      )
      this.drawGrass = () => {
        const v = world.view
        const feet = [projected(walk.player), projected(walk.dog)] as [
          { x: number; y: number },
          { x: number; y: number },
        ]
        raw(() =>
          blades!.draw(
            v,
            this.state.time,
            feet,
            walk.site && projected(walk.site),
          ),
        )
        field.setPosition(v.x, v.y)
        tufts.forEach((tuft, i) =>
          tuft
            .setPosition(feet[i].x - PATCH.w / 2, feet[i].y - PATCH.h + 16)
            .setDepth(feet[i].y + 0.5)
            .setVisible(
              arrival.done && (i ? pet.image.visible : !walk.settled),
            ),
        )
      }
    }

    let stagePass: ReturnType<typeof post>
    const relight = () => {
      stagePass = post(this.game.canvas, shared?.gl)
      if (shared) stagePass?.resize(size().width, size().height)
    }
    raw(relight)
    if (shared) {
      // Phones can drop the context in the background. Phaser restores its
      // own textures. Rebuild ours so the evening carries on.
      renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, () => {
        raw(() => {
          blades = sow()
          relight()
        })
        world.invalidate()
      })
    }
    this.scale.on(Phaser.Scale.Events.RESIZE, () => {
      const { width, height } = size()
      this.cameras.main.setSize(width, height)
      if (shared) raw(() => stagePass?.resize(width, height))
      world.resize()
    })
    if (!stagePass!)
      world.viewLayer('beam', 3002, (ctx) => {
        if (torch.on && arrival.done)
          torch.paint(ctx, hand(), this.evening.sky.night)
      })
    else {
      graded = true
      if (touch && shared)
        this.ease = () => {
          stagePass!.detail = size().width * size().height
        }
      const render = () => {
        if (shared?.gl.isContextLost()) return
        const { night, deep, seconds, last } = this.evening.sky
        const time = this.state.time
        const at = hand()
        const show = crackers.lights(time, at)
        const sky = skyFlash(seconds, last)
        const ready = !arrival.waiting
        const lamps = ready
          ? [...lamplight(walk, this.state, torch, at, time), ...show.lamps]
          : []
        const flash = [0, 1, 2].map((i) => sky[i] + show.flash[i]) as [
          number,
          number,
          number,
        ]
        raw(() =>
          stagePass!.render(lamps, {
            camper: walk.seated && showCamp ? showCamp.rider : person.image,
            view: world.view,
            night,
            deep,
            time,
            flash,
            day: this.evening.dawn?.warm ?? 0,
          }),
        )
      }
      const begin = () => stagePass!.begin()
      if (shared) renderer.on(Phaser.Renderer.Events.PRE_RENDER_CLEAR, begin)
      this.game.events.on(Phaser.Core.Events.POST_RENDER, render)
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.game.events.off(Phaser.Core.Events.POST_RENDER, render)
        if (shared) renderer.off(Phaser.Renderer.Events.PRE_RENDER_CLEAR, begin)
        else stagePass!.canvas.remove()
      })
    }
    ui.hold(true)
    const card = title(() => enter())
    card.focus()
    const enter = () => {
      if (!arrival.waiting) return
      this.ambience.unlock()
      if (touch) void goLandscape()
      arrival.begin()
      this.evening.arrive()
      this.ambience.arrival()
      card.leave()
    }
    const finish = (skipped: boolean) => {
      if (skipped) {
        arrival.skip()
        this.ambience.skipArrival()
      }
      Object.assign(walk.player, { x: start.x, y: start.y, moving: false })
      walk.player.heading = { x: 0, y: -1 }
      Object.assign(walk.dog, {
        x: start.x - 38,
        y: start.y - 23,
        moving: false,
      })
      ride.image.setVisible(false)
      parked.image.setVisible(true)
      this.state.arrivedAt = this.state.time
      this.keys.clear()
      ui.hold(false)
    }
    const key = this.input.keyboard!
    key.addCapture(['UP', 'DOWN', 'LEFT', 'RIGHT', 'SPACE'])
    if (capture) key.addCapture(['F1', 'F2', 'F3', 'F4', 'F5', 'H'])
    key.on('keydown', (e: KeyboardEvent) => {
      if (!this.fresh(e)) return
      this.ambience.unlock()
      if (isShortcut(e.code)) {
        e.preventDefault()
        if (e.code === 'KeyH') {
          hidden = !hidden
          ui.clean(hidden)
          sunrise.clean(hidden)
          pad?.clean(hidden)
          return
        }
        const reset = stageTake(e.code, {
          walk,
          state: this.state,
          actions,
          arrival,
          crackers,
          torch,
          evening: this.evening,
        })
        if (!reset) return
        animals(0, false)
        rocket.image.visible = false
        card.leave()
        this.keys.clear()
        this.ambience.resetTake()
        showCamp?.destroy()
        showCamp = undefined
        world.invalidate()
        ui.hold(!arrival.done)
        ride.image.setVisible(arrival.playing)
        parked.image.setVisible(arrival.done)
        portraitCamp = walk.seated
        snap = true
        if (arrival.playing) {
          Object.assign(center, projected(start))
          center.y -= 28
          this.ambience.arrival()
        }
        return
      }
      if (arrival.waiting && /^(Enter|Space|KeyE)$/.test(e.code))
        e.preventDefault()
      if (arrival.done) this.keys.add(e.code)
      press(e.code)
    })
    // Keys and touch buttons share every action.
    const press = (code: string) => {
      this.ambience.unlock()
      if (code === 'KeyM') {
        this.ambience.toggle()
        ui.sound(this.ambience.muted)
      }
      if (!arrival.done) {
        if (arrival.waiting && /^(Enter|Space|KeyE)$/.test(code)) enter()
        else if (arrival.playing && code === 'Escape') finish(true)
        return
      }
      if (walk.asleep) return ui.key(code)
      if (code === 'KeyT') torch.toggle()
      if (code === 'KeyP' && !this.state.panel && !actions.busy) {
        if (walk.fetch) return
        walk.stand()
        actions.anchor = undefined
        if (walk.toss()) this.ambience.barkAtEdge()
        else this.state.say('Try fetch in an open clearing.')
        return
      }
      if (strum(code)) return
      const holding = this.state.instrument
      const choosing = !!this.state.panel
      ui.key(code)
      if (this.state.instrument === 'guitar' && holding !== 'guitar')
        this.ambience.tune([
          ...new Set(chords.flatMap((c) => c.strings.filter((n) => n !== null))),
        ])
      const n = /^Digit[1-5]$/.test(code) ? Number(code.slice(-1)) - 1 : -1
      if (
        !choosing &&
        n >= 0 &&
        walk.seated &&
        this.state.instrument &&
        this.state.play(n)
      )
        this.ambience.note(this.state.instrument, n)
    }
    // The dog notices the sun once each morning.
    let sunSeen = false
    const sunrise = sunriseButton(this.evening, () => {
      sunSeen = false
      if (!this.evening.dawn) this.state.nightfall()
    })
    const pad = touch
      ? touchControls({
          state: this.state,
          walk,
          actions,
          torch,
          press,
          nearRocket: () => !walk.seated && crackers.canReach(walk.player),
          muted: () => this.ambience.muted,
          fullscreen: canFullscreen()
            ? () => {
                if (document.fullscreenElement) void document.exitFullscreen()
                else void goLandscape()
              }
            : undefined,
        })
      : undefined
    key.on('keyup', (e: KeyboardEvent) => this.keys.delete(e.code))
    const clear = () => {
      this.keys.clear()
    }
    document.addEventListener('visibilitychange', this.ambience.visibility)
    this.game.events.on(Phaser.Core.Events.BLUR, clear)
    this.game.events.on(Phaser.Core.Events.HIDDEN, clear)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, clear)
      this.game.events.off(Phaser.Core.Events.HIDDEN, clear)
      document.removeEventListener('visibilitychange', this.ambience.visibility)
      this.ambience.destroy()
      ui.destroy()
      sunrise.destroy()
      pad?.destroy()
    })
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.ambience.unlock()
      if (pointer.event.target !== this.game.canvas) return
      if (arrival.waiting) return enter()
      // On a phone the buttons act. A stray tap only closes a panel.
      if (touch) {
        if (this.state.panel) this.state.panel = null
        return
      }
      if (arrival.playing) return finish(true)
      if (actions.busy) return
      if (this.state.panel) this.state.panel = null
      else interact()
    })
    const held = (a: string, b: string) =>
      Number(!this.state.panel && (this.keys.has(a) || this.keys.has(b)))
    const center = projected(start)
    center.y -= 28

    // Stage the opening ride: the bike, then the dog and rider on foot.
    parked.image.setVisible(false)
    person.image.setVisible(false)
    pet.image.setVisible(false)
    const stage = (dt: number) => {
      arrival.update(dt)
      ride.moveTo(arrival.bikeFeet)
      pad?.update(arrival.waiting ? 'title' : 'arrival')
      sunrise.update(false)
      if (arrival.done) return finish(false)
      showForage(projected(walk.player), false)
      // The title rests on the lake and peaks, then cuts to the pull-off.
      if (arrival.waiting) {
        world.frameView({ x: 330, y: 0 })
        return
      }
      const r = arrival.rider
      if (person.image.visible === arrival.riderOn) world.invalidate()
      person.image.setVisible(!arrival.riderOn)
      if (!arrival.riderOn) {
        const p = walk.player
        const before = { x: p.x, y: p.y }
        Object.assign(p, { x: r.x, y: r.y })
        const d = Math.hypot(p.x - before.x, p.y - before.y)
        p.moving = r.walking && d > 0.01
        if (p.moving) p.stride += d / 8
        p.heading = r.walking
          ? { x: p.x - before.x, y: p.y - before.y }
          : { x: -1, y: 0 }
        const len = Math.hypot(p.heading.x, p.heading.y) || 1
        p.heading = { x: p.heading.x / len, y: p.heading.y / len }
        person.moveTo(projected(p))
      } else Object.assign(walk.player, dismountAt)
      pet.image.setVisible(!arrival.dogOn)
      if (!arrival.dogOn) {
        const g = arrival.dog,
          d = walk.dog
        const before = { x: d.x, y: d.y }
        Object.assign(d, { x: g.x, y: g.y })
        const step = Math.hypot(d.x - before.x, d.y - before.y)
        d.moving = g.walking && step > 0.01
        if (d.moving) {
          d.stride += step / 5
          d.heading = {
            x: (d.x - before.x) / step,
            y: (d.y - before.y) / step,
          }
        }
        const feet = projected(d)
        pet.moveTo(feet)
        pet.image.setY(Math.round(feet.y - g.height))
      }
      trees(
        dt,
        arrival.riderOn ? arrival.bikeFeet : projected(walk.player),
        projected(walk.dog),
        this.evening.sky.night,
      )
      this.ambience.update(walk, this.state, this.evening, 0)
      world.frameView({ x: Math.round(center.x), y: Math.round(center.y) })
      ui.update()
    }

    let wasAsleep = false
    this.drawWalk = (dt) => {
      if (!arrival.done) return stage(dt)
      if (!walk.seated) this.state.instrument = null
      const x =
        held('KeyD', 'ArrowRight') -
        held('KeyA', 'ArrowLeft') +
        (pad?.stick.x ?? 0)
      const y =
        held('KeyS', 'ArrowDown') -
        held('KeyW', 'ArrowUp') +
        (pad?.stick.y ?? 0)
      const { dawn, sky } = this.evening
      this.state.dark = sky.night > 0.5
      if (dawn) this.state.settleFire(dawn.embers)
      if (dawn && dawn.age >= sunUp) {
        this.state.freshen(walk)
        const side = 498 + world.far.x - projected(walk.dog).x
        if (!sunSeen && walk.greetSun(side)) {
          sunSeen = true
          if (dawn.age < sunUp + 20)
            this.state.say('First sunrise of 2027', 5)
        }
      }
      if (walk.asleep && !actions.busy && (x || y)) this.state.wake(walk)
      walk.greet(dt, () => this.ambience.barkAtEdge())
      walk.guardTent(dt)
      if (walk.asleep !== wasAsleep) {
        wasAsleep = walk.asleep
        this.ambience.zip(wasAsleep)
        world.invalidate()
      }
      for (let remaining = dt; remaining > 0; remaining -= 1 / 60) {
        const step = Math.min(remaining, 1 / 60)
        if (actions.gesture === 'rocket' || actions.gesture === 'match')
          continue
        if (walk.asleep) break
        if (actions.anchor && !walk.seated && (actions.busy || (!x && !y)))
          walk.watchCamp(step, actions.anchor)
        else if (!actions.busy)
          walk.update(step, x, y, () => this.ambience.barkAtEdge())
      }
      actions.update(dt)
      animals(this.state.time, true)
      rocket.image.visible = !!crackers.planted
      if (crackers.planted) rocket.moveTo(projected(crackers.planted))
      const p = walk.player
      const feet = projected(p)
      if (walk.site && !showCamp)
        showCamp = campsite(
          world,
          this.state,
          walk.site,
          actions,
          walk,
          () => this.evening.sky.night,
        )
      showCamp?.update()
      trees(dt, feet, projected(walk.dog), this.evening.sky.night)
      person.image.setVisible(!walk.settled)
      // Resting, the dog lies down in the camp's own drawing.
      pet.image.setVisible(
        walk.greeting !== null || (walk.asleep ? !walk.curled : !walk.seated),
      )
      person.moveTo(feet)
      pet.moveTo(projected(walk.dog))
      showForage(
        feet,
        !hidden && !!walk.available && !this.state.panel && !actions.busy,
      )
      this.ambience.update(walk, this.state, this.evening, gust)
      const easing = 1 - Math.exp(-dt * 9)
      const focus = walk.settled && walk.site ? walk.site : (actions.anchor ?? p)
      // Keep both the moon path and the central shell inside a 9:16 crop.
      const targetX = focus.x + (portraitCamp && walk.seated ? 51 : 0)
      center.x += (targetX - center.x) * (snap ? 1 : easing)
      // Ease the framing uphill on open ground. Both pitch and zoom stay fixed.
      const t = Math.min(1, Math.max(0, (510 - focus.y) / 305))
      const lead = 28 + 168 * t * t * (3 - 2 * t)
      const targetY = walk.settled
        ? Math.max(6, focus.y - 200)
        : Math.max(48, projected(focus, true).y - lead)
      center.y +=
        (targetY - center.y) *
        (snap ? 1 : walk.settled ? 1 - Math.exp(-dt * 2.3) : easing)
      snap = false
      world.frameView({ x: Math.round(center.x), y: Math.round(center.y) })
      torch.update(dt, p.heading)
      this.ambience.crackers(crackers.update(this.state.time), feet.x)
      ui.update()
      pad?.update('play')
      sunrise.update(!this.state.panel)
    }
    this.drawWalk(0)
    expose({
      arrival,
      walk,
      state: this.state,
      actions,
      evening: this.evening,
      camera: this.cameras.main,
      ambience: this.ambience,
      torch,
      crackers,
      blades,
      stage: stagePass,
      scene: this,
    })
  }
  // On a phone that cannot keep up, send fewer pixels to the screen. The art
  // itself is always drawn at its full 720 lines.
  private slow = 0
  private ease?: () => void
  private pace(ms: number) {
    if (!this.ease || ms > 250) return
    this.slow = Math.max(0, this.slow + (ms > 24 ? 1 : -1.5))
    if (this.slow < 90) return
    this.ease()
    this.ease = undefined
  }
  update(_: number, ms: number) {
    this.pace(ms)
    const dt = Math.min(80, ms) / 1000
    this.evening.update()
    this.state.update(dt, this.walk.player)
    this.drawWalk?.(dt)
    this.world.render(this.state.time)
    this.drawGrass?.()
  }
}
const config: Phaser.Types.Core.GameConfig = {
  type: shared ? Phaser.WEBGL : Phaser.CANVAS,
  ...(shared && {
    canvas: shared.canvas,
    context: shared.gl as unknown as CanvasRenderingContext2D,
  }),
  parent: 'camp',
  ...screen,
  pixelArt: true,
  roundPixels: true,
  audio: { noAudio: true },
  // Fast phone screens refresh at 120 Hz. Twice the heat, no visible gain.
  ...(touch && { fps: { limit: 95 } }),
  scale: touch
    ? { mode: Phaser.Scale.NONE, fullscreenTarget: 'camp' }
    : {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        fullscreenTarget: 'camp',
      },
  scene: Camp,
  callbacks: {
    postBoot: (g) => {
      if (touch) layout.place(g.canvas)
    },
  },
}
// Let the page paint its first words before the hillside is drawn.
requestAnimationFrame(() =>
  setTimeout(() => {
    game = new Phaser.Game(config)
  }),
)
