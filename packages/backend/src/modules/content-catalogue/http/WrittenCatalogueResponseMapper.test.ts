import { describe, expect, it } from '@effect/vitest'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Schema } from 'effect'

import {
  WrittenPathChangeEntry,
  WrittenQuestionHead,
  WrittenQuestionSummary,
  WrittenRevisionAnswer,
  WrittenRevisionHead,
} from '../domain/WrittenCatalogueModel.js'
import * as WrittenCatalogueResponseMapper from './WrittenCatalogueResponseMapper.js'

const id = (suffix: number) => `00000000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

const at = '2026-11-01T10:00:00.000Z'

const explanation = {
  version: 1,
  doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bo' }] }] },
}

const questionSummary = Schema.decodeUnknownSync(WrittenQuestionSummary)
const questionHead = Schema.decodeUnknownSync(WrittenQuestionHead)
const revisionHead = Schema.decodeUnknownSync(WrittenRevisionHead)
const answer = Schema.decodeUnknownSync(WrittenRevisionAnswer)
const pathChange = Schema.decodeUnknownSync(WrittenPathChangeEntry)

const examReports = {
  historical: 0,
  confirmed: 1,
  official: 0,
}

const head = {
  documentId: id(1),
  documentAbbreviation: 'PB',
  documentTitle: 'Prawo budowlane',
  state: 'published',
  publishedRevisionId: id(2),
  draftRevisionId: null,
  draftVersion: null,
}

describe('WrittenCatalogueResponseMapper', () => {
  it('shows a question summary with its update time', () => {
    const summary = {
      questionId: id(1),
      documentAbbreviation: 'PB',
      body: 'Czym jest wykop?',
      state: 'published',
      draftState: 'none',
      pathCount: 1,
      openWorkItemCount: 2,
      updatedAt: at,
    }

    expect(
      WrittenCatalogueResponseMapper.toWrittenQuestionSummaryResponse(questionSummary(summary)),
    ).toEqual(summary)
  })

  it('shows a question with its draft only when it has one', () => {
    const published = {
      ...questionHead(head),
      questionId: WrittenQuestionId.make(id(3)),
      examReports,
      paths: [],
    }

    const edited = {
      ...questionHead({ ...head, draftRevisionId: id(4), draftVersion: 2 }),
      questionId: WrittenQuestionId.make(id(3)),
      examReports,
      paths: [],
    }

    expect(WrittenCatalogueResponseMapper.toWrittenQuestionDetailsResponse(published)).toEqual({
      questionId: id(3),
      document: { id: id(1), abbreviation: 'PB', title: 'Prawo budowlane' },
      state: 'published',
      publishedRevisionId: id(2),
      draft: null,
      examReports: { ...examReports, total: 1, band: 'single' },
      paths: [],
    })
    expect(WrittenCatalogueResponseMapper.toWrittenQuestionDetailsResponse(edited).draft).toEqual({
      revisionId: id(4),
      version: 2,
    })
  })

  it('shows a revision with its answers, statistics and explanation', () => {
    const answers = [answer({ id: id(5), text: 'A', isCorrect: true, selectionCount: 3 })]

    const revision = revisionHead({
      revisionId: id(2),
      changeKind: null,
      origin: 'manual',
      authorName: null,
      createdAt: at,
      publishedAt: at,
      withdrawnAt: null,
      isCurrent: true,
      version: 1,
      classification: null,
      review: null,
      body: 'Czym jest wykop?',
      explanation,
      withdrawalReason: null,
      verifiedAt: null,
      verifierName: null,
      expertReasoning: null,
      answerCount: 4,
      correctCount: 3,
    })

    expect(
      WrittenCatalogueResponseMapper.toWrittenRevisionResponse(
        { ...revision, answers, references: [] },
        new Map(),
      ),
    ).toEqual({
      revisionId: id(2),
      changeKind: null,
      origin: 'manual',
      authorName: null,
      createdAt: at,
      publishedAt: at,
      withdrawnAt: null,
      isCurrent: true,
      version: 1,
      classification: null,
      review: null,
      blocker: null,
      body: 'Czym jest wykop?',
      answers,
      explanation: { content: explanation, assets: [] },
      withdrawalReason: null,
      references: [],
      verification: null,
      answerCount: 4,
      correctCount: 3,
    })
  })

  it('shows a path change without its actor', () => {
    const entry = {
      id: id(1),
      pathName: 'Drogowa',
      change: 'added',
      actorName: null,
      changedAt: at,
    }

    expect(
      WrittenCatalogueResponseMapper.toWrittenPathChangeEntryResponse(pathChange(entry)),
    ).toEqual(entry)
  })
})
