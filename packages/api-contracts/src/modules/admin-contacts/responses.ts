import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  ChamberOfficeId,
  ChamberWebsiteId,
  ChamberWebsiteKind,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Schema } from 'effect'

const officeContact = Schema.Struct({
  value: Schema.NonEmptyString,
  label: Schema.NullOr(Schema.NonEmptyString),
})

export const ManagedOffice = Schema.Struct({
  id: ChamberOfficeId,
  name: Schema.NonEmptyString,
  address: Schema.NonEmptyString,
  isPrimary: Schema.Boolean,
  openingHours: Schema.NullOr(Schema.NonEmptyString),
  sortOrder: Schema.Int,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: UtcIsoDateTime,
  phones: Schema.Array(officeContact),
  emails: Schema.Array(officeContact),
})

export type ManagedOffice = typeof ManagedOffice.Type

export const ManagedWebsite = Schema.Struct({
  id: ChamberWebsiteId,
  url: Schema.NonEmptyString,
  label: Schema.NullOr(Schema.NonEmptyString),
  kind: ChamberWebsiteKind,
  sortOrder: Schema.Int,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: UtcIsoDateTime,
})

export type ManagedWebsite = typeof ManagedWebsite.Type

export const ManagedChamberContacts = Schema.Struct({
  offices: Schema.Array(ManagedOffice),
  websites: Schema.Array(ManagedWebsite),
})

export type ManagedChamberContacts = typeof ManagedChamberContacts.Type

export const CreatedOffice = Schema.Struct({ id: ChamberOfficeId })

export const CreatedWebsite = Schema.Struct({ id: ChamberWebsiteId })
