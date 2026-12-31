import type { CampActions } from '../actions'
import { acorn } from './forage'
import { brush } from '../pixels'
import { table, firewood } from './supplies'
import type { WorldRenderer } from '../renderer'
import type { CampState } from '../camp'
import { meadow } from '../meadow'
import { clearing, type Point } from '../world'
import { tent, fly } from './shelter'
import { lantern, chair, pack, hearth, glow, shadows } from '../gear'
import { dog, rider } from '../cast'

export function campsite(
  world: WorldRenderer,
  state: CampState,
  site: Point,
  actions: CampActions,
) {
  const dx = site.x - clearing.x,
    dy = site.y - clearing.y
  const place = (art: Parameters<WorldRenderer['place']>[0], p: Point) =>
    world.place(art, { x: p.x + dx, y: p.y + dy })
  const ground = world
    .layer('lit-grass', -4, (c) => {
      meadow(c, clearing)
      c.globalCompositeOperation = 'destination-in'
      c.translate(320, 230)
      c.scale(1, 0.63)
      const mask = c.createRadialGradient(0, 0, 126, 0, 0, 224)
      mask.addColorStop(0, 'black')
      mask.addColorStop(1, 'transparent')
      c.fillStyle = mask
      c.fillRect(-320, -365, 640, 720)
    })
    .setPosition(dx, dy)
  const castShadows = world.layer('shadows', -2, shadows).setPosition(dx, dy)
  const light = world.layer('firelight', -1, glow, true).setPosition(dx, dy)
  const tablePart = place(
    {
      id: 'table',
      bounds: [0, 0, 62, 54],
      pivot: { x: 28, y: 49 },
      paint: table,
      animate: (c) => {
        if (state.acorns) {
          c.scale(0.53, 0.53)
          for (let i = 0; i < Math.min(state.acorns, 3); i++)
            acorn(c, 27 + i * 15, 66)
        }
      },
    },
    { x: 383, y: 189 },
  )
  const woodPart = place(
    {
      id: 'wood',
      bounds: [0, -5, 70, 46],
      pivot: { x: 20, y: 34 },
      paint: firewood,
    },
    { x: 443, y: 275 },
  )
  const tentPart = place(
    {
      id: 'tent',
      bounds: [0, 0, 180, 90],
      pivot: { x: 100, y: 74 },
      paint: tent,
      animate: fly,
    },
    { x: 233, y: 169 },
  )
  const packSprite = place(
    {
      id: 'pack',
      bounds: [214, 210, 44, 36],
      pivot: { x: 236, y: 238 },
      paint: pack,
    },
    { x: 220, y: 245 },
  )
  const lanternPart = place(
    {
      id: 'lantern',
      bounds: [371, 151, 67, 78],
      pivot: { x: 411, y: 216 },
      paint: lantern,
    },
    { x: 435, y: 191 },
  )
  const chairPart = place(
    {
      id: 'chair',
      bounds: [240, 189, 52, 54],
      pivot: { x: 270, y: 237 },
      paint: chair,
    },
    { x: 254, y: 244 },
  )
  const riderSprite = place(
    {
      id: 'rider',
      bounds: [240, 170, 70, 76],
      pivot: { x: 270, y: 238 },
      animate: (ctx, t) =>
        rider(ctx, t, state.lift, state.kettle === 'poured', {
          kind: state.instrument,
          since: state.time - state.noteAt,
          note: state.note,
        }),
    },
    { x: 254, y: 245 },
  )
  const dogSprite = place(
    {
      id: 'dog',
      bounds: [340, 210, 69, 39],
      pivot: { x: 377, y: 241 },
      animate: dog,
    },
    { x: 383, y: 256 },
  )
  const hearthPart = place(
    {
      id: 'hearth',
      bounds: [248, 107, 161, 160],
      pivot: clearing,
      animate: (c, t) => hearth(c, t, state),
    },
    clearing,
  )
  const bedding = place(
    {
      id: 'bedding',
      bounds: [0, 0, 57, 25],
      pivot: { x: 25, y: 16 },
      paint: (c) => {
        const { poly, line, oval } = brush(c)
        poly('1d202e', 0, 10, 35, 2, 56, 13, 20, 24)
        poly('496b70', 2, 10, 35, 3, 53, 12, 20, 21)
        for (let i = 0; i < 5; i++)
          line('7c9390', 5 + i * 6, 10 - i, 21 + i * 6, 19 - i)
        oval(41, 8, 9, 4, 'ceb38d')
      },
    },
    { x: 263, y: 177 },
  )
  const pieces = [
    ground,
    castShadows,
    light,
    ...[
      tablePart,
      woodPart,
      tentPart,
      packSprite,
      lanternPart,
      chairPart,
      riderSprite,
      dogSprite,
      hearthPart,
      bedding,
    ].map((part) => part.image),
  ]
  function update(seated: boolean, lying: boolean) {
    const built = state.setup === 4
    tentPart.image.visible = state.setup >= 2
    bedding.image.visible = state.setup >= 3
    for (const part of [chairPart, lanternPart, tablePart, hearthPart])
      part.image.visible = built
    tablePart.image.visible = built || actions.table
    woodPart.image.visible = built && state.wood > 0
    const level = [0, 0.16, 0.46, 1][state.fire] * state.blaze
    light.setAlpha(level)
    ground.setAlpha(level)
    packSprite.image.visible = true
    riderSprite.image.setVisible(seated)
    // Up to greet the sun, the dog is drawn by the trail's own sprite.
    dogSprite.image.setVisible(seated && lying)
    castShadows.setVisible(seated && state.fire === 3)
  }
  return {
    update,
    rider: riderSprite.image,
    destroy: () => {
      for (const image of pieces) image.destroy()
    },
  }
}
