import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime, Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ChamberContactRepository } from '../../application/ports/ChamberContactRepository.js'
import { ManagedContactReader } from '../../application/ports/ManagedContactReader.js'
import type { ChamberOwner } from '../../domain/ManagedContacts.js'
import * as contacts from '../../testing/ContactStubs.js'
import * as SqlChamberContactRepository from './SqlChamberContactRepository.js'
import * as SqlManagedContactReader from './SqlManagedContactReader.js'

const general: ChamberOwner = {
  kind: 'general',
  id: GeneralChamberId.make('50000000-0000-7000-8000-000000000002'),
}

const district: ChamberOwner = {
  kind: 'district',
  id: DistrictChamberId.make('51000000-0000-7000-8000-000000000003'),
}

const created = DateTime.makeUnsafe('2027-01-01T00:00:00.000Z')
const checked = DateTime.makeUnsafe('2027-02-01T00:00:00.000Z')

const entry = {
  ...contacts.officeEntry,
  phones: [{ value: '123', label: Option.some('Sekretariat') }],
  emails: [{ value: 'biuro@example.org', label: Option.none<string>() }],
}

integration('SqlChamberContactRepository', shared => {
  shared.layer(
    onTestDatabase(
      Layer.mergeAll(
        SqlChamberContactRepository.layer,
        SqlManagedContactReader.layer,
        Transaction.layer,
      ),
    ),
  )(it => {
    it.effect.each([general, district])(
      'keeps the contacts of a $kind chamber from creation to deletion',
      owner =>
        Effect.gen(function* () {
          const chamberContactRepository = yield* ChamberContactRepository
          const managedContactReader = yield* ManagedContactReader

          const officeId = yield* chamberContactRepository.createOffice(owner, entry, created)

          const websiteId = yield* chamberContactRepository.createWebsite(
            owner,
            contacts.websiteEntry,
            created,
          )

          const stored = yield* managedContactReader.contacts(owner)

          expect(stored.offices).toContainEqual({ ...entry, id: officeId, checkedAt: created })
          expect(stored.websites).toContainEqual({
            ...contacts.websiteEntry,
            id: websiteId,
            checkedAt: created,
          })

          yield* chamberContactRepository.checkChamber(owner, checked)

          const refreshed = yield* managedContactReader.contacts(owner)

          expect(refreshed.offices).toContainEqual({ ...entry, id: officeId, checkedAt: checked })

          const saved = { ...entry, name: 'Nowe biuro', phones: [], emails: [] }

          expect(yield* chamberContactRepository.saveOffice(officeId, saved, created)).toBe(true)
          expect(
            yield* chamberContactRepository.saveWebsite(websiteId, contacts.websiteEntry, checked),
          ).toBe(true)

          const office = { type: 'office' as const, id: officeId }
          const website = { type: 'website' as const, id: websiteId }

          expect(yield* chamberContactRepository.checkRecord(office, checked)).toBe(true)
          expect(yield* chamberContactRepository.checkRecord(website, checked)).toBe(true)

          const edited = yield* managedContactReader.contacts(owner)

          expect(edited.offices).toContainEqual({ ...saved, id: officeId, checkedAt: checked })
          expect(yield* chamberContactRepository.deleteRecord(office)).toBe(true)
          expect(yield* chamberContactRepository.deleteRecord(website)).toBe(true)
          expect(yield* chamberContactRepository.deleteRecord(office)).toBe(false)
          expect(yield* chamberContactRepository.saveOffice(officeId, saved, created)).toBe(false)
        }),
    )

    it.effect('makes a second editor wait for the chamber', () =>
      Effect.gen(function* () {
        const chamberContactRepository = yield* ChamberContactRepository
        const transaction = yield* Transaction

        for (const owner of [general, district]) {
          const lock = chamberContactRepository.lockOwner(owner)
          const [first, second] = yield* overlap(lock, transaction.run(lock))

          expect([first, second]).toEqual([true, true])
        }
      }),
    )
  })
})
