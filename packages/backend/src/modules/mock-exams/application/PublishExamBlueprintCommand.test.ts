import { describe, expect, it } from '@effect/vitest'
import { firstExamBlueprintVersion } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/BlueprintStubs.js'
import { ExamBlueprintPublication } from './ExamBlueprintPublication.js'
import { ExamBlueprintRepository } from './ports/ExamBlueprintRepository.js'
import * as PublishExamBlueprintCommand from './PublishExamBlueprintCommand.js'

const publishing = PublishExamBlueprintCommand.execute({
  actorId: fix.actorId,
  draft: fix.draft,
})

const world = ({ refused = false } = {}) => {
  const journal = fix.makeStaffJournal({ refused })

  const layer = Layer.mergeAll(
    journal.staff,
    Layer.mock(ExamBlueprintRepository, { nextId: Effect.succeed(fix.blueprintId) }),
    Layer.mock(ExamBlueprintPublication, {
      publishVersion: () => journal.note('publish').pipe(Effect.as(firstExamBlueprintVersion)),
    }),
  )

  return { journal, layer }
}

describe('publishing a new exam blueprint', () => {
  it.effect('publishes its first version and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      const published = yield* publishing

      expect(published.version).toBe(firstExamBlueprintVersion)
      expect(journal.entries).toContain(`activity publish_exam_blueprint ${published.id}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('is refused to staff without the permission', () => {
    const { journal, layer } = world({ refused: true })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(publishing))._tag).toBe('StaffPermissionMissing')
      expect(journal.entries).not.toContain('publish')
    }).pipe(Effect.provide(layer))
  })
})
