import { expect } from '@effect/vitest'
import { ProcessStageCode } from '@inzpro/domain/modules/qualification-process/process-stage'
import { DateTime, Effect, Layer, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ChamberContactRepository } from '../../application/ports/ChamberContactRepository.js'
import { ChamberDataReader } from '../../application/ports/ChamberDataReader.js'
import { ProcessEditingRepository } from '../../application/ports/ProcessEditingRepository.js'
import * as contact from '../../testing/ContactStubs.js'
import * as process from '../../testing/ProcessStubs.js'
import * as SqlChamberContactRepository from './SqlChamberContactRepository.js'
import * as SqlChamberDataReader from './SqlChamberDataReader.js'
import * as SqlProcessEditingRepository from './SqlProcessEditingRepository.js'

const past = DateTime.makeUnsafe('2020-01-01T00:00:00.000Z')
const longAgo = DateTime.makeUnsafe('2000-01-01T00:00:00.000Z')

integration('SqlChamberDataReader', shared => {
  shared.layer(
    onTestDatabase(
      Layer.mergeAll(
        SqlChamberDataReader.layer,
        SqlChamberContactRepository.layer,
        SqlProcessEditingRepository.layer,
      ),
    ),
  )(it => {
    it.effect('reads contact checks and the sessions still ahead', () =>
      Effect.gen(function* () {
        const chamberDataReader = yield* ChamberDataReader

        const { contacts, sessions } = yield* chamberDataReader.facts(past)

        const later = yield* chamberDataReader.facts(
          DateTime.makeUnsafe('2100-01-01T00:00:00.000Z'),
        )

        expect(contacts.length).toBeGreaterThan(0)
        expect(sessions.length).toBeGreaterThan(0)
        expect(sessions.every(session => session.unconfirmedStageDates <= session.stageDates)).toBe(
          true,
        )
        expect(later.sessions).toEqual([])
      }),
    )

    it.effect('ignores records that learners do not see', () =>
      Effect.gen(function* () {
        const chamberDataReader = yield* ChamberDataReader
        const chamberContactRepository = yield* ChamberContactRepository
        const processEditingRepository = yield* ProcessEditingRepository
        const before = yield* chamberDataReader.facts(past)

        yield* chamberContactRepository.createOffice(
          contact.owner,
          { ...contact.officeEntry, isPrimary: false, sortOrder: 902, published: false },
          longAgo,
        )

        const stageId = yield* processEditingRepository
          .createStage(
            {
              ...process.stageEntry,
              sortOrder: 902,
              published: false,
              generalChamberId: process.chamberId,
              code: ProcessStageCode.make('hidden-stage'),
            },
            longAgo,
          )
          .pipe(
            Effect.catchCause(() =>
              Effect.die('the hidden stage code must be free in the seeded chamber'),
            ),
          )

        yield* processEditingRepository.createDate(
          { ...process.scope, stageId },
          process.dateEntry,
          Option.none(),
          longAgo,
        )

        expect(yield* chamberDataReader.facts(past)).toEqual(before)
      }),
    )
  })
})
