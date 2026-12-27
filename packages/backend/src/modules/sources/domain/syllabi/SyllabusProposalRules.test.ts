import { describe, expect, it } from '@effect/vitest'
import { designQualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { unrestrictedQualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { structuralSpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { DateTime, Option } from 'effect'

import { chamberId } from '../../testing/SyllabusSamples.js'
import type { SyllabusPathCodes } from './SyllabusMappingPolicy.js'
import * as SyllabusProposalRules from './SyllabusProposalRules.js'

const codes: SyllabusPathCodes = {
  specialization: structuralSpecializationCode,
  kind: designQualificationKindCode,
  scope: unrestrictedQualificationScopeCode,
}

const pathId = QualificationPathId.make('0198a000-0000-7000-8000-000000000041')

const directory = [
  {
    id: pathId,
    generalChamberId: chamberId,
    name: 'Path',
    specialization: { code: codes.specialization, name: 'Specialization', description: null },
    kind: { code: codes.kind, name: 'Kind' },
    scope: { code: codes.scope, name: 'Scope' },
  },
]

describe('syllabus proposal rules', () => {
  it('knows the lists each chamber publishes', () => {
    expect(
      [
        ['piib', 'legal_acts'],
        ['piib', 'standards'],
        ['iarp', 'legal_acts'],
        ['iarp', 'standards'],
        ['other', 'legal_acts'],
      ].map(([chamber, kind]) =>
        Option.isSome(
          SyllabusProposalRules.listParser(
            chamber ?? '',
            kind === 'standards' ? 'standards' : 'legal_acts',
          ),
        ),
      ),
    ).toEqual([true, true, true, false, false])
  })

  it('names a standard after its catalogue number', () => {
    expect(SyllabusProposalRules.standardDocumentCode('piib', 728)).toBe('piib-norm-728')
  })

  it('finds the catalogued paths a row applies to', () => {
    const paths = SyllabusProposalRules.itemPaths(
      [
        { codes, depth: Option.some('general') },
        { codes: { ...codes, kind: 'laczne' }, depth: Option.none() },
      ],
      directory,
    )

    expect(paths).toEqual([{ pathId, depth: Option.some('general') }])
  })

  it('flags a row that applies to no catalogued path', () => {
    const row = {
      title: 'Row',
      reference: { kind: 'unread' },
      paths: [],
      partialScope: Option.none(),
      problems: ['unreadableCitation', 'noApplicability'],
    } as const

    expect(SyllabusProposalRules.itemProblems(row, [], ['unknownCitation'])).toEqual([
      'unreadableCitation',
      'noApplicability',
      'unknownCitation',
    ])
  })

  it('describes a listed standard as a metadata-only edition', () => {
    const stateDate = DateTime.makeUnsafe('2026-01-01T00:00:00Z')

    expect(SyllabusProposalRules.standardEdition('PN-B-01025:2004', stateDate)).toEqual({
      label: 'PN-B-01025:2004',
      textKind: 'original',
      effectiveFrom: stateDate,
      externalUrl: 'https://www.pkn.pl/',
      pdfAssetId: Option.none(),
      availability: 'metadata_only',
      downloadable: false,
      baseText: Option.none(),
      amendingProvisions: [],
      stateDate: Option.none(),
    })
  })
})
