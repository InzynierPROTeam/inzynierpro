import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as GetSessionPreviewQuery from './GetSessionPreviewQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetSessionPreviewQuery', () => {
  it.effect('previews the asked document', () =>
    Effect.gen(function* () {
      const preview = yield* GetSessionPreviewQuery.execute({
        userId,
        pathId,
        documentId: Option.some(StudyFixtures.documentId),
        fromDocumentId: Option.none(),
      }).pipe(
        Effect.provide(
          Layer.mergeAll(
            ApplicationFixtures.assignedPath,
            Layer.mock(StudyMaterialReader)({
              learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
              document: () => Effect.succeedSome(ApplicationFixtures.documentPool(8, 0)),
            }),
          ),
        ),
      )

      expect(Option.getOrThrow(preview).availableQuestionCount).toBe(8)
    }),
  )
})
