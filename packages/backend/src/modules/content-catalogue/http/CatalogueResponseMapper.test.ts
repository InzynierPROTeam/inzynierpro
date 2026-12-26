import { describe, expect, it } from '@effect/vitest'
import { Schema } from 'effect'

import {
  LinkedWorkItem,
  RevisionReference,
  revisionSummaryFields,
  revisionVerificationFields,
} from '../domain/CatalogueModel.js'
import * as CatalogueResponseMapper from './CatalogueResponseMapper.js'

const id = (suffix: number) => `00000000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

const at = '2026-11-01T10:00:00.000Z'

const summary = Schema.decodeUnknownSync(Schema.Struct(revisionSummaryFields))
const verification = Schema.decodeUnknownSync(Schema.Struct(revisionVerificationFields))
const reference = Schema.decodeUnknownSync(RevisionReference)
const workItem = Schema.decodeUnknownSync(LinkedWorkItem)

const storedReference = {
  position: 1,
  documentId: id(1),
  documentAbbreviation: 'PB',
  documentTitle: 'Prawo budowlane',
  address: 'art:5',
  page: null,
  kind: 'direct_basis',
  isCritical: true,
  currentEditionId: id(2),
  currentEditionLabel: 'Current',
  verifiedEditionId: id(3),
  verifiedEditionLabel: 'Verified',
  verificationReasoning: 'Bez zmian',
}

describe('CatalogueResponseMapper', () => {
  it('shows a revision summary with its dates and empty fields', () => {
    const revision = summary({
      changeKind: null,
      origin: 'manual',
      authorName: 'Anna',
      createdAt: at,
      publishedAt: at,
      withdrawnAt: null,
      isCurrent: true,
    })

    expect(
      CatalogueResponseMapper.toRevisionSummaryResponse({ ...revision, revisionId: id(1) }),
    ).toEqual({
      revisionId: id(1),
      changeKind: null,
      origin: 'manual',
      authorName: 'Anna',
      createdAt: at,
      publishedAt: at,
      withdrawnAt: null,
      isCurrent: true,
    })
  })

  it('shows a reference with its current and verified editions', () => {
    expect(CatalogueResponseMapper.toRevisionReferenceResponse(reference(storedReference))).toEqual(
      {
        position: 1,
        document: { id: id(1), abbreviation: 'PB', title: 'Prawo budowlane' },
        address: 'art:5',
        page: null,
        kind: 'direct_basis',
        isCritical: true,
        currentEdition: { id: id(2), label: 'Current' },
        verification: { editionId: id(3), editionLabel: 'Verified', reasoning: 'Bez zmian' },
      },
    )
  })

  it('leaves out an edition and a verification that are not complete', () => {
    const response = CatalogueResponseMapper.toRevisionReferenceResponse(
      reference({
        ...storedReference,
        currentEditionId: null,
        currentEditionLabel: null,
        verificationReasoning: null,
      }),
    )

    expect(response).toMatchObject({ currentEdition: null, verification: null })
  })

  it('shows a verification only of a verified revision', () => {
    const unverified = {
      withdrawalReason: null,
      verifiedAt: null,
      verifierName: null,
      expertReasoning: null,
    }

    expect(CatalogueResponseMapper.toVerificationResponse(verification(unverified))).toBeNull()
    expect(
      CatalogueResponseMapper.toVerificationResponse(
        verification({ ...unverified, verifiedAt: at, verifierName: 'Ewa' }),
      ),
    ).toEqual({ verifiedAt: at, verifierName: 'Ewa', expertReasoning: null })
  })

  it('shows a work item without a title', () => {
    const item = {
      id: id(1),
      kind: 'question_issue',
      title: null,
      status: 'open',
      priority: 'high',
      createdAt: at,
    }

    expect(CatalogueResponseMapper.toWorkItemResponse(workItem(item))).toEqual(item)
  })
})
