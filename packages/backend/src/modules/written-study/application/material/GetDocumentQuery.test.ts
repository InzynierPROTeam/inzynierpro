import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as GetDocumentQuery from './GetDocumentQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetDocumentQuery', () => {
  const input = { userId, pathId, documentId: StudyFixtures.documentId }

  const material = (found: boolean) =>
    Layer.mergeAll(
      ApplicationFixtures.assignedPath,
      Layer.mock(StudyMaterialReader)({
        learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress(4, 4)),
        document: (_, __, round) =>
          Effect.succeed(
            found ? Option.some(ApplicationFixtures.documentPool(4, round)) : Option.none(),
          ),
      }),
    )

  it.effect('counts coverage in the round that follows a completed one', () =>
    Effect.gen(function* () {
      const { document } = yield* GetDocumentQuery.execute(input).pipe(
        Effect.provide(material(true)),
      )

      expect(document.completedQuestionCount).toBe(2)
    }),
  )

  it.effect('refuses a document outside the path', () =>
    Effect.gen(function* () {
      const error = yield* GetDocumentQuery.execute(input).pipe(
        Effect.provide(material(false)),
        Effect.flip,
      )

      expect(error._tag).toBe('StudyDocumentNotFound')
    }),
  )
})
