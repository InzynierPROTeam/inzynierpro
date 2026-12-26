import { describe, expect, it } from '@effect/vitest'
import { SectionPosition } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option } from 'effect'

import { address, day, section, sourceDocument, sourceEdition } from '../testing/SourceSamples.js'
import * as AdminSourceRequestMapper from './AdminSourceRequestMapper.js'
import * as AdminSourceResponseMapper from './AdminSourceResponseMapper.js'

describe('AdminSourceRequestMapper', () => {
  it('writes what is absent as null and reads it back as absent', () => {
    const document = sourceDocument({ description: Option.some('About') })
    const written = AdminSourceResponseMapper.toDocumentResponse(document)

    expect(written).toMatchObject({
      description: 'About',
      eliIdentifier: null,
      currentEditionId: null,
    })
    expect(AdminSourceRequestMapper.toDocumentDetails(written)).toMatchObject({
      description: document.description,
      eliIdentifier: document.eliIdentifier,
    })
  })

  it('writes the dates of an edition as ISO text and reads them back', () => {
    const edition = sourceEdition({
      stateDate: Option.some(day('2025-03-01')),
      publishedAt: Option.some(day('2025-04-01')),
    })

    const written = AdminSourceResponseMapper.toEditionResponse({
      edition,
      reviewBuildId: Option.none(),
      pdf: Option.none(),
    })

    expect(written).toMatchObject({
      effectiveFrom: '2025-01-01T00:00:00.000Z',
      stateDate: '2025-03-01T00:00:00.000Z',
      publishedAt: '2025-04-01T00:00:00.000Z',
      reviewBuildId: null,
      pdf: null,
      pdfAssetId: null,
      baseText: null,
    })
    expect(AdminSourceRequestMapper.toEditionDetails(written)).toMatchObject({
      effectiveFrom: edition.effectiveFrom,
      stateDate: edition.stateDate,
      pdfAssetId: edition.pdfAssetId,
    })
  })

  it('reads a saved unit apart from where and why it is saved', () => {
    const { unit, originalAddress, position } = AdminSourceRequestMapper.toUnitEdit({
      address: address('art:2'),
      originalAddress: address('art:1'),
      parentAddress: null,
      title: 'Title',
      marker: null,
      status: 'in_force',
      content: null,
      position: SectionPosition.make(2),
      warning: null,
    })

    expect(originalAddress).toEqual(Option.some('art:1'))
    expect(position).toBe(2)
    expect(unit).toEqual(section('art:2', { title: 'Title' }))
  })
})
