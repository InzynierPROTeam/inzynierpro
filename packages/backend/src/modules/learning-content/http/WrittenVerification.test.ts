import { WrittenDraftRef } from '@inzpro/api-contracts/modules/written-content/responses'
import { contentVerifyPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import { addFixtureReferenceDocument } from '~backend/testing/legacy/ContentFixtures.js'
import {
  decodeBody,
  documentOnTwoPaths,
  draftContent,
  editorialAccess,
  expectRefusal,
  staffAccount,
  writtenQuestionsClient,
} from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi
let client: ReturnType<typeof writtenQuestionsClient>

beforeAll(async () => {
  api = await startTestApi()
  client = writtenQuestionsClient(api)
})

afterAll(() => api.close())

const editor = () => staffAccount(api, editorialAccess)

const statute = () =>
  addFixtureReferenceDocument(undefined, {
    sections: [{ address: 'art:5' }, { address: 'art:5/ust:1', parentAddress: 'art:5' }],
  })

const draftWithReferences = async (visitor: Awaited<ReturnType<typeof editor>>) => {
  const document = await statute()

  const references = [
    {
      documentId: document.id,
      address: 'art:5/ust:1',
      page: null,
      kind: 'direct_basis' as const,
      isCritical: true,
    },
    {
      documentId: document.id,
      address: 'art:5',
      page: null,
      kind: 'aid' as const,
      isCritical: false,
    },
  ]

  const content = { ...draftContent(), references }

  const draft = await client.created(visitor, { ...(await documentOnTwoPaths()), ...content })

  return { document, content, draft }
}

const practicalDraft = async (visitor: Awaited<ReturnType<typeof editor>>) =>
  client.created(visitor, { ...(await documentOnTwoPaths()), ...draftContent() })

describe('written question references', () => {
  test('a draft keeps its references in the given order', async () => {
    const visitor = await editor()
    const { document, draft } = await draftWithReferences(visitor)

    const revision = await client.revision(visitor, draft.questionId, draft.revisionId)

    expect(revision.verification).toBeNull()
    expect(revision.references).toEqual([
      {
        position: 1,
        document: { id: document.id, abbreviation: 'TEST', title: document.title },
        address: 'art:5/ust:1',
        page: null,
        kind: 'direct_basis',
        isCritical: true,
        currentEdition: {
          id: document.editionId,
          label: `Test-only edition ${document.editionId}`,
        },
        verification: null,
      },
      expect.objectContaining({ position: 2, address: 'art:5', kind: 'aid', isCritical: false }),
    ])
  })

  test('refuses a reference to an unknown document', async () => {
    const visitor = await editor()

    const response = await client.create(visitor, {
      ...(await documentOnTwoPaths()),
      ...draftContent(),
      references: [
        {
          documentId: SecureRandom.uuidV7Unsafe(),
          address: null,
          page: null,
          kind: 'topic',
          isCritical: false,
        },
      ],
    })

    await expectRefusal(response, 422, 'question_reference_document_unknown')
  })
})

describe('written question verification', () => {
  test('records the checked edition, reasoning and verifier for each essential reference', async () => {
    const visitor = await editor()
    const { document, draft } = await draftWithReferences(visitor)

    const response = await client.verify(visitor, draft, {
      version: 1,
      verification: {
        kind: 'sources',
        references: [
          { position: 1, editionId: document.editionId, reasoning: 'Przepis stanowi wprost.' },
        ],
      },
    })

    expect(response.status, await response.clone().text()).toBe(204)

    const revision = await client.revision(visitor, draft.questionId, draft.revisionId)

    expect(revision.verification).toMatchObject({
      verifierName: 'Anna Nowak',
      expertReasoning: null,
    })
    expect(revision.references.map(reference => reference.verification)).toEqual([
      {
        editionId: document.editionId,
        editionLabel: `Test-only edition ${document.editionId}`,
        reasoning: 'Przepis stanowi wprost.',
      },
      null,
    ])
  })

  test('accepts expert judgement for a question without an essential reference', async () => {
    const visitor = await editor()
    const draft = await practicalDraft(visitor)

    const response = await client.verify(visitor, draft, {
      version: 1,
      verification: { kind: 'expert', reasoning: 'Praktyka budowlana.' },
    })

    expect(response.status, await response.clone().text()).toBe(204)
    expect(
      (await client.revision(visitor, draft.questionId, draft.revisionId)).verification,
    ).toMatchObject({ verifierName: 'Anna Nowak', expertReasoning: 'Praktyka budowlana.' })
  })

  test('any draft change clears the verification', async () => {
    const visitor = await editor()
    const { document, content, draft } = await draftWithReferences(visitor)

    await client.verify(visitor, draft, {
      version: 1,
      verification: {
        kind: 'sources',
        references: [{ position: 1, editionId: document.editionId, reasoning: 'Sprawdzone.' }],
      },
    })
    await decodeBody(WrittenDraftRef)(await client.save(visitor, draft, { version: 1, ...content }))

    const revision = await client.revision(visitor, draft.questionId, draft.revisionId)

    expect(revision.verification).toBeNull()
    expect(revision.references.map(reference => reference.verification)).toEqual([null, null])
  })

  test('the catalogue marks and filters verified drafts', async () => {
    const visitor = await editor()
    const draft = await practicalDraft(visitor)
    const unverified = await practicalDraft(visitor)

    await client.verify(visitor, draft, {
      version: 1,
      verification: { kind: 'expert', reasoning: 'Sprawdzone.' },
    })

    const catalogue = await client.catalogue(visitor, { state: 'verified', limit: '100' })
    const ids = catalogue.data.map(question => question.questionId)

    expect(ids).toContain(draft.questionId)
    expect(ids).not.toContain(unverified.questionId)
    expect(new Set(catalogue.data.map(question => question.draftState))).toEqual(
      new Set(['verified']),
    )
  })

  test('refuses verification that does not match the essential references', async () => {
    const visitor = await editor()
    const { document, draft } = await draftWithReferences(visitor)
    const reasoning = 'Sprawdzone.'
    const { editionId } = document

    for (const verification of [
      { kind: 'expert' as const, reasoning },
      { kind: 'sources' as const, references: [] },
      { kind: 'sources' as const, references: [{ position: 2, editionId, reasoning }] },
    ]) {
      await expectRefusal(
        await client.verify(visitor, draft, { version: 1, verification }),
        422,
        'written_draft_verification_mismatch',
      )
    }

    await expectRefusal(
      await client.verify(visitor, await practicalDraft(visitor), {
        version: 1,
        verification: { kind: 'sources', references: [] },
      }),
      422,
      'written_draft_verification_mismatch',
    )
  })

  test('refuses an edition that does not contain the cited unit', async () => {
    const visitor = await editor()
    const { draft, document } = await draftWithReferences(visitor)
    const other = await statute()

    const emptyEdition = await addFixtureReferenceDocument(undefined)

    for (const editionId of [other.editionId, emptyEdition.editionId]) {
      await expectRefusal(
        await client.verify(visitor, draft, {
          version: 1,
          verification: {
            kind: 'sources',
            references: [{ position: 1, editionId, reasoning: 'Sprawdzone.' }],
          },
        }),
        422,
        'question_reference_unavailable',
      )
    }

    expect(document.editionId).not.toBe(other.editionId)
  })

  test('refuses a unit that the current edition does not contain', async () => {
    const visitor = await editor()
    const document = await statute()

    const draft = await client.created(visitor, {
      ...(await documentOnTwoPaths()),
      ...draftContent(),
      references: [
        {
          documentId: document.id,
          address: 'art:99',
          page: null,
          kind: 'direct_basis',
          isCritical: true,
        },
      ],
    })

    await expectRefusal(
      await client.verify(visitor, draft, {
        version: 1,
        verification: {
          kind: 'sources',
          references: [{ position: 1, editionId: document.editionId, reasoning: 'Sprawdzone.' }],
        },
      }),
      422,
      'question_reference_unavailable',
    )
  })

  test('refuses an essential reference to a whole divided document', async () => {
    const visitor = await editor()

    const verifyWholeDocument = async (
      document: Awaited<ReturnType<typeof addFixtureReferenceDocument>>,
    ) => {
      const draft = await client.created(visitor, {
        ...(await documentOnTwoPaths()),
        ...draftContent(),
        references: [
          {
            documentId: document.id,
            address: null,
            page: null,
            kind: 'direct_basis',
            isCritical: true,
          },
        ],
      })

      return client.verify(visitor, draft, {
        version: 1,
        verification: {
          kind: 'sources',
          references: [{ position: 1, editionId: document.editionId, reasoning: 'Sprawdzone.' }],
        },
      })
    }

    await expectRefusal(
      await verifyWholeDocument(await statute()),
      422,
      'question_reference_unlocated',
    )

    const undivided = await addFixtureReferenceDocument(undefined)

    expect((await verifyWholeDocument(undivided)).status).toBe(204)
  })

  test('refuses a stale version', async () => {
    const visitor = await editor()
    const draft = await practicalDraft(visitor)

    await decodeBody(WrittenDraftRef)(
      await client.save(visitor, draft, { version: 1, ...draftContent() }),
    )

    await expectRefusal(
      await client.verify(visitor, draft, {
        version: 1,
        verification: { kind: 'expert', reasoning: 'Sprawdzone.' },
      }),
      409,
      'written_draft_conflict',
    )
  })

  test('needs the content:verify permission, which alone reads but does not edit', async () => {
    const visitor = await editor()
    const draft = await practicalDraft(visitor)

    const verifier = await staffAccount(
      api,
      { role: staffRole, permissions: [contentVerifyPermission] },
      'Jan Kowalski',
    )

    const plainEditor = await staffAccount(api)
    const verification = { kind: 'expert' as const, reasoning: 'Sprawdzone.' }

    await expectRefusal(
      await client.verify(plainEditor, draft, { version: 1, verification }),
      403,
      'staff_permission_required',
    )
    await expectRefusal(
      await client.save(verifier, draft, { version: 1, ...draftContent() }),
      403,
      'staff_permission_required',
    )

    expect((await client.verify(verifier, draft, { version: 1, verification })).status).toBe(204)
    expect(
      (await client.revision(verifier, draft.questionId, draft.revisionId)).verification,
    ).toMatchObject({ verifierName: 'Jan Kowalski' })
  })
})
