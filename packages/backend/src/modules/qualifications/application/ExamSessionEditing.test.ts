import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime, Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { ExamSessionEditing } from './ExamSessionEditing.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'

const sessionId = ExamSessionId.make('90000000-0000-7000-8000-000000000001')
const writtenAt = DateTime.makeUnsafe('2031-05-23T07:00:00.000Z')

const entry = {
  name: 'Sesja',
  writtenAt,
  isConfirmed: true,
  oralPlanningAt: writtenAt,
  selectionClosesAt: writtenAt,
  published: true,
  sourceUrl: 'https://example.org',
}

const world = ({ found = true } = {}) => {
  const journal = makeJournal()

  const stored = {
    ...entry,
    isConfirmed: false,
    checkedAt: writtenAt,
    id: sessionId,
    generalChamberId: GeneralChamberId.make('50000000-0000-7000-8000-000000000001'),
  }

  const layer = ExamSessionEditing.layer.pipe(
    Layer.provide(
      Layer.mock(ChamberDirectoryRepository, {
        lockSession: () =>
          journal.note('lock').pipe(Effect.as(found ? Option.some(stored) : Option.none())),
        saveSession: () => journal.note('save'),
      }),
    ),
  )

  return { journal, layer }
}

const editing = ExamSessionEditing.use(examSessionEditing =>
  examSessionEditing.edit(sessionId, entry),
)

describe('editing exam session dates', () => {
  it.effect('compares the new written date with the locked one before saving', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      expect(yield* editing).toEqual({ announcesWrittenDate: true })
      expect(journal.entries).toEqual(['lock', 'save'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('saves nothing for an unknown session', () => {
    const { journal, layer } = world({ found: false })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(editing))._tag).toBe('ChamberRecordNotFound')
      expect(journal.entries).toEqual(['lock'])
    }).pipe(Effect.provide(layer))
  })
})
