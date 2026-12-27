import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as DeleteExamSessionCommand from './DeleteExamSessionCommand.js'
import {
  ChamberDirectoryRepository,
  type RecordDeletion,
  recordDeleted,
  recordInUse,
  recordMissing,
} from './ports/ChamberDirectoryRepository.js'

const sessionId = ExamSessionId.make('90000000-0000-7000-8000-000000000099')

const deleting = DeleteExamSessionCommand.execute({ actorId: fix.actorId, sessionId })

const world = (deletion: RecordDeletion) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(ChamberDirectoryRepository, { deleteSession: () => Effect.succeed(deletion) }),
  )

  return { journal, layer }
}

describe('deleting an exam session', () => {
  it.effect('deletes it and leaves the trace in the activity log', () => {
    const { journal, layer } = world(recordDeleted)

    return Effect.gen(function* () {
      yield* deleting

      expect(journal.entries).toContain(`activity delete_exam_session ${sessionId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each<{ deletion: RecordDeletion; error: string }>([
    { deletion: recordMissing, error: 'ChamberRecordNotFound' },
    { deletion: recordInUse, error: 'ChamberRecordInUse' },
  ])('refuses a $deletion record', ({ deletion, error }) => {
    const { journal, layer } = world(deletion)

    return Effect.gen(function* () {
      expect((yield* Effect.flip(deleting))._tag).toBe(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
