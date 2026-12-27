import type { ChamberWebsiteKind } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { m } from '~admin/paraglide/messages.js'

const labels = {
  website: m['contacts.kindWebsite'],
  bip: m['contacts.kindBip'],
  facebook: m['contacts.kindFacebook'],
  linkedin: m['contacts.kindLinkedin'],
  other: m['contacts.kindOther'],
}

export const websiteKindLabel = (kind: ChamberWebsiteKind) => labels[kind]()
