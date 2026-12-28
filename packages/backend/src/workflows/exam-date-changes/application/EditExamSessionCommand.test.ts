import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer, Option } from 'effect'
import { ExamDateAnnouncements } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import { ExamSessionEditing } from '~backend/modules/qualifications/public.js'
import { StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as EditExamSessionCommand from './EditExamSessionCommand.js'

const actorId = UserId.make('0198a000-0000-7000-8000-00000000000a')
const learnerId = UserId.make('0198a000-0000-7000-8000-00000000000b')
const pathId = QualificationPathId.make('80000000-0000-7000-8000-000000000001')
const sessionId = ExamSessionId.make('90000000-0000-7000-8000-000000000001')

const entry = {
  name: 'Sesja Wiosenna',
  writtenAt: DateTime.makeUnsafe('2027-05-28T09:00:00.000Z'),
  isConfirmed: true,
  oralPlanningAt: DateTime.makeUnsafe('2027-06-01T09:00:00.000Z'),
  selectionClosesAt: DateTime.makeUnsafe('2027-07-01T09:00:00.000Z'),
  published: true,
  sourceUrl: 'https://example.org',
}

const world = ({ announces = true, refused = false } = {}) => {
  const journal = makeJournal()

  const layer = Layer.mergeAll(
    journal.transaction,
    Layer.mock(StaffChanges, {
      perform: (_, permission, operation) =>
        journal
          .note(`require ${permission}`)
          .pipe(
            Effect.andThen(
              refused ? Effect.fail(new StaffPermissionMissing({ permission })) : Effect.void,
            ),
            Effect.andThen(operation),
          ),
    }),
    Layer.mock(ExamSessionEditing, {
      edit: () => Effect.succeed({ announcesWrittenDate: announces }),
    }),
    Layer.mock(LearnerPaths, {
      sessionLearners: () => Effect.succeed([{ userId: learnerId, qualificationPathId: pathId }]),
    }),
    Layer.mock(ExamDateAnnouncements, {
      announce: (session, learnersAfter) =>
        learnersAfter(Option.none(), 500).pipe(
          Effect.flatMap(learners =>
            journal.note(
              `announce ${session.name} to ${learners.map(learner => learner.userId).join()}`,
            ),
          ),
        ),
    }),
  )

  return { journal, layer }
}

const editing = EditExamSessionCommand.execute({ actorId, sessionId, entry })

describe('editing an exam session', () => {
  it.effect('notifies the learners with that goal about an announced written date', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      yield* editing

      expect(journal.entries).toEqual([
        'begin',
        'require chambers:manage',
        `announce ${entry.name} to ${learnerId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('notifies nobody about other changes', () => {
    const { journal, layer } = world({ announces: false })

    return Effect.gen(function* () {
      yield* editing

      expect(journal.entries).toEqual(['begin', 'require chambers:manage', 'commit'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('requires the chambers permission', () => {
    const { journal, layer } = world({ refused: true })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(editing))._tag).toBe('StaffPermissionMissing')
      expect(journal.entries).toEqual(['begin', 'require chambers:manage', 'rollback'])
    }).pipe(Effect.provide(layer))
  })
})
