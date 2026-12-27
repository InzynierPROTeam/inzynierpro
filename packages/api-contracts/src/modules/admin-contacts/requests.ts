import { Email } from '@inzpro/domain/common/email'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { Uuid } from '@inzpro/domain/common/id'
import {
  ChamberOfficeId,
  ChamberOwnerKind,
  ChamberWebsiteId,
  ChamberWebsiteKind,
  maxContactSortOrder,
  maxContactTextLength,
  maxContactUrlLength,
  maxOfficeContacts,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Schema } from 'effect'

const text = Schema.NonEmptyString.check(
  Schema.isTrimmed(),
  Schema.isMaxLength(maxContactTextLength),
)

const url = ExternalUrl.check(Schema.isMaxLength(maxContactUrlLength))

const sortOrder = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: maxContactSortOrder }))

const contacts = <Value extends Schema.Top>(value: Value) =>
  Schema.Array(Schema.Struct({ value, label: Schema.NullOr(text) })).check(
    Schema.isMaxLength(maxOfficeContacts),
  )

export const ChamberOwnerParams = Schema.Struct({ ownerKind: ChamberOwnerKind, ownerId: Uuid })

export const OfficeParams = Schema.Struct({ officeId: ChamberOfficeId })

export const WebsiteParams = Schema.Struct({ websiteId: ChamberWebsiteId })

export const OfficePayload = Schema.Struct({
  name: text,
  address: text,
  isPrimary: Schema.Boolean,
  openingHours: Schema.NullOr(text),
  sortOrder,
  published: Schema.Boolean,
  sourceUrl: url,
  phones: contacts(text),
  emails: contacts(Email.check(Schema.isMaxLength(maxContactTextLength))),
})

export const WebsitePayload = Schema.Struct({
  url,
  label: Schema.NullOr(text),
  kind: ChamberWebsiteKind,
  sortOrder,
  published: Schema.Boolean,
  sourceUrl: url,
})
