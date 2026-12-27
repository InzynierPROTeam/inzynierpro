import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime, Effect, Layer } from 'effect'

import * as fix from '../testing/CatalogueStubs.js'
import * as CreateExamSessionCommand from './CreateExamSessionCommand.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'

const id = ExamSessionId.make('90000000-0000-7000-8000-000000000099')
const at = DateTime.makeUnsafe('2031-05-23T07:00:00.000Z')

const creating = CreateExamSessionCommand.execute({
  actorId: fix.actorId,
  generalChamberId: GeneralChamberId.make('50000000-0000-7000-8000-000000000001'),
  entry: {
    name: 'Sesja',
    writtenAt: at,
    isConfirmed: false,
    oralPlanningAt: at,
    selectionClosesAt: at,
    published: false,
    sourceUrl: 'https://example.org',
  },
})

const world = ({ chamber = true } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(ChamberDirectoryRepository, {
      hasGeneralChamber: () => Effect.succeed(chamber),
      createSession: () => Effect.succeed(id),
    }),
  )

  return { journal, layer }
}

describe('creating an exam session', () => {
  it.effect('saves it and logs it', () => {
    const { journal, layer } = world()

    return Effect.gen(function* () {
      expect(yield* creating).toEqual({ id })
      expect(journal.entries).toContain(`activity create_exam_session ${id}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses an unknown general chamber', () => {
    const { journal, layer } = world({ chamber: false })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(creating))._tag).toBe('ChamberRecordNotFound')
      expect(journal.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
