import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'
import { DocumentSection } from '~backend/modules/sources/public.js'

import * as ProposalSourcePolicy from './ProposalSourcePolicy.js'

const address = (value: string) => DocumentSectionAddress.make(value)

const changed = (value: string) => ({
  beforeAddress: Option.some(address(value)),
  afterAddress: Option.some(address(value)),
})

const section = (at: string, parent: string | null, text: string) =>
  Schema.decodeSync(DocumentSection)({
    address: address(at),
    parentAddress: parent,
    title: null,
    marker: at,
    status: 'in_force',
    content: Schema.encodeSync(DocumentSection.fields.content)(Option.some(paragraphs(text))),
  })

describe('ProposalSourcePolicy', () => {
  it('counts a change of the unit or of anything inside it', () => {
    expect(ProposalSourcePolicy.touchesUnit([changed('art:5')], address('art:5'))).toBe(true)
    expect(ProposalSourcePolicy.touchesUnit([changed('art:5/ust:1')], address('art:5'))).toBe(true)
    expect(ProposalSourcePolicy.touchesUnit([changed('art:50')], address('art:5'))).toBe(false)
  })

  it('writes out a unit with what is nested in it', () => {
    const sections = [
      section('art:5', null, 'Zasada.'),
      section('art:5/ust:1', 'art:5', 'Wyjątek.'),
      section('art:6', null, 'Inny.'),
    ]

    expect(ProposalSourcePolicy.unitMarkdown(sections, address('art:5'))).toBe(
      'art:5 Zasada.\n\nart:5/ust:1 Wyjątek.',
    )
    expect(ProposalSourcePolicy.unitMarkdown(sections, address('art:9'))).toBe('')
  })
})
