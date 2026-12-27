import type { ManagedChamberContacts as Response } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type { ManagedChamberContacts, OfficeContactEntry } from '../domain/ManagedContacts.js'

const contacts = (entries: ReadonlyArray<OfficeContactEntry>) =>
  entries.map(({ value, label }) => ({ value, label: Option.getOrNull(label) }))

export const toContactsResponse = ({ offices, websites }: ManagedChamberContacts): Response => ({
  offices: offices.map(office => ({
    ...office,
    openingHours: Option.getOrNull(office.openingHours),
    checkedAt: dateTimeUtcToUtcIsoDateTime(office.checkedAt),
    phones: contacts(office.phones),
    emails: contacts(office.emails),
  })),
  websites: websites.map(website => ({
    ...website,
    label: Option.getOrNull(website.label),
    checkedAt: dateTimeUtcToUtcIsoDateTime(website.checkedAt),
  })),
})
