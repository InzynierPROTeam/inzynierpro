import { describe, expect, it } from '@effect/vitest'
import { SectionPosition } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Option } from 'effect'

import { amendingId, report } from '../testing/EliSamples.js'
import {
  address,
  buildId,
  day,
  editionId,
  otherEditionId,
  section,
  sourceDocument,
  sourceEdition,
  warning,
} from '../testing/SourceSamples.js'
import * as AdminSourceMapper from './AdminSourceMapper.js'

describe('AdminSourceMapper', () => {
  it('writes what is absent as null and reads it back as absent', () => {
    const document = sourceDocument({ description: Option.some('About') })
    const written = AdminSourceMapper.toDocumentResponse(document)

    expect(written).toMatchObject({
      description: 'About',
      eliIdentifier: null,
      currentEditionId: null,
    })
    expect(AdminSourceMapper.toDocumentDetails(written)).toMatchObject({
      description: document.description,
      eliIdentifier: document.eliIdentifier,
    })
  })

  it('writes the dates of an edition as ISO text and reads them back', () => {
    const edition = sourceEdition({
      stateDate: Option.some(day('2025-03-01')),
      publishedAt: Option.some(day('2025-04-01')),
    })

    const written = AdminSourceMapper.toEditionResponse({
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
    expect(AdminSourceMapper.toEditionDetails(written)).toMatchObject({
      effectiveFrom: edition.effectiveFrom,
      stateDate: edition.stateDate,
      pdfAssetId: edition.pdfAssetId,
    })
  })

  it('reads a saved unit apart from where and why it is saved', () => {
    const { unit, originalAddress, position } = AdminSourceMapper.toUnitEdit({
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

  it('writes a tree with its open warnings', () => {
    const tree = AdminSourceMapper.toEditionTreeResponse(
      {
        sections: [section('art:1')],
        previousEditionId: Option.some(otherEditionId),
        relocations: [],
        warnings: [warning(0)],
      },
      new Map(),
    )

    expect(tree).toMatchObject({
      previousEditionId: otherEditionId,
      sections: [{ address: 'art:1', parentAddress: null, content: null }],
      warnings: [{ buildId, index: 0, address: 'art:1', instruction: 'change 0' }],
    })
  })

  it('writes a finished build without its handled warnings', () => {
    const identifier = EliIdentifier.make(amendingId)
    const queued = { id: buildId, identifier, status: 'queued' as const }

    expect(AdminSourceMapper.toEliBuildResponse(queued)).toBe(queued)
    expect(
      AdminSourceMapper.toEliBuildResponse({
        id: buildId,
        identifier,
        status: 'succeeded',
        editionId,
        report: report({ warnings: [warning(0), warning(1, { handled: true })] }),
      }),
    ).toMatchObject({
      editionId,
      report: {
        unitCount: 2,
        pdfArticleCount: null,
        comparison: null,
        warnings: [{ instruction: 'change 0' }],
      },
    })
  })
})
