import { describe, expect, it } from '@effect/vitest'
import { examDocumentOutsidePath } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Layer } from 'effect'

import { InvalidExamBlueprint } from '../domain/MockExamErrors.js'
import * as fix from '../testing/BlueprintStubs.js'
import * as AssignExamBlueprintCommand from './AssignExamBlueprintCommand.js'
import { ExamBlueprintPublication } from './ExamBlueprintPublication.js'

const assigning = AssignExamBlueprintCommand.execute({
  actorId: fix.actorId,
  blueprintId: fix.blueprintId,
  pathId: fix.pathId,
})

const refusal = new InvalidExamBlueprint({ reason: examDocumentOutsidePath })

const world = ({ invalid = false } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(ExamBlueprintPublication, {
      assign: () => (invalid ? Effect.fail(refusal) : journal.note('assign')),
    }),
  )

  return { journal, layer }
}

describe('assigning an exam blueprint to a path', () => {
  it.effect('assigns it and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      yield* assigning

      expect(journal.entries).toContain('assign')
      expect(journal.entries).toContain(`activity assign_exam_blueprint ${fix.blueprintId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('logs nothing when the assignment is refused', () => {
    const { journal, layer } = world({ invalid: true })

    return Effect.gen(function* () {
      expect(yield* Effect.flip(assigning)).toEqual(refusal)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
