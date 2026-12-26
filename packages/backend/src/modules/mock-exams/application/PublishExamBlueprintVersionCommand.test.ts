import { describe, expect, it } from '@effect/vitest'
import { ExamBlueprintVersion } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/BlueprintStubs.js'
import { ExamBlueprintPublication } from './ExamBlueprintPublication.js'
import { ExamBlueprintRepository } from './ports/ExamBlueprintRepository.js'
import * as PublishExamBlueprintVersionCommand from './PublishExamBlueprintVersionCommand.js'

const second = ExamBlueprintVersion.make(2)

const publishing = PublishExamBlueprintVersionCommand.execute({
  actorId: fix.actorId,
  blueprintId: fix.blueprintId,
  draft: fix.draft,
})

const world = ({ exists = true } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.mergeAll(
    journal.staff,
    Layer.mock(ExamBlueprintPublication, {
      publishVersion: () => journal.note('publish').pipe(Effect.as(second)),
    }),
    Layer.mock(ExamBlueprintRepository, {
      latest: () => Effect.succeed(exists ? Option.some(fix.blueprint) : Option.none()),
    }),
  )

  return { journal, layer }
}

describe('publishing a version of an exam blueprint', () => {
  it.effect('publishes the next version and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      expect(yield* publishing).toEqual({ id: fix.blueprintId, version: second })
      expect(journal.entries).toContain(
        `activity publish_exam_blueprint_version ${fix.blueprintId}`,
      )
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a blueprint that does not exist', () => {
    const { journal, layer } = world({ exists: false })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(publishing))._tag).toBe('ExamBlueprintNotFound')
      expect(journal.entries).not.toContain('publish')
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
