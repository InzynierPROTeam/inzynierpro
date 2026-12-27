import type {
  OfficePayload,
  WebsitePayload,
} from '@inzpro/api-contracts/modules/admin-contacts/requests'
import type { Uuid } from '@inzpro/domain/common/id'
import {
  type ChamberOwnerKind,
  generalChamberOwner,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Option } from 'effect'

import type { ChamberOwner, OfficeEntry, WebsiteEntry } from '../domain/ManagedContacts.js'

export const chamberOwner = ({
  ownerKind,
  ownerId,
}: {
  readonly ownerKind: ChamberOwnerKind
  readonly ownerId: Uuid
}): ChamberOwner =>
  ownerKind === generalChamberOwner
    ? { kind: ownerKind, id: GeneralChamberId.make(ownerId) }
    : { kind: ownerKind, id: DistrictChamberId.make(ownerId) }

const contacts = (entries: (typeof OfficePayload.Type)['phones']) =>
  entries.map(({ value, label }) => ({ value, label: Option.fromNullOr(label) }))

export const officeEntry = (payload: typeof OfficePayload.Type): OfficeEntry => ({
  ...payload,
  openingHours: Option.fromNullOr(payload.openingHours),
  phones: contacts(payload.phones),
  emails: contacts(payload.emails),
})

export const websiteEntry = (payload: typeof WebsitePayload.Type): WebsiteEntry => ({
  ...payload,
  label: Option.fromNullOr(payload.label),
})
