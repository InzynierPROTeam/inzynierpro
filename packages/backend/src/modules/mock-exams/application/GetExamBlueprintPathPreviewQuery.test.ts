import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  examDocumentOutsidePath,
  ExamSectionPosition,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/BlueprintStubs.js'
import * as GetExamBlueprintPathPreviewQuery from './GetExamBlueprintPathPreviewQuery.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'

const reading = (blueprintId = fix.blueprintId) =>
  GetExamBlueprintPathPreviewQuery.execute({
    actorId: fix.actorId,
    blueprintId,
    pathId: fix.pathId,
  })

const world = ({ onPath = true } = {}) =>
  Layer.merge(
    fix.makeStaffJournal().staff,
    Layer.mock(ExamBlueprintReader, {
      managed: id =>
        Effect.succeed(id === fix.blueprintId ? Option.some(fix.blueprint) : Option.none()),
      scopeDocuments: () =>
        Effect.succeed(onPath ? [{ pathId: fix.pathId, documentId: fix.lawId, title: 'Law' }] : []),
      pathAvailability: () =>
        Effect.succeed([
          { position: ExamSectionPosition.make(1), availableQuestionCount: QuestionCount.make(5) },
        ]),
    }),
  )

describe('previewing an exam blueprint on a path', () => {
  it.effect('counts the questions each section can draw from', () =>
    Effect.gen(function* () {
      expect(yield* reading()).toEqual({
        violation: Option.none(),
        sections: [{ position: 1, name: 'Law', questionCount: 2, availableQuestionCount: 5 }],
      })
    }).pipe(Effect.provide(world())),
  )

  it.effect('tells why the blueprint cannot be assigned to the path', () =>
    Effect.gen(function* () {
      expect((yield* reading()).violation).toEqual(Option.some(examDocumentOutsidePath))
    }).pipe(Effect.provide(world({ onPath: false }))),
  )

  it.effect('refuses a blueprint that does not exist', () =>
    Effect.gen(function* () {
      const missing = ExamBlueprintId.make(fix.actorId)

      expect((yield* Effect.flip(reading(missing)))._tag).toBe('ExamBlueprintNotFound')
    }).pipe(Effect.provide(world())),
  )
})
