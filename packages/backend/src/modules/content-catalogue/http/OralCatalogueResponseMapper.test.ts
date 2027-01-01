import { describe, expect, it } from '@effect/vitest'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Schema } from 'effect'

import {
  OralQuestionHead,
  OralQuestionSummary,
  OralRegionalLink,
  OralRevisionHead,
  OralStructureChange,
} from '../domain/OralCatalogueModel.js'
import * as OralCatalogueResponseMapper from './OralCatalogueResponseMapper.js'

const id = (suffix: number) => `00000000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

const at = '2026-11-01T10:00:00.000Z'

const content = {
  version: 1,
  doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bo' }] }] },
}

const questionSummary = Schema.decodeUnknownSync(OralQuestionSummary)
const questionHead = Schema.decodeUnknownSync(OralQuestionHead)
const revisionHead = Schema.decodeUnknownSync(OralRevisionHead)
const structureChange = Schema.decodeUnknownSync(OralStructureChange)
const regionalLink = Schema.decodeUnknownSync(OralRegionalLink)

const examReports = {
  historical: 0,
  confirmed: 1,
  official: 0,
}

const head = {
  categoryId: id(1),
  categoryName: 'Roboty ziemne',
  position: 2,
  state: 'published',
  publishedRevisionId: id(2),
  draftRevisionId: null,
  draftVersion: null,
  knowledgeChecksToReapprove: 1,
}

describe('OralCatalogueResponseMapper', () => {
  it('shows a question summary with its neighbours and update time', () => {
    const summary = {
      questionId: id(1),
      categoryName: 'Roboty ziemne',
      position: 2,
      previousQuestionId: id(2),
      nextQuestionId: null,
      body: 'Czym jest wykop?',
      state: 'published',
      draftState: 'none',
      pathCount: 1,
      openWorkItemCount: 0,
      updatedAt: at,
    }

    expect(
      OralCatalogueResponseMapper.toOralQuestionSummaryResponse(questionSummary(summary)),
    ).toEqual(summary)
  })

  it('shows a question with its category and draft only when it has one', () => {
    const published = {
      ...questionHead(head),
      questionId: OralQuestionId.make(id(3)),
      examReports,
      paths: [],
    }

    const edited = {
      ...questionHead({ ...head, draftRevisionId: id(4), draftVersion: 2 }),
      questionId: OralQuestionId.make(id(3)),
      examReports,
      paths: [],
    }

    expect(OralCatalogueResponseMapper.toOralQuestionDetailsResponse(published)).toEqual({
      questionId: id(3),
      category: { id: id(1), name: 'Roboty ziemne' },
      position: 2,
      state: 'published',
      publishedRevisionId: id(2),
      draft: null,
      examReports: { ...examReports, total: 1, band: 'single' },
      paths: [],
      knowledgeChecksToReapprove: 1,
    })
    expect(OralCatalogueResponseMapper.toOralQuestionDetailsResponse(edited).draft).toEqual({
      revisionId: id(4),
      version: 2,
    })
  })

  it('shows a revision with both contents and the self-assessment counts', () => {
    const revision = revisionHead({
      revisionId: id(2),
      changeKind: null,
      origin: 'manual',
      authorName: null,
      createdAt: at,
      publishedAt: null,
      withdrawnAt: null,
      isCurrent: false,
      version: 1,
      classification: null,
      review: null,
      blocker: null,
      expansion: null,
      body: content,
      answer: content,
      withdrawalReason: null,
      verifiedAt: null,
      verifierName: null,
      expertReasoning: null,
      hardCount: 1,
      mediumCount: 2,
      easyCount: 3,
    })

    expect(
      OralCatalogueResponseMapper.toOralRevisionResponse(
        { ...revision, references: [] },
        new Map(),
      ),
    ).toEqual({
      revisionId: id(2),
      changeKind: null,
      origin: 'manual',
      authorName: null,
      createdAt: at,
      publishedAt: null,
      withdrawnAt: null,
      isCurrent: false,
      version: 1,
      classification: null,
      review: null,
      blocker: null,
      expansion: null,
      body: { content, assets: [] },
      answer: { content, assets: [] },
      withdrawalReason: null,
      references: [],
      verification: null,
      hardCount: 1,
      mediumCount: 2,
      easyCount: 3,
    })
  })

  it('shows a structure change and a regional link with their empty fields', () => {
    const change = {
      id: id(1),
      kind: 'reordered',
      label: null,
      previousPosition: 1,
      position: 2,
      actorName: null,
      changedAt: at,
    }

    const link = {
      id: id(2),
      districtChamberId: id(3),
      chamberName: 'Mazowiecka',
      recalledSetId: null,
      sourceKind: 'official',
    }

    expect(
      OralCatalogueResponseMapper.toOralStructureChangeResponse(structureChange(change)),
    ).toEqual(change)
    expect(OralCatalogueResponseMapper.toOralRegionalLinkResponse(regionalLink(link))).toEqual(link)
  })
})
