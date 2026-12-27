import { expect } from '@effect/vitest'
import {
  DistrictChamberId,
  iarpZachodniopomorskaDistrictChamberCode,
  piibMazowieckaDistrictChamberCode,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import {
  formalitiesProcessStagePhase,
  ProcessStageCode,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import {
  ChamberDirectoryRepository,
  recordDeleted,
  recordInUse,
  recordMissing,
} from '../../application/ports/ChamberDirectoryRepository.js'
import { ProcessEditingRepository } from '../../application/ports/ProcessEditingRepository.js'
import * as SqlChamberDirectoryRepository from './SqlChamberDirectoryRepository.js'
import * as SqlProcessEditingRepository from './SqlProcessEditingRepository.js'

const architects = GeneralChamberId.make('50000000-0000-7000-8000-000000000002')
const seededSession = ExamSessionId.make('90000000-0000-7000-8000-000000000001')
const lastDistrictChamber = DistrictChamberId.make('51000000-0000-7000-8000-000000000032')

const checkedAt = DateTime.makeUnsafe('2026-12-01T00:00:00.000Z')

const entry = {
  name: 'Sesja testowa',
  writtenAt: DateTime.makeUnsafe('2031-05-23T07:00:00.000Z'),
  isConfirmed: false,
  oralPlanningAt: DateTime.makeUnsafe('2031-06-06T07:00:00.000Z'),
  selectionClosesAt: DateTime.makeUnsafe('2031-06-30T21:59:00.000Z'),
  published: false,
  sourceUrl: 'https://example.org',
}

integration('SqlChamberDirectoryRepository', shared => {
  shared.layer(
    onTestDatabase(
      Layer.mergeAll(
        SqlChamberDirectoryRepository.layer,
        SqlProcessEditingRepository.layer,
        Transaction.layer,
      ),
    ),
  )(it => {
    it.effect('creates, locks, saves and deletes one exam session', () =>
      Effect.gen(function* () {
        const chamberDirectoryRepository = yield* ChamberDirectoryRepository
        const other = yield* chamberDirectoryRepository.createSession(architects, entry, checkedAt)
        const id = yield* chamberDirectoryRepository.createSession(architects, entry, checkedAt)
        const saved = { ...entry, name: 'Sesja przesunięta', isConfirmed: true }

        yield* chamberDirectoryRepository.saveSession(id, saved, checkedAt)

        const found = yield* chamberDirectoryRepository.lockSession(id)
        const untouched = yield* chamberDirectoryRepository.lockSession(other)

        expect(found).toEqual(
          Option.some({ ...saved, checkedAt, id, generalChamberId: architects }),
        )
        expect(untouched).toEqual(
          Option.some({ ...entry, checkedAt, id: other, generalChamberId: architects }),
        )
        expect(yield* chamberDirectoryRepository.deleteSession(id)).toBe(recordDeleted)
        expect(yield* chamberDirectoryRepository.deleteSession(id)).toBe(recordMissing)
        expect(yield* chamberDirectoryRepository.deleteSession(other)).toBe(recordDeleted)
      }),
    )

    it.effect('deletes a session whose only stage date was removed', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const chamberDirectoryRepository = yield* ChamberDirectoryRepository
          const processEditingRepository = yield* ProcessEditingRepository

          const examSessionId = yield* chamberDirectoryRepository.createSession(
            architects,
            entry,
            checkedAt,
          )

          const stageId = yield* QualificationFixtures.addProcessStage({
            generalChamberId: architects,
            code: ProcessStageCode.make('removed-date'),
            name: 'removed-date',
            description: paragraphs('removed-date'),
            phase: formalitiesProcessStagePhase,
            sortOrder: 903,
            published: true,
            sourceUrl: entry.sourceUrl,
            checkedAt,
          })

          const dateId = yield* QualificationFixtures.addProcessStageDate({
            stageId,
            examSessionId,
            districtChamberId: Option.none(),
            startsAt: checkedAt,
            endsAt: Option.none(),
            isConfirmed: true,
            sourceUrl: entry.sourceUrl,
            checkedAt,
          })

          yield* processEditingRepository.removeDate(dateId, checkedAt)

          expect(yield* chamberDirectoryRepository.deleteSession(examSessionId)).toBe(recordDeleted)
        }),
      ),
    )

    it.effect('makes a second editor wait for each locked row', () =>
      Effect.gen(function* () {
        const chamberDirectoryRepository = yield* ChamberDirectoryRepository
        const transaction = yield* Transaction
        const session = chamberDirectoryRepository.lockSession(seededSession)
        const owner = chamberDirectoryRepository.lockDistrictChamberOwner(lastDistrictChamber)
        const chamber = chamberDirectoryRepository.lockGeneralChamber('iarp')

        const [heldSession, waitingSession] = yield* overlap(session, transaction.run(session))
        const [heldOwner, waitingOwner] = yield* overlap(owner, transaction.run(chamber))
        const [heldChamber, waitingChamber] = yield* overlap(chamber, transaction.run(owner))

        expect(waitingSession).toEqual(heldSession)
        expect(waitingChamber).toEqual(heldOwner)
        expect(waitingOwner).toEqual(heldChamber)
      }),
    )

    it.effect('reports a session in use instead of deleting it', () =>
      Effect.gen(function* () {
        const chamberDirectoryRepository = yield* ChamberDirectoryRepository

        expect(yield* chamberDirectoryRepository.deleteSession(seededSession)).toBe(recordInUse)
      }),
    )

    it.effect('deletes, creates and saves a district chamber', () =>
      Effect.gen(function* () {
        const chamberDirectoryRepository = yield* ChamberDirectoryRepository
        const transaction = yield* Transaction
        const code = iarpZachodniopomorskaDistrictChamberCode

        const chamber = {
          name: 'Izba',
          shortName: 'Izba',
          sortOrder: 900,
          published: false,
          sourceUrl: 'https://example.org',
        }

        const outcome = yield* transaction
          .run(
            Effect.gen(function* () {
              const deletion =
                yield* chamberDirectoryRepository.deleteDistrictChamber(lastDistrictChamber)

              const takenAfterDeletion =
                yield* chamberDirectoryRepository.hasDistrictChamberCode(code)

              const id = yield* chamberDirectoryRepository.createDistrictChamber(
                {
                  ...chamber,
                  code,
                  generalChamberId: architects,
                },
                checkedAt,
              )

              yield* chamberDirectoryRepository.saveDistrictChamber(
                id,
                {
                  ...chamber,
                  sortOrder: 901,
                },
                checkedAt,
              )

              return yield* Effect.fail({
                deletion,
                takenAfterDeletion,
                owner: yield* chamberDirectoryRepository.lockDistrictChamberOwner(id),
                ownOrder: yield* chamberDirectoryRepository.isDistrictOrderTaken(
                  architects,
                  901,
                  Option.some(id),
                ),
                othersOrder: yield* chamberDirectoryRepository.isDistrictOrderTaken(
                  architects,
                  901,
                  Option.none(),
                ),
                previousOrder: yield* chamberDirectoryRepository.isDistrictOrderTaken(
                  architects,
                  900,
                  Option.none(),
                ),
              })
            }),
          )
          .pipe(Effect.flip)

        expect(outcome).toEqual({
          deletion: recordDeleted,
          takenAfterDeletion: false,
          owner: Option.some(architects),
          ownOrder: false,
          othersOrder: true,
          previousOrder: false,
        })
        expect(
          yield* chamberDirectoryRepository.hasDistrictChamberCode(
            piibMazowieckaDistrictChamberCode,
          ),
        ).toBe(true)
      }),
    )

    it.effect('refreshes the checked date of one record', () =>
      Effect.gen(function* () {
        const chamberDirectoryRepository = yield* ChamberDirectoryRepository
        const later = DateTime.makeUnsafe('2027-01-01T00:00:00.000Z')
        const id = yield* chamberDirectoryRepository.createSession(architects, entry, checkedAt)

        expect(yield* chamberDirectoryRepository.checkSession(id, later)).toBe(true)
        expect(yield* chamberDirectoryRepository.lockSession(id)).toMatchObject(
          Option.some({ checkedAt: later }),
        )
        expect(yield* chamberDirectoryRepository.deleteSession(id)).toBe(recordDeleted)
        expect(yield* chamberDirectoryRepository.checkSession(id, later)).toBe(false)
        expect(
          yield* chamberDirectoryRepository.checkDistrictChamber(lastDistrictChamber, later),
        ).toBe(true)
      }),
    )

    it.effect('finds a general chamber by its code', () =>
      Effect.gen(function* () {
        const chamberDirectoryRepository = yield* ChamberDirectoryRepository

        expect(yield* chamberDirectoryRepository.lockGeneralChamber('iarp')).toEqual(
          Option.some(architects),
        )
        expect(yield* chamberDirectoryRepository.lockGeneralChamber('brak')).toEqual(Option.none())
        expect(yield* chamberDirectoryRepository.hasGeneralChamber(architects)).toBe(true)
      }),
    )
  })
})
