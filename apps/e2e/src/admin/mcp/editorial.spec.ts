import { expect } from '@playwright/test'
import { Schema } from 'effect'
import { adminUrl } from '~e2e/environment'
import { prepareContentDocument, test } from '~e2e/fixtures/admin/content'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { onboardLearner } from '~e2e/fixtures/platform/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { approveClient, callTool } from '~e2e/support/mcp-client'

const guidelines = async (token: string, kind: string) => {
  const { guidelines } = Schema.decodeUnknownSync(
    Schema.Struct({
      guidelines: Schema.Array(Schema.Struct({ kind: Schema.String, version: Schema.Int })),
    }),
  )(await callTool(token, 'read_guidelines', { kind }))

  return guidelines.map(({ kind, version }) => ({ kind, version }))
}

test('a publisher releases a corrected MCP question with independently quoted evidence to a learner', async ({
  visitor,
  learner,
}) => {
  const quote = 'Termin na zgłoszenie wynosi siedem dni.'
  const source = await prepareContentDocument(3, quote)
  const { documentId, pathId } = source
  const editor = await createStaffAccount('staff', 'content:edit', 'work_items:handle')
  await shareSession(visitor, editor.jar, adminUrl)
  const author = await approveClient(visitor)

  const { batchId } = Schema.decodeUnknownSync(Schema.Struct({ batchId: Schema.String }))(
    await callTool(author, 'submit_candidates', {
      label: source.title,
      candidates: Array.from({ length: 7 }, (_, i) => ({
        kind: 'written',
        question: 'Termin zgłoszenia ' + i + '?',
      })),
    }),
  )

  const ids = new Set<string>()
  const note = 'Brak nazwy procedury.'
  const kind = 'written_question'
  const guidelinesVersions = await guidelines(author, kind)

  while (ids.size < 7) {
    const limit = Math.min(5, 7 - ids.size)

    const { candidates } = Schema.decodeUnknownSync(
      Schema.Struct({ candidates: Schema.Array(Schema.Struct({ id: Schema.String })) }),
    )(await callTool(author, 'next_candidates', { batchId, limit }))

    expect(candidates).toHaveLength(limit)

    for (const { id } of candidates) {
      expect(ids.has(id)).toBe(false)
      ids.add(id)

      if (ids.size < 7) {
        expect(
          await callTool(author, 'resolve_candidate', {
            id,
            decision: { status: 'needs_review', note },
          }),
        ).toMatchObject({ status: 'needs_review' })
      }
    }
  }

  const address = 'art:1'

  const { edition } = Schema.decodeUnknownSync(
    Schema.Struct({ edition: Schema.Struct({ id: Schema.String }) }),
  )(await callTool(author, 'read_fragment', { documentId, address }))

  const content = {
    body: 'Ile dni przewidziano na zgłoszenie?',
    documentId,
    pathIds: [pathId],
    classification: { difficulty: 1, importance: [{ pathId, importance: 'core' }] },
    answers: [
      { text: '7 dni', isCorrect: true },
      { text: '14 dni', isCorrect: false },
      { text: '30 dni', isCorrect: false },
    ],
    explanation: quote,
    references: [{ documentId, address, kind: 'direct_basis', isCritical: true }],
    sources: [{ documentId, address, editionId: edition.id }],
    guidelinesVersions,
  }

  const { revisionId, targetId: questionId } = Schema.decodeUnknownSync(
    Schema.Struct({ revisionId: Schema.String, targetId: Schema.String }),
  )(
    await callTool(author, 'propose_written_question', {
      ...content,
      explanation: 'Termin wynosi miesiąc.',
      candidateIds: [...ids].slice(-1),
      pathReason: 'Dokument obowiązuje na ścieżce.',
    }),
  )

  const verifier = await createStaffAccount('staff', 'content:verify')
  await shareSession(visitor, verifier.jar, adminUrl)
  const review = await approveClient(visitor)
  const target = { revisionId, questionId, kind }

  const claim = async (token: string, state: string) => {
    const { drafts } = Schema.decodeUnknownSync(
      Schema.Struct({
        drafts: Schema.NonEmptyArray(
          Schema.Struct({ revisionId: Schema.String, version: Schema.Int }),
        ),
      }),
    )(await callTool(token, 'next_drafts', { revisionId, state }))

    expect(drafts[0].revisionId).toBe(revisionId)

    return drafts[0].version
  }

  const decision = { ...target, guidelinesVersions: await guidelines(review, 'verification') }
  const waiting = 'awaiting_verification'
  expect(
    await callTool(review, 'fail_verification', {
      ...decision,
      version: await claim(review, waiting),
      reasons: ['Uzasadnienie podaje miesiąc.'],
    }),
  ).toMatchObject({ revisionId })
  expect(
    await callTool(author, 'correct_draft', {
      ...content,
      ...target,
      version: await claim(author, 'verification_failed'),
    }),
  ).toMatchObject({ revisionId })
  const independent = await approveClient(visitor)
  const version = await claim(independent, waiting)
  expect(await callTool(independent, 'read_fragment', { documentId, address })).toMatchObject({
    units: [{ markdown: quote }],
  })
  expect(
    await callTool(independent, 'verify_draft', {
      ...target,
      version,
      guidelinesVersions: await guidelines(independent, 'verification'),
      originalWording: true,
      quotes: [{ position: 1, address, editionId: edition.id, quote }],
    }),
  ).toMatchObject({ revisionId })
  const publisher = await createStaffAccount('staff', 'content:publish')
  await shareSession(visitor, publisher.jar, adminUrl)
  await visitor.goto('/do-publikacji')
  const batch = visitor.locator('form').filter({ hasText: source.title })
  await expect(batch).toContainText('Weryfikacja przez MCP')
  await batch.getByRole('button', { name: 'Opublikuj partię' }).click()
  await expect(batch).toHaveCount(0)
  await onboardLearner(learner, source.configuration)
  await learner.goto('/pisemny/pytanie/' + questionId)
  await expect(learner.getByText(content.body)).toBeVisible()
})
