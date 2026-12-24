import type { ChamberContacts as ChamberContactsResponse } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type { ChamberContacts } from '../domain/ChamberContact.js'

export const toResponse = <T extends ChamberContacts>(
  chamber: T,
): ChamberContactsResponse & { readonly id: T['id'] } => ({
  ...chamber,
  offices: chamber.offices.map(office => ({
    ...office,
    openingHours: Option.getOrNull(office.openingHours),
    checkedAt: dateTimeUtcToUtcIsoDateTime(office.checkedAt),
    phones: office.phones.map(contact => ({ ...contact, label: Option.getOrNull(contact.label) })),
    emails: office.emails.map(contact => ({ ...contact, label: Option.getOrNull(contact.label) })),
  })),
  websites: chamber.websites.map(website => ({
    ...website,
    label: Option.getOrNull(website.label),
    checkedAt: dateTimeUtcToUtcIsoDateTime(website.checkedAt),
  })),
})
