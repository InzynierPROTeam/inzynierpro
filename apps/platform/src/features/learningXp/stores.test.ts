// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'

import { bricksFlightStore } from './stores'

const path = { from: { x: 0, y: 500 }, to: { x: 400, y: 20 } }

const lastFlightId = () => bricksFlightStore.get().flights.at(-1)?.id ?? -1

afterEach(() => bricksFlightStore.clear())

test('the counter holds the earlier total and rises as each brick lands', () => {
  bricksFlightStore.launch({ ...path, shares: [2, 1] }, 13)
  const flightId = lastFlightId()
  expect(bricksFlightStore.get().heldTotal).toBe(10)

  bricksFlightStore.land(flightId, 0)
  bricksFlightStore.land(flightId, 0)
  expect(bricksFlightStore.get().heldTotal).toBe(12)

  bricksFlightStore.land(flightId, 1)
  expect(bricksFlightStore.get()).toEqual({ flights: [], landedBricks: {}, heldTotal: null })
})

test('an overlapping flight keeps the held total of the flight already in the air', () => {
  bricksFlightStore.launch({ ...path, shares: [3] }, 13)
  const firstId = lastFlightId()
  bricksFlightStore.launch({ ...path, shares: [1] }, 14)

  bricksFlightStore.land(firstId, 0)
  expect(bricksFlightStore.get().heldTotal).toBe(13)
  expect(bricksFlightStore.get().flights).toHaveLength(1)
})

test('without a loaded total the counter shows the cached total', () => {
  bricksFlightStore.launch({ ...path, shares: [1] }, null)

  expect(bricksFlightStore.get().heldTotal).toBeNull()
})
