import { describe, expect, it } from '@effect/vitest'
import {
  LegalCitation,
  SyllabusEditionDetails,
  SyllabusOptions,
} from '@inzpro/api-contracts/modules/syllabi/responses'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { PathScopeVersion } from '@inzpro/domain/modules/learning-content/path-scope'
import { Option, Schema } from 'effect'

import { actId } from '../testing/EliSamples.js'
import { buildId, day, documentId, editionId, sourceDocument } from '../testing/SourceSamples.js'
import {
  actItem,
  chamberId,
  documentItem,
  interpretationSample,
  sessionId,
  syllabusEditionSample,
  syllabusSeriesSample,
} from '../testing/SyllabusSamples.js'
import * as SyllabusResponseMapper from './SyllabusResponseMapper.js'

const built = (failed: boolean, edition: Option.Option<typeof editionId>) =>
  Option.some({ buildId, failed, editionId: edition, documentId: Option.some(documentId) })

const detailsOf = (build: ReturnType<typeof built>) =>
  SyllabusResponseMapper.toDetailsResponse({
    edition: syllabusEditionSample,
    series: syllabusSeriesSample,
    pdf: { url: 'https://storage.example.com/list', pageCount: syllabusPages },
    interpretation: Option.some(interpretationSample([actItem, documentItem])),
    items: [
      { item: actItem, build, document: Option.some(sourceDocument()) },
      { item: documentItem, build: Option.none(), document: Option.none() },
    ],
  })

const syllabusPages = DocumentPageCount.make(3)

describe('SyllabusResponseMapper', () => {
  it.each([
    { status: 'failed', build: built(true, Option.none()) },
    { status: 'queued', build: built(false, Option.none()) },
    { status: 'built', build: built(false, Option.some(editionId)) },
  ])('answers the list with a $status build', ({ status, build }) => {
    const response = detailsOf(build)

    expect(response.interpretation?.items).toMatchObject([
      { build: { status }, document: { id: documentId }, partialScope: null },
      { build: null, document: null },
    ])
    expect(Schema.is(SyllabusEditionDetails)(response)).toBe(true)
  })

  it('answers the options with the dates of the sessions', () => {
    const response = SyllabusResponseMapper.toOptionsResponse({
      series: [syllabusSeriesSample],
      chambers: [{ id: chamberId, code: 'piib', shortName: 'PIIB' }],
      sessions: [
        {
          id: sessionId,
          generalChamberId: chamberId,
          name: 'Spring',
          writtenAt: day('2026-05-01'),
        },
      ],
      paths: [],
    })

    expect(response.sessions[0]?.writtenAt).toBe('2026-05-01T00:00:00.000Z')
    expect(Schema.is(SyllabusOptions)(response)).toBe(true)
  })

  it('answers a citation without a document', () => {
    const response = SyllabusResponseMapper.toCitationResponse({
      identifier: Schema.decodeSync(LegalCitation.fields.identifier)(actId),
      title: 'Building law',
      document: Option.none(),
    })

    expect(response.document).toBeNull()
    expect(Schema.is(LegalCitation)(response)).toBe(true)
  })
})

describe('toScopedPathResponse', () => {
  it('writes the depth and the partial scope of each listed document, or their absence', () => {
    const version = {
      version: PathScopeVersion.make(1),
      label: 'Spring list',
      sessionIds: [sessionId],
      documents: [{ documentId, depth: Option.none(), partialScope: Option.some('Art. 1') }],
    }

    expect(
      SyllabusResponseMapper.toScopedPathResponse({ documents: [], versions: [version] }),
    ).toEqual({
      documents: [],
      versions: [{ ...version, documents: [{ documentId, depth: null, partialScope: 'Art. 1' }] }],
    })
  })
})
