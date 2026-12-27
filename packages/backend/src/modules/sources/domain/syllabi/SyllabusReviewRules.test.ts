import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Option } from 'effect'

import { actId } from '../../testing/EliSamples.js'
import { day, buildId, documentId } from '../../testing/SourceSamples.js'
import { actItem, documentItem } from '../../testing/SyllabusSamples.js'
import type { SyllabusItem } from './SyllabusModel.js'
import * as SyllabusReviewRules from './SyllabusReviewRules.js'

const otherPath = QualificationPathId.make('0198a000-0000-7000-8000-000000000799')

const editionId = DocumentEditionId.make('0198a000-0000-7000-8000-000000000790')

const published: SyllabusReviewRules.BuildState = {
  failed: false,
  editionId: Option.some(editionId),
  published: true,
  openWarnings: false,
}

const withEdition = new Map([[documentId, Option.some(editionId)]])

const blockers = (
  items: ReadonlyArray<SyllabusItem>,
  build: Option.Option<SyllabusReviewRules.BuildState>,
) =>
  SyllabusReviewRules.blockers(
    Option.some({ items, savedAt: day('2026-02-01') }),
    Option.none(),
    new Map(Option.match(build, { onNone: () => [], onSome: state => [[buildId, state]] })),
    withEdition,
  )

describe('SyllabusReviewRules', () => {
  describe('differences', () => {
    it('names the items added and removed', () => {
      expect(SyllabusReviewRules.differences([documentItem], [actItem])).toEqual([
        { change: 'added', title: 'Act', aspects: [] },
        { change: 'removed', title: 'Standard', aspects: [] },
      ])
    })

    it('says what changed about an item that stays', () => {
      const changed: SyllabusItem = {
        ...actItem,
        target: {
          kind: 'act',
          identifier: EliIdentifier.make(actId),
          amendments: { mode: 'none' },
          buildId,
        },
        paths: [{ pathId: otherPath, depth: Option.none() }],
        partialScope: Option.some('Chapter 1'),
      }

      expect(SyllabusReviewRules.differences([actItem], [changed])).toEqual([
        {
          change: 'changed',
          title: 'Act',
          aspects: ['amendments', 'applicability', 'partialScope'],
        },
      ])
    })

    it('reports a different depth on the same paths', () => {
      const deeper = {
        ...documentItem,
        paths: documentItem.paths.map(path => ({
          ...path,
          depth: Option.some('general' as const),
        })),
      }

      expect(SyllabusReviewRules.differences([documentItem], [deeper])).toEqual([
        { change: 'changed', title: 'Standard', aspects: ['depth'] },
      ])
    })

    it('reports nothing about equal interpretations', () => {
      expect(
        SyllabusReviewRules.differences([actItem, documentItem], [documentItem, actItem]),
      ).toEqual([])
    })
  })

  describe('blockers', () => {
    it('blocks a list nobody has interpreted', () => {
      expect(
        SyllabusReviewRules.blockers(Option.none(), Option.none(), new Map(), new Map()),
      ).toEqual([{ blocker: 'notInterpreted', title: Option.none() }])
    })

    it('blocks rows read after the last save', () => {
      const reading = (readAt: DateTime.Utc) =>
        SyllabusReviewRules.blockers(
          Option.some({ items: [documentItem], savedAt: day('2026-02-01') }),
          Option.some({ unreadableRows: 2, readAt }),
          new Map(),
          withEdition,
        )

      expect(reading(day('2026-02-02'))).toEqual([{ blocker: 'unreadRows', title: Option.none() }])
      expect(reading(day('2026-01-02'))).toEqual([])
    })

    it.each([
      ['pendingBuild', Option.none<SyllabusReviewRules.BuildState>()],
      ['failedBuild', Option.some({ ...published, failed: true })],
      ['pendingBuild', Option.some({ ...published, editionId: Option.none() })],
      ['openBuildWarnings', Option.some({ ...published, published: false, openWarnings: true })],
      ['unpublishedEdition', Option.some({ ...published, published: false })],
    ] as const)('blocks an act with %s', (blocker, build) => {
      expect(blockers([actItem, documentItem], build)).toEqual([
        { blocker, title: Option.some('Act') },
      ])
    })

    it('blocks a document learners could not open', () => {
      expect(
        SyllabusReviewRules.blockers(
          Option.some({ items: [documentItem], savedAt: day('2026-02-01') }),
          Option.none(),
          new Map(),
          new Map([[documentId, Option.none()]]),
        ),
      ).toEqual([{ blocker: 'unpublishedEdition', title: Option.some('Standard') }])
    })

    it('lets through published editions', () => {
      expect(blockers([actItem, documentItem], Option.some(published))).toEqual([])
    })
  })
})
