import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as GetDocumentQuestionsQuery from './GetDocumentQuestionsQuery.js'

const { pathId, userId } = ApplicationFixtures

describe('GetDocumentQuestionsQuery', () => {
  const input = {
    userId,
    pathId,
    documentId: StudyFixtures.documentId,
    page: ApplicationFixtures.page,
  }

  const reading = (asked: Array<unknown>) =>
    Layer.mock(StudyMaterialReader)({
      documentQuestions: (learner, path, documentId, page) =>
        Effect.sync(() => {
          asked.push({ userId: learner, pathId: path, documentId, page })

          return ApplicationFixtures.emptyPage
        }),
    })

  it.effect('reads for this learner and path in the asked scope', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const found = yield* GetDocumentQuestionsQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.assignedPath, reading(asked))),
      )

      expect(found).toEqual(ApplicationFixtures.emptyPage)
      expect(asked).toEqual([input])
    }),
  )

  it.effect('refuses a path the learner does not have before reading anything', () =>
    Effect.gen(function* () {
      const asked: Array<unknown> = []

      const error = yield* GetDocumentQuestionsQuery.execute(input).pipe(
        Effect.provide(Layer.mergeAll(ApplicationFixtures.unassignedPath, reading(asked))),
        Effect.flip,
      )

      expect(error._tag).toBe('PathPermissionDenied')
      expect(asked).toEqual([])
    }),
  )
})
