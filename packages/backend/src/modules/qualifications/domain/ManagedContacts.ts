import type {
  districtChamberOwner,
  generalChamberOwner,
  officeContactRecord,
  websiteContactRecord,
  ChamberOfficeId,
  ChamberWebsiteId,
  ChamberWebsiteKind,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { DateTime, Option } from 'effect'

export type ChamberOwner =
  | { readonly kind: typeof generalChamberOwner; readonly id: GeneralChamberId }
  | { readonly kind: typeof districtChamberOwner; readonly id: DistrictChamberId }

export type ContactRecord =
  | { readonly type: typeof officeContactRecord; readonly id: ChamberOfficeId }
  | { readonly type: typeof websiteContactRecord; readonly id: ChamberWebsiteId }

export type OfficeContactEntry = {
  readonly value: string
  readonly label: Option.Option<string>
}

export type OfficeEntry = {
  readonly name: string
  readonly address: string
  readonly isPrimary: boolean
  readonly openingHours: Option.Option<string>
  readonly sortOrder: number
  readonly published: boolean
  readonly sourceUrl: string
  readonly phones: ReadonlyArray<OfficeContactEntry>
  readonly emails: ReadonlyArray<OfficeContactEntry>
}

export type WebsiteEntry = {
  readonly url: string
  readonly label: Option.Option<string>
  readonly kind: ChamberWebsiteKind
  readonly sortOrder: number
  readonly published: boolean
  readonly sourceUrl: string
}

export type ManagedOffice = OfficeEntry & {
  readonly id: ChamberOfficeId
  readonly checkedAt: DateTime.Utc
}

export type ManagedWebsite = WebsiteEntry & {
  readonly id: ChamberWebsiteId
  readonly checkedAt: DateTime.Utc
}

export type ManagedChamberContacts = {
  readonly offices: ReadonlyArray<ManagedOffice>
  readonly websites: ReadonlyArray<ManagedWebsite>
}
