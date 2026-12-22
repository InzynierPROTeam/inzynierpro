import { ReferenceCheckDetails } from '@inzpro/api-contracts/modules/work-items/responses'
import { WrittenDraftRef } from '@inzpro/api-contracts/modules/written-content/responses'
import {
  sourcesManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import {
  DocumentEditionId,
  fullContentAvailability,
  officialConsolidatedText,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  addFixtureReferenceDocument,
  recordFixtureSectionRelocation,
  saveFixtureSectionContent,
} from '~backend/testing/legacy/ContentFixtures.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import {
  decodeBody,
  draftContent,
  editorialAccess,
  staffAccount,
  writtenQuestionsClient,
} from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

test('an edition pair checks changed, removed and relocated essential units once per question', async () => {
  const editor = await staffAccount(api, {
    ...editorialAccess,
    permissions: [
      ...editorialAccess.permissions,
      sourcesManagePermission,
      workItemsHandlePermission,
    ],
  })

  const client = writtenQuestionsClient(api)

  const before = await addFixtureReferenceDocument(undefined, {
    sections: [
      { address: 'art:1', content: paragraphs('Earlier wording.') },
      { address: 'art:2', content: paragraphs('Removed text.') },
      { address: 'art:3', content: paragraphs('Relocated text.') },
    ],
  })

  const newEditionId = DocumentEditionId.make(SecureRandom.uuidV7Unsafe())

  await runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      yield* learningContentRepository.createEdition({
        id: newEditionId,
        documentId: before.id,
        label: 'New edition',
        textKind: officialConsolidatedText,
        effectiveFrom: DateTime.makeUnsafe('2025-01-01T00:00:00.000Z'),
        externalUrl: 'https://isap.sejm.gov.pl/',
        pdfAssetId: Option.none(),
        availability: fullContentAvailability,
        downloadable: false,
        published: false,
      })
    }),
  )
  await saveFixtureSectionContent(newEditionId, {
    address: 'art:1',
    content: paragraphs('New wording.'),
  })
  await saveFixtureSectionContent(newEditionId, {
    address: 'art:4',
    position: 2,
    content: paragraphs('Relocated text.'),
  })
  await recordFixtureSectionRelocation({
    fromEditionId: before.editionId,
    editionId: newEditionId,
    fromAddress: 'art:3',
    toAddress: 'art:4',
    reason: 'Moved to article 4.',
  })

  const publishQuestion = async (
    addresses: ReadonlyArray<string>,
    kind: 'direct_basis' | 'topic' | 'aid',
    isCritical: boolean,
  ) => {
    const draft = await client.created(editor, {
      documentId: before.id,
      ...draftContent(),
      references: addresses.map(address => ({
        documentId: before.id,
        address,
        page: null,
        kind,
        isCritical,
      })),
    })

    const verify = await client.verify(editor, draft, {
      version: draft.version,
      verification: isCritical
        ? {
            kind: 'sources',
            references: addresses.map((_, index) => ({
              position: index + 1,
              editionId: before.editionId,
              reasoning: 'Checked source.',
            })),
          }
        : {
            kind: 'expert',
            reasoning: 'Checked by an expert.',
          },
    })

    expect(verify.status, await verify.clone().text()).toBe(204)

    const published = await client.publish(editor, draft, {
      version: draft.version,
      changeKind: null,
    })

    expect(published.status, await published.clone().text()).toBe(200)

    return draft
  }

  const changed = await publishQuestion(['art:1'], 'direct_basis', true)
  const removed = await publishQuestion(['art:2'], 'direct_basis', true)
  const moved = await publishQuestion(['art:3'], 'direct_basis', true)
  const multiple = await publishQuestion(['art:1', 'art:2'], 'direct_basis', true)
  const topical = await publishQuestion(['art:1'], 'topic', true)
  const supporting = await publishQuestion(['art:1'], 'aid', false)

  const payload = JSON.stringify({ fromEditionId: before.editionId, toEditionId: newEditionId })
  const runAnalysis = () => client.send(editor, 'sources/edition-impact', 'POST', payload)

  for (const response of await Promise.all([runAnalysis(), runAnalysis()])) {
    expect(response.status, await response.clone().text()).toBe(200)
  }

  const checkFor = async (questionId: string) => {
    const { data } = await client.workItems(editor, questionId)

    return data.filter(item => item.kind === 'reference_check')
  }

  await expect(checkFor(topical.questionId)).resolves.toEqual([])
  await expect(checkFor(supporting.questionId)).resolves.toEqual([])

  for (const [draft, beforeAddress, afterAddress] of [
    [changed, 'art:1', 'art:1'],
    [removed, 'art:2', null],
    [moved, 'art:3', 'art:4'],
  ] as const) {
    const checks = await checkFor(draft.questionId)

    expect(checks).toHaveLength(1)

    const check = await decodeBody(ReferenceCheckDetails)(
      await client.send(editor, `work-items/${checks[0]!.id}/reference-check`),
    )

    expect(
      check.fragments.map(fragment => [fragment.beforeAddress, fragment.afterAddress]),
    ).toEqual([[beforeAddress, afterAddress]])
  }

  const multiChecks = await checkFor(multiple.questionId)

  expect(multiChecks).toHaveLength(1)

  const [multiCheck] = multiChecks

  const multipleDetails = await decodeBody(ReferenceCheckDetails)(
    await client.send(editor, `work-items/${multiCheck!.id}/reference-check`),
  )

  expect(
    multipleDetails.fragments
      .map(fragment => fragment.beforeAddress)
      .sort((left, right) => (left ?? '').localeCompare(right ?? '')),
  ).toEqual(['art:1', 'art:2'])

  const [changedCheck] = await checkFor(changed.questionId)
  const verifyPath = `work-items/${changedCheck!.id}/reference-check`
  const reasoning = 'The published answer remains correct.'

  const tentative = await decodeBody(ReferenceCheckDetails)(await client.send(editor, verifyPath))

  expect(tentative.canResolve).toBe(false)

  const premature = await client.send(
    editor,
    `${verifyPath}/confirm`,
    'POST',
    JSON.stringify({ reasoning }),
  )

  expect(premature.status).toBe(409)
  await runFixture(
    LearningContentRepository.use(repository => repository.publishEdition(newEditionId)),
  )

  const confirmation = await client.send(
    editor,
    `${verifyPath}/confirm`,
    'POST',
    JSON.stringify({ reasoning }),
  )

  expect(confirmation.status, await confirmation.clone().text()).toBe(200)
  expect(
    await decodeBody(ReferenceCheckDetails)(await client.send(editor, verifyPath)),
  ).toMatchObject({
    verification: reasoning,
  })
  expect((await client.revisions(editor, changed.questionId)).data).toHaveLength(1)

  const [movedCheck] = await checkFor(moved.questionId)

  const draft = await decodeBody(WrittenDraftRef)(
    await client.send(
      editor,
      `written-questions/${moved.questionId}/draft?workItemId=${movedCheck!.id}`,
      'POST',
    ),
  )

  expect(draft.revisionId).not.toBe(moved.revisionId)
  expect((await client.workItems(editor, moved.questionId)).data).toEqual(
    expect.arrayContaining([expect.objectContaining({ id: movedCheck!.id })]),
  )

  const saved = await client.save(editor, draft, {
    ...draftContent('Fixed question without the relocated citation.'),
    version: draft.version,
  })

  const updated = await decodeBody(WrittenDraftRef)(saved)

  const verified = await client.verify(editor, updated, {
    version: updated.version,
    verification: { kind: 'expert', reasoning: 'Reviewed the replacement question.' },
  })

  expect(verified.status, await verified.clone().text()).toBe(204)

  const published = await client.publish(editor, updated, {
    version: updated.version,
    changeKind: 'substantive',
  })

  expect(published.status, await published.clone().text()).toBe(200)
  expect(await checkFor(moved.questionId)).toMatchObject([{ id: movedCheck!.id, status: 'open' }])

  const closed = await client.send(
    editor,
    `work-items/${movedCheck!.id}/status`,
    'POST',
    JSON.stringify({
      status: 'done',
      reply: null,
      overrides: [],
    }),
  )

  expect(closed.status, await closed.clone().text()).toBe(200)
  expect(await checkFor(moved.questionId)).toMatchObject([{ id: movedCheck!.id, status: 'done' }])
})
