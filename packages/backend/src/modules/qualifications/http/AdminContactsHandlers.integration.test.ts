import { expect } from '@effect/vitest'
import { ChamberRecordNotFound } from '@inzpro/api-contracts/modules/admin-chambers/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { Email } from '@inzpro/domain/common/email'
import { Uuid } from '@inzpro/domain/common/id'
import {
  chambersManagePermission,
  sourcesManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { ChamberOfficeId } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Effect, Layer } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

import { ChamberContactReader } from '../application/ports/ChamberContactReader.js'
import * as SqlChamberContactReader from '../infrastructure/persistence/SqlChamberContactReader.js'

const managing: UserAccess = { role: staffRole, permissions: [chambersManagePermission] }

const elsewhere: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const params = {
  ownerKind: 'district' as const,
  ownerId: Uuid.make('51000000-0000-7000-8000-000000000002'),
}

const office = {
  name: 'Biuro testowe',
  address: 'ul. Testowa 1',
  isPrimary: true,
  openingHours: null,
  sortOrder: 1,
  published: true,
  sourceUrl: 'https://example.org/biuro',
  phones: [{ value: '+48 111 222 333', label: null }],
  emails: [{ value: Email.make('biuro@example.org'), label: 'Sekretariat' }],
}

const website = {
  url: 'https://example.org',
  label: null,
  kind: 'website' as const,
  sortOrder: 1,
  published: false,
  sourceUrl: 'https://example.org/www',
}

integration('chamber contacts in admin', shared => {
  shared.layer(onTestDatabase(Layer.merge(staffModule, SqlChamberContactReader.layer)))(it => {
    it.effect('is open only to chamber editors', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(elsewhere)

        const refused = yield* Effect.flip(client.AdminContacts.GetChamberContacts({ params }))

        expect(refused).toEqual(new StaffPermissionRequired())
      }),
    )

    it.effect('creates, edits, checks and deletes contacts', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)

        const { id: officeId } = yield* client.AdminContacts.CreateChamberOffice({
          params,
          payload: office,
        })

        const { id: websiteId } = yield* client.AdminContacts.CreateChamberWebsite({
          params,
          payload: website,
        })

        const created = yield* client.AdminContacts.GetChamberContacts({ params })

        expect(created.offices).toContainEqual(expect.objectContaining({ ...office, id: officeId }))
        yield* client.AdminContacts.EditChamberOffice({
          params: { officeId },
          payload: { ...office, phones: [], name: 'Biuro po zmianie' },
        })
        yield* client.AdminContacts.CheckChamberWebsite({ params: { websiteId } })

        const edited = yield* client.AdminContacts.GetChamberContacts({ params })

        expect(edited.offices).toContainEqual(
          expect.objectContaining({
            name: 'Biuro po zmianie',
            phones: [],
          }),
        )
        expect(edited.websites).toContainEqual(
          expect.objectContaining({ ...website, id: websiteId }),
        )
        yield* client.AdminContacts.CheckChamberContacts({ params })

        yield* client.AdminContacts.DeleteChamberOffice({ params: { officeId } })
        yield* client.AdminContacts.DeleteChamberWebsite({ params: { websiteId } })

        const left = yield* client.AdminContacts.GetChamberContacts({ params })

        expect(left.offices.map(({ id }) => id)).not.toContain(officeId)
        expect(left.websites.map(({ id }) => id)).not.toContain(websiteId)
      }),
    )

    it.effect('shows a change to learners at once', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const chamberContactReader = yield* ChamberContactReader
        const districtChamberId = DistrictChamberId.make(params.ownerId)

        const { id } = yield* client.AdminContacts.CreateChamberOffice({ params, payload: office })
        const shown = yield* chamberContactReader.district(districtChamberId)

        yield* client.AdminContacts.EditChamberOffice({
          params: { officeId: id },
          payload: { ...office, published: false },
        })

        const hidden = yield* chamberContactReader.district(districtChamberId)

        expect(shown.offices.map(listed => listed.id)).toContain(id)
        expect(hidden.offices.map(listed => listed.id)).not.toContain(id)
      }),
    )

    it.effect('refuses a record that does not exist', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)

        const refused = yield* Effect.flip(
          client.AdminContacts.DeleteChamberOffice({
            params: {
              officeId: ChamberOfficeId.make('52000000-0000-7000-8000-0000000000ff'),
            },
          }),
        )

        expect(refused).toEqual(new ChamberRecordNotFound())
      }),
    )
  })
})
