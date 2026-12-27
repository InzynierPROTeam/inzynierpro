import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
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

  it('names the cited units that no source covers', () => {
    const documentId = ReferenceDocumentId.make('40000000-0000-7000-8000-000000000001')
    const otherId = ReferenceDocumentId.make('40000000-0000-7000-8000-000000000002')

    const cite = (at: string | null, document = documentId) => ({
      documentId: document,
      address: Option.map(Option.fromNullOr(at), address),
    })

    expect(
      ProposalSourcePolicy.unreadReferences(
        [cite('art:5'), cite('art:5/ust:1'), cite('art:50'), cite('art:5', otherId), cite(null)],
        [{ documentId, address: address('art:5') }],
      ),
    ).toEqual(['art:50', 'art:5'])
  })

  it('does not take a part of a unit for the whole of it', () => {
    const documentId = ReferenceDocumentId.make('40000000-0000-7000-8000-000000000001')

    expect(
      ProposalSourcePolicy.unreadReferences(
        [{ documentId, address: Option.some(address('art:5')) }],
        [{ documentId, address: address('art:5/ust:1') }],
      ),
    ).toEqual(['art:5'])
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
