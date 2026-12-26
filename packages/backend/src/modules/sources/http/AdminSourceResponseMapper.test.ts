import { describe, expect, it } from '@effect/vitest'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Option } from 'effect'

import { amendingId, report } from '../testing/EliSamples.js'
import { buildId, editionId, otherEditionId, section, warning } from '../testing/SourceSamples.js'
import * as AdminSourceResponseMapper from './AdminSourceResponseMapper.js'

describe('AdminSourceResponseMapper', () => {
  it('writes a tree with its open warnings', () => {
    const tree = AdminSourceResponseMapper.toEditionTreeResponse(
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

    expect(AdminSourceResponseMapper.toEliBuildResponse(queued)).toBe(queued)
    expect(
      AdminSourceResponseMapper.toEliBuildResponse({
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
