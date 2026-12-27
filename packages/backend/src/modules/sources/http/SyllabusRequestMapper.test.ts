import { describe, expect, it } from '@effect/vitest'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import { day, pathId, pdfAssetId } from '../testing/SourceSamples.js'
import { requestedDocument, seriesId, sessionId } from '../testing/SyllabusSamples.js'
import * as SyllabusRequestMapper from './SyllabusRequestMapper.js'

describe('SyllabusRequestMapper', () => {
  it('reads the dates of an edition', () => {
    expect(
      SyllabusRequestMapper.toEditionDetails({
        seriesId,
        number: '1/2026',
        publishedOn: UtcIsoDateTime.make('2026-01-10T00:00:00.000Z'),
        stateDate: UtcIsoDateTime.make('2026-01-01T00:00:00.000Z'),
        pdfAssetId,
        sessionIds: [sessionId],
      }),
    ).toMatchObject({ publishedOn: day('2026-01-10'), stateDate: day('2026-01-01') })
  })

  it('reads an absent depth and scope as none', () => {
    const [item] = SyllabusRequestMapper.toInterpretationItems([
      {
        title: requestedDocument.title,
        target: requestedDocument.target,
        paths: [{ pathId, depth: null }],
        partialScope: null,
        coveredUnits: [],
      },
    ])

    expect(item).toEqual(requestedDocument)
    expect(item?.partialScope).toEqual(Option.none())
  })
})
