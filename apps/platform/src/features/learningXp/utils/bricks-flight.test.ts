import { expect, test } from 'vitest'

import { brickFlightKeyframes, brickShares } from './bricks-flight'

const initialTransform: unknown = expect.stringMatching(/^translate\(200px, 600px\)/)

test.each([
  [0, []],
  [1, [1]],
  [3, [1, 1, 1]],
  [12, [3, 3, 2, 2, 2]],
  [1103, [221, 221, 221, 220, 220]],
])('%i earned bricks fly as at most five bricks carrying the whole amount', (amount, shares) => {
  expect(brickShares(amount)).toEqual(shares)
})

test('a brick starts at the answer and lands on the bricks counter', () => {
  const keyframes = brickFlightKeyframes({ x: 200, y: 600 }, { x: 900, y: 40 }, 1)

  expect(keyframes.at(0)).toMatchObject({
    opacity: 0,
    transform: initialTransform,
  })
  expect(keyframes.at(-1)).toMatchObject({
    opacity: 0,
    transform: 'translate(900px, 40px) translate(-50%, -50%) rotate(0deg) scale(0.5)',
  })
})
