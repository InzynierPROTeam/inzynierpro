import { websiteKind } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  ChamberContactsRepository,
  type ChamberContactPublication,
} from '~backend/modules/exam-calendar/application/ChamberContactsRepository.js'
import type { ChamberWebsite } from '~backend/modules/exam-calendar/domain/ChamberContactModel.js'

import { runFixture } from './RunFixture.js'

export const fixtureContactsDistrict = DistrictChamberId.make(
  '51000000-0000-7000-8000-000000000011',
)

export const fixtureContactPublication: ChamberContactPublication = {
  generalChamberId: Option.none(),
  districtChamberId: Option.some(fixtureContactsDistrict),
  sortOrder: 1,
  published: true,
}

export const fixtureChamberOffice = () => ({
  name: 'Fixture office',
  address: 'Fixture address',
  isPrimary: false,
  openingHours: Option.some('Monday 9–15'),
  sourceUrl: 'https://example.com/office',
  checkedAt: DateTime.makeUnsafe('2026-11-20T12:00:00.000Z'),
  phones: [
    { value: '+48 111 111 111', label: Option.some('Reception') },
    { value: '+48 222 222 222', label: Option.none() },
  ],
  emails: [{ value: 'office@example.com', label: Option.none() }],
  ...fixtureContactPublication,
})

export const fixtureChamberWebsite = (): Omit<ChamberWebsite, 'id'> &
  ChamberContactPublication => ({
  url: 'https://example.com/',
  label: Option.none<string>(),
  kind: websiteKind,
  sourceUrl: 'https://example.com/source',
  checkedAt: DateTime.makeUnsafe('2026-11-21T12:00:00.000Z'),
  ...fixtureContactPublication,
})

export const createChamberContactFixture = () =>
  runFixture(
    Transaction.use(transaction =>
      transaction.run(
        Effect.gen(function* () {
          const chamberContactsRepository = yield* ChamberContactsRepository

          const addOffice = (overrides: Partial<ReturnType<typeof fixtureChamberOffice>> = {}) => {
            const office = { ...fixtureChamberOffice(), ...overrides }

            return Effect.map(chamberContactsRepository.createOffice(office), id => ({
              id,
              ...office,
            }))
          }

          const addWebsite = (
            overrides: Partial<ReturnType<typeof fixtureChamberWebsite>> = {},
          ) => {
            const website = { ...fixtureChamberWebsite(), ...overrides }

            return Effect.map(chamberContactsRepository.createWebsite(website), id => ({
              id,
              ...website,
            }))
          }

          yield* addOffice({ published: false, name: 'Hidden office', sortOrder: -1 })
          const laterOffice = yield* addOffice({ name: 'Later office', sortOrder: 2 })

          const primaryOffice = yield* addOffice({
            name: 'Primary office',
            isPrimary: true,
            sortOrder: 100,
          })

          const earlierOffice = yield* addOffice({ name: 'Earlier office', sortOrder: 1 })

          yield* addWebsite({ published: false, sortOrder: -1 })

          const laterWebsite = yield* addWebsite({
            url: 'https://example.com/later',
            sortOrder: 2,
          })

          const earlierWebsite = yield* addWebsite({
            url: 'https://example.com/earlier',
            sortOrder: 1,
          })

          return { primaryOffice, earlierOffice, laterOffice, earlierWebsite, laterWebsite }
        }),
      ),
    ),
  )

export const fixtureGeneralChamberId = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')
