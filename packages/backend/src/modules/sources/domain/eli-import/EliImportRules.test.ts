import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliUnitCount } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { maxReferenceDocumentCodeLength } from '@inzpro/domain/modules/learning-content/reference-document'
import { DateTime, Option, Schema } from 'effect'

import type { EliBuildReport } from '../EliBuildModel.js'
import {
  baseFileTitle,
  baseFileUrl,
  consolidationLabel,
  failureReason,
  importedDocumentCode,
  mergeReusedReport,
  normalizeAmendments,
} from './EliImportRules.js'

const act = EliIdentifier.make('DU/2024/10')

const consolidated = EliIdentifier.make('DU/2025/5')

describe('normalizeAmendments', () => {
  it('lists each provision once, ordered by act and article number', () => {
    const provision = (article: string) => ({ identifier: act, article })

    expect(
      normalizeAmendments({
        mode: 'listed',
        stateDate: '2025-01-01',
        provisions: [provision('10'), provision('2'), provision('10')],
      }),
    ).toEqual({
      mode: 'listed',
      stateDate: '2025-01-01',
      provisions: [provision('2'), provision('10')],
    })
  })

  it('keeps a request to discover amendments as it is', () => {
    const request = { mode: 'by_date', stateDate: '2025-01-01' } as const

    expect(normalizeAmendments(request)).toBe(request)
  })
})

describe('imported source', () => {
  it('derives the document code from the act, numbering later attempts', () => {
    expect(importedDocumentCode(act, 1)).toBe('eli-du-2024-10')
    expect(importedDocumentCode(act, 2)).toBe('eli-du-2024-10-2')
  })

  it.prop(
    'fits the code limit and keeps the attempt suffix',
    [Schema.Int.check(Schema.isBetween({ minimum: 2, maximum: 1_000_000 }))],
    ([attempt]) => {
      const long = EliIdentifier.make(`DU/2024/${'1'.repeat(maxReferenceDocumentCodeLength)}`)
      const code = importedDocumentCode(long, attempt)

      expect(code.length).toBe(maxReferenceDocumentCodeLength)
      expect(code.endsWith(`-${attempt}`)).toBe(true)
    },
  )

  it.each([
    {
      situation: 'an announced act',
      documentIdentifier: act,
      original: Option.none<{ title: string }>(),
      url: 'https://eli.gov.pl/eli/DU/2024/10/ogl',
      title: 'Own title – Dz.U. 2024 poz. 10',
    },
    {
      situation: 'a consolidated text',
      documentIdentifier: consolidated,
      original: Option.some({ title: 'Original title.' }),
      url: 'https://eli.gov.pl/eli/DU/2024/10/tj',
      title: 'Original title – t.j. Dz.U. 2024 poz. 10',
    },
  ])('names the file of $situation', ({ documentIdentifier, original, url, title }) => {
    const metadata = { identifier: act, documentIdentifier }

    expect(baseFileUrl(metadata)).toBe(url)
    expect(
      baseFileTitle({ ...metadata, title: 'Own title', label: 'Dz.U. 2024 poz. 10' }, original),
    ).toBe(title)
  })

  it('labels a consolidation with its state date', () => {
    expect(consolidationLabel(DateTime.makeUnsafe('2025-03-01T00:00:00Z'))).toBe(
      'tekst ujednolicony wg wykazu, stan na 2025-03-01',
    )
  })
})

describe('mergeReusedReport', () => {
  const change = (instruction: Option.Option<string>) => ({
    identifier: act,
    article: '1',
    point: '1',
    instruction,
    address: DocumentSectionAddress.make('art:1'),
  })

  const warning = (instruction: string) => ({
    kind: 'amendment_unresolved' as const,
    instruction,
    address: Option.none<DocumentSectionAddress>(),
    resolutionAddress: Option.none<DocumentSectionAddress>(),
    handled: false,
  })

  const comparison = (id: string) =>
    Option.some({
      previousEditionId: DocumentEditionId.make(id),
      added: [],
      changed: [],
      removed: [],
    })

  const base = Option.some([])

  const report = (fields: Partial<EliBuildReport>): EliBuildReport => ({
    stateDate: DateTime.makeUnsafe(0),
    unitCount: EliUnitCount.make(1),
    pdfArticleCount: Option.none(),
    comparison: comparison('0198a000-0000-7000-8000-000000000001'),
    amendmentBase: Option.none(),
    warnings: [],
    changes: [],
    ...fields,
  })

  const kept = report({ warnings: [warning('a')], changes: [change(Option.none())] })

  const built = report({
    amendmentBase: base,
    warnings: [warning('a'), warning('b')],
    changes: [change(Option.some('rebuilt'))],
  })

  it('completes the kept report of a draft with what only the new build found', () => {
    expect(mergeReusedReport(kept, built, false)).toEqual({
      ...kept,
      amendmentBase: base,
      changes: [change(Option.some('rebuilt'))],
      warnings: [warning('a'), warning('b')],
    })
  })

  it('adds no open warning to a published edition and takes no base of another edition', () => {
    const merged = mergeReusedReport(
      kept,
      { ...built, comparison: comparison('0198a000-0000-7000-8000-000000000002') },
      true,
    )

    expect(merged.warnings).toEqual([{ ...warning('a'), handled: true }])
    expect(merged.amendmentBase).toEqual(Option.none())
  })
})

describe('failureReason', () => {
  it.each([
    { tag: 'EliUnavailable', reason: Option.some('EliUnavailable') },
    { tag: 'SourceConflict', reason: Option.some('SourceConflict') },
    { tag: 'StaffPermissionMissing', reason: Option.none() },
  ])('records a known failure of $tag only', ({ tag, reason }) => {
    expect(failureReason({ _tag: tag })).toEqual(reason)
  })
})
