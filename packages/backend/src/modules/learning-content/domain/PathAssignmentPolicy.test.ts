import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { Effect } from 'effect'

import { UnavailableQuestionPath } from './LearningContentErrors.js'
import * as PathAssignmentPolicy from './PathAssignmentPolicy.js'
import { WrittenClassification } from './QuestionDraft.js'

const path = (number: number) =>
  QualificationPathId.make(`70000000-0000-7000-8000-00000000000${number}`)

describe('choosing the paths of a question', () => {
  it.effect('adds what is newly chosen and removes what is no longer chosen', () =>
    Effect.gen(function* () {
      const changes = yield* PathAssignmentPolicy.pathChanges({
        chosen: [path(2), path(3), path(3)],
        available: [path(1), path(2), path(3)],
        assigned: [path(1), path(2)],
      })

      expect(changes).toEqual({ added: [path(3)], removed: [path(1)] })
    }),
  )

  it.effect('refuses a path the question is not available for', () =>
    Effect.gen(function* () {
      const refused = yield* Effect.flip(
        PathAssignmentPolicy.pathChanges({
          chosen: [path(1), path(4)],
          available: [path(1)],
          assigned: [],
        }),
      )

      expect(refused).toBeInstanceOf(UnavailableQuestionPath)
    }),
  )
})

it('only accepts one editorial importance per path and difficulty from one to three', () => {
  const pathId = '10000000-0000-7000-8000-000000000001'
  const entry = { pathId, importance: 'standard' }
  const accepts = Schema.is(WrittenClassification)
  expect(accepts({ difficulty: 3, importance: [entry] })).toBe(true)
  expect(accepts({ difficulty: 4, importance: [] })).toBe(false)
  expect(accepts({ difficulty: 0, importance: [] })).toBe(false)
  expect(accepts({ difficulty: null, importance: [entry, entry] })).toBe(false)
  expect(accepts({ difficulty: null, importance: [{ pathId, importance: 'doubtful' }] })).toBe(
    false,
  )
})
