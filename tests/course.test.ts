import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run, courses, exitType, takeoff, type Action } from '../src/game'

const empty = new Set<Action>()
test('Skyline can be cleared on the first frame of each highlighted cue', () => {
  const run = new Run(courses[0])
  for (let frame = 0; frame < 3000 && !run.done; frame++) {
    const actions = new Set<Action>()
    if (run.ground && run.remaining <= takeoff(run.track, run.checkpoint)) {
      const type = exitType(run.track, run.checkpoint)
      if (type === 'dash') actions.add('dash')
      actions.add(type === 'flip' ? 'flip' : 'jump')
    }
    run.tick(1, 0, actions)
  }
  assert.equal(run.falls, 0)
  assert.ok(run.done)
})
for (const track of courses) {
  test(track.name + ' is finishable at running speed', () => {
    const run = new Run(track)
    for (let frame = 0; frame < 6000 && !run.done; frame++) {
      const d = run.deck,
        next = track.decks[run.checkpoint + 1]
      const type = exitType(track, run.checkpoint)
      const a = new Set<Action>()
      const dx = next ? next.x - d.x : 0
      const dir = Math.sign(dx) * run.up
      // Tap strafe on approach. Release before the dash to aim it forward.
      let right = 0
      if ((d.x - run.x) * run.up > 0.55) right = 1
      if ((d.x - run.x) * run.up < -0.55) right = -1
      if (next && run.remaining < (type === 'dash' ? 4.2 : 2.6)) {
        right = (next.x - run.x) * Math.sign(dx) > 0.8 ? dir : 0
        if (type === 'dash' && run.remaining < 2 && run.ground) right = 0
      }
      if (run.ground && run.remaining < (type === 'flip' ? 3.5 : type === 'dash' ? 1.5 : 0.75)) {
        if (type === 'flip') a.add('flip')
        else if (type !== 'finish') a.add('jump')
        if (type === 'dash') a.add('dash')
      }
      run.tick(1, right, a)
      assert.equal(run.falls, 0, 'fall at deck ' + run.checkpoint + ' ' + type)
    }
    assert.ok(run.done)
  })
}
test('a jump slightly after takeoff still works', () => {
  const run = new Run(courses[0])
  while (run.ground) run.tick(1, 0, empty)
  for (let i = 0; i < 7; i++) run.tick(1, 0, empty)
  run.tick(1, 0, new Set(['jump']))
  assert.ok(run.vy > 0)
})
test('fall restores a checkpoint and keeps the clock running', () => {
  const run = new Run(courses[0])
  for (let i = 0; i < 315; i++) run.tick(1, 0, empty)
  assert.equal(run.falls, 1)
  assert.equal(run.checkpoint, 0)
  assert.ok(run.elapsed > 2.6)
})
test('dash charge cannot be spammed', () => {
  const run = new Run(courses[0])
  for (let i = 0; i < 54; i++) run.tick(1, 0, new Set(['dash']))
  assert.equal(run.boost, 0)
  assert.ok(run.cooldown > 0)
})
test('airborne players can only flip once before landing', () => {
  const run = new Run(courses[0])
  for (let i = 0; i < 15; i++) run.tick(1, 0, new Set(['flip']))
  assert.equal(run.up, -1)
})
