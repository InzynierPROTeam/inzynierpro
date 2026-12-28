import { describe, expect, it } from '@effect/vitest'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Option, Schema } from 'effect'

import {
  KnowledgeCheckHead,
  KnowledgeCheckOptionRow,
  KnowledgeCheckRevisionHead,
  KnowledgeCheckSummary,
  PublishedKnowledgeCheckRevisionHead,
} from '../domain/KnowledgeCheckCatalogueModel.js'
import * as KnowledgeCheckCatalogueResponseMapper from './KnowledgeCheckCatalogueResponseMapper.js'

const id = (suffix: number) => `00000000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

const at = '2026-11-01T10:00:00.000Z'

const assetId = ContentAssetId.make(id(9))

const explanation = {
  version: 1,
  doc: {
    type: 'doc',
    content: [{ type: 'image', attrs: { assetId, alt: 'Przekrój', caption: null } }],
  },
}

const summary = Schema.decodeUnknownSync(KnowledgeCheckSummary)
const checkHead = Schema.decodeUnknownSync(KnowledgeCheckHead)
const revisionHead = Schema.decodeUnknownSync(KnowledgeCheckRevisionHead)
const optionRow = Schema.decodeUnknownSync(KnowledgeCheckOptionRow)
const publishedRevisionHead = Schema.decodeUnknownSync(PublishedKnowledgeCheckRevisionHead)

const option = optionRow({ revisionId: id(2), id: id(3), text: 'Prawda', isCorrect: true })

const published = {
  ...revisionHead({
    checkId: id(1),
    revisionId: id(2),
    published: true,
    version: 3,
    format: 'true_false',
    prompt: 'Wykop to nasyp.',
    explanation,
    withdrawnAt: at,
    withdrawalReason: 'Nieaktualne',
  }),
  options: [{ id: option.id, text: option.text, isCorrect: option.isCorrect }],
}

const publishedResponse = {
  revisionId: id(2),
  format: 'true_false',
  prompt: 'Wykop to nasyp.',
  options: [{ id: id(3), text: 'Prawda', isCorrect: true }],
  explanation: {
    content: explanation,
    assets: [{ id: assetId, url: 'https://files.example/asset' }],
  },
  withdrawnAt: at,
  withdrawalReason: 'Nieaktualne',
}

const check = {
  ...checkHead({ checkId: id(1), toReapprove: true }),
  published: Option.some(published),
  draft: Option.some(published),
}

describe('KnowledgeCheckCatalogueResponseMapper', () => {
  it('shows a check summary with its update time', () => {
    const stored = {
      checkId: id(1),
      questionId: id(4),
      categoryName: 'Roboty ziemne',
      format: 'true_false',
      prompt: 'Wykop to nasyp.',
      state: 'published',
      hasDraft: false,
      toReapprove: false,
      openWorkItemCount: 0,
      updatedAt: at,
    }

    expect(
      KnowledgeCheckCatalogueResponseMapper.toKnowledgeCheckSummaryResponse(summary(stored)),
    ).toEqual(stored)
  })

  it('gathers the contents of both revisions for their images', () => {
    expect(KnowledgeCheckCatalogueResponseMapper.knowledgeCheckContents(check)).toEqual([
      published.explanation,
      published.explanation,
    ])
    expect(
      KnowledgeCheckCatalogueResponseMapper.knowledgeCheckContents({
        ...check,
        draft: Option.none(),
        published: Option.none(),
      }),
    ).toEqual([])
  })

  it('shows the version of the draft only', () => {
    const response = KnowledgeCheckCatalogueResponseMapper.toKnowledgeCheckResponse(
      check,
      new Map([[assetId, 'https://files.example/asset']]),
    )

    expect(response).toEqual({
      checkId: id(1),
      toReapprove: true,
      published: publishedResponse,
      draft: { ...publishedResponse, version: 3 },
    })
  })

  it('shows a revision of the history with its publication time', () => {
    const revision = {
      ...publishedRevisionHead({
        revisionId: id(2),
        format: 'true_false',
        prompt: 'Wykop to nasyp.',
        explanation,
        publishedAt: at,
        withdrawnAt: null,
        withdrawalReason: null,
      }),
      options: published.options,
    }

    expect(KnowledgeCheckCatalogueResponseMapper.publishedRevisionContents(revision)).toEqual([
      revision.explanation,
    ])
    expect(
      KnowledgeCheckCatalogueResponseMapper.toPublishedRevisionResponse(
        revision,
        new Map([[assetId, 'https://files.example/asset']]),
      ),
    ).toEqual({
      ...publishedResponse,
      publishedAt: at,
      withdrawnAt: null,
      withdrawalReason: null,
    })
  })
})
