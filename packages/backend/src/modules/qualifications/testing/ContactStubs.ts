import {
  ChamberOfficeId,
  ChamberWebsiteId,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Effect, Layer, Option } from 'effect'

import { ChamberContactRepository } from '../application/ports/ChamberContactRepository.js'
import type { ChamberOwner, OfficeEntry, WebsiteEntry } from '../domain/ManagedContacts.js'
import * as fix from './CatalogueStubs.js'

export const officeId = ChamberOfficeId.make('52000000-0000-7000-8000-000000000001')

export const websiteId = ChamberWebsiteId.make('53000000-0000-7000-8000-000000000001')

export const owner: ChamberOwner = {
  kind: 'general',
  id: GeneralChamberId.make('50000000-0000-7000-8000-000000000001'),
}

export const officeEntry: OfficeEntry = {
  name: 'Biuro',
  address: 'ul. Prosta 1',
  isPrimary: true,
  openingHours: Option.none(),
  sortOrder: 1,
  published: true,
  sourceUrl: 'https://example.org',
  phones: [],
  emails: [],
}

export const websiteEntry: WebsiteEntry = {
  url: 'https://example.org',
  label: Option.none(),
  kind: 'website',
  sortOrder: 1,
  published: true,
  sourceUrl: 'https://example.org',
}

export const contactWorld = ({ found = true } = {}) => {
  const journal = fix.makeStaffJournal()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(ChamberContactRepository, {
      lockOwner: () => Effect.succeed(found),
      createOffice: (_, __, checkedAt) =>
        journal.note(`create office ${checkedAt.epochMilliseconds}`).pipe(Effect.as(officeId)),
      createWebsite: (_, __, checkedAt) =>
        journal.note(`create website ${checkedAt.epochMilliseconds}`).pipe(Effect.as(websiteId)),
      saveOffice: (_, __, checkedAt) =>
        journal.note(`save office ${checkedAt.epochMilliseconds}`).pipe(Effect.as(found)),
      saveWebsite: (_, __, checkedAt) =>
        journal.note(`save website ${checkedAt.epochMilliseconds}`).pipe(Effect.as(found)),
      deleteRecord: record => journal.note(`delete ${record.type}`).pipe(Effect.as(found)),
      checkRecord: (record, checkedAt) =>
        journal.note(`check ${record.type} ${checkedAt.epochMilliseconds}`).pipe(Effect.as(found)),
      checkChamber: (_, checkedAt) => journal.note(`check chamber ${checkedAt.epochMilliseconds}`),
    }),
  )

  return { journal, layer }
}
