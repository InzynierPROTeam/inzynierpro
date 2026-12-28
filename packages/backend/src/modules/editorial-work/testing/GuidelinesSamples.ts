import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { RichContent, richContentVersion } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'

import type { GuidelinesVersion } from '../domain/GuidelinesVersion.js'

export const guidelinesContent = (text: string) =>
  Schema.decodeUnknownSync(RichContent)({
    version: richContentVersion,
    doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
  })

export const guidelinesVersion = (number: number, text = 'Zasady'): GuidelinesVersion => ({
  number: GuidelinesVersionNumber.make(number),
  changeNote: 'Zmiana',
  authorName: Option.some('Redaktor'),
  createdAt: Schema.decodeSync(DateTimeUtc)('2026-06-01T10:00:00.000Z'),
  content: guidelinesContent(text),
})
