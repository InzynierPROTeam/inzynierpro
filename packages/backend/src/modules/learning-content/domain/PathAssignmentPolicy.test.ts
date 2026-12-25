import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'

import { UnavailableQuestionPath } from './LearningContentErrors.js'
import * as PathAssignmentPolicy from './PathAssignmentPolicy.js'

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
