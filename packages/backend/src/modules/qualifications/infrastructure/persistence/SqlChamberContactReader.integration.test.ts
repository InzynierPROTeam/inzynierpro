import { expect } from '@effect/vitest'
import { websiteKind } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option, Result } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ChamberContactReader } from '../../application/ports/ChamberContactReader.js'
import * as Qualifications from '../../layers.js'

const engineers = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')
const engineersPath = QualificationPathId.make('10000000-0000-7000-8000-000000000001')
const district = DistrictChamberId.make('51000000-0000-7000-8000-000000000002')

const checkedAt = DateTime.makeUnsafe('2026-11-20T12:00:00.000Z')

const owner = {
  generalChamberId: Option.none<GeneralChamberId>(),
  districtChamberId: Option.some(district),
  published: true,
  sourceUrl: 'https://example.com/source',
  checkedAt,
}

const office = (
  name: string,
  sortOrder: number,
  isPrimary = false,
): QualificationFixtures.NewChamberOffice => ({
  ...owner,
  name,
  address: 'Address',
  isPrimary,
  openingHours: Option.none<string>(),
  sortOrder,
  phones: [],
  emails: [],
})

const website = (url: string, sortOrder: number): QualificationFixtures.NewChamberWebsite => ({
  ...owner,
  url,
  label: Option.none<string>(),
  kind: websiteKind,
  sortOrder,
})

integration('SqlChamberContactReader', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('shows the published contacts of a chamber, the main office first', () =>
      QualificationFixtures.rolledBack(
        Effect.gen(function* () {
          const chamberContactReader = yield* ChamberContactReader

          yield* QualificationFixtures.addChamberOffice({
            ...office('hidden', -1),
            published: false,
          })
          yield* QualificationFixtures.addChamberOffice(office('later', 2))
          yield* QualificationFixtures.addChamberOffice({
            ...office('main', 100, true),
            phones: [
              { value: '1', label: Option.some('Reception') },
              { value: '2', label: Option.none() },
            ],
            emails: [{ value: 'office@example.com', label: Option.none() }],
          })
          yield* QualificationFixtures.addChamberOffice(office('earlier', 1))
          yield* QualificationFixtures.addChamberWebsite(website('https://later', 2))
          yield* QualificationFixtures.addChamberWebsite({
            ...website('https://hidden', -1),
            published: false,
          })
          yield* QualificationFixtures.addChamberWebsite(website('https://earlier', 1))

          const generalOwner = {
            generalChamberId: Option.some(engineers),
            districtChamberId: Option.none(),
          }

          yield* QualificationFixtures.addChamberOffice({
            ...office('general office', 1),
            ...generalOwner,
            phones: [{ value: '3', label: Option.none() }],
          })
          yield* QualificationFixtures.addChamberWebsite({
            ...website('https://general', 1),
            ...generalOwner,
          })

          const contacts = yield* chamberContactReader.district(district)
          const general = yield* chamberContactReader.generalForPath(engineersPath)

          expect(contacts.id).toBe(district)
          expect(contacts.offices.map(({ name }) => name)).toEqual(['main', 'earlier', 'later'])
          expect(contacts.offices[0]?.phones.map(({ value }) => value)).toEqual(['1', '2'])
          expect(contacts.offices[0]?.emails.map(({ value }) => value)).toEqual([
            'office@example.com',
          ])
          expect(contacts.offices[1]?.phones).toEqual([])
          expect(contacts.websites.map(({ url }) => url)).toEqual([
            'https://earlier',
            'https://later',
          ])
          expect(general.id).toBe(engineers)
          expect(general.offices.map(({ name }) => name)).not.toContain('main')
          expect(
            general.offices
              .find(({ name }) => name === 'general office')
              ?.phones.map(({ value }) => value),
          ).toEqual(['3'])
          expect(general.websites.map(({ url }) => url)).toContain('https://general')
        }),
      ),
    )

    it.effect('keeps a contact with exactly one chamber', () =>
      Effect.gen(function* () {
        const owners: ReadonlyArray<
          Pick<QualificationFixtures.NewChamberOffice, 'generalChamberId' | 'districtChamberId'>
        > = [
          { generalChamberId: Option.none(), districtChamberId: Option.none() },
          { generalChamberId: Option.some(engineers), districtChamberId: Option.some(district) },
        ]

        for (const chambers of owners) {
          const added = yield* Effect.result(
            QualificationFixtures.rolledBack(
              QualificationFixtures.addChamberOffice({ ...office('none', 1), ...chambers }),
            ),
          )

          const linked = yield* Effect.result(
            QualificationFixtures.rolledBack(
              QualificationFixtures.addChamberWebsite({ ...website('https://x', 1), ...chambers }),
            ),
          )

          expect([Result.isFailure(added), Result.isFailure(linked)]).toEqual([true, true])
        }
      }),
    )
  })
})
