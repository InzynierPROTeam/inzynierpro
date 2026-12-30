import type { PublishDraftPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import { WrittenDraftRef } from '@inzpro/api-contracts/modules/written-content/responses'
import type { CookieJar } from '@inzpro/testing/cookie-jar'
import { expect, type Page } from '@playwright/test'
import { Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { adminUrl, apiUrl } from '~e2e/environment'
import { prepareContentDocument, publishQuestion } from '~e2e/fixtures/admin/content'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { expectNoSidewaysScroll } from '~e2e/support/admin-content'
import { approveClient, callTool } from '~e2e/support/mcp-client'

const changedBody = 'Kto ustanawia inspektora nadzoru inwestorskiego?'

const Proposal = Schema.Struct({
  revisionId: Schema.String,
  workItemId: Schema.String,
  needsCompatibilityCheck: Schema.Boolean,
})

const publishedRevision = async (jar: CookieJar, questionId: string) => {
  const response = await jar.fetch(`${apiUrl}/api/v1/admin/written-questions/${questionId}`)

  return Schema.decodeUnknownSync(Schema.Struct({ publishedRevisionId: Schema.String }))(
    await response.json(),
  ).publishedRevisionId
}

const republish = async (jar: CookieJar, questionId: string) => {
  const question = `${apiUrl}/api/v1/admin/written-questions/${questionId}`

  const send = async (method: string, path: string, body?: Schema.JsonObject) => {
    const response = await jar.fetch(`${question}${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })

    expect(response.ok, await response.clone().text()).toBe(true)

    return response
  }

  const draft = Schema.decodeUnknownSync(WrittenDraftRef)(
    await (await send('POST', '/draft')).json(),
  )

  const path = `/drafts/${draft.revisionId}`

  await send('PUT', `${path}/verification`, {
    version: draft.version,
    verification: { kind: 'expert', reasoning: 'Ocena ekspercka.' },
  })
  await send('POST', `${path}/publication`, {
    version: draft.version,
    changeKind: 'cosmetic',
  } satisfies typeof PublishDraftPayload.Encoded)
}

const proposalOn = (page: Page) => page.getByRole('region', { name: 'Propozycja klienta AI' })

test('an editor approves a client whose fix of a changed question awaits a check', async ({
  visitor: page,
}) => {
  const editor = await createStaffAccount(
    'staff',
    'content:edit',
    'content:verify',
    'content:publish',
    'work_items:handle',
  )

  const source = await prepareContentDocument(1)
  const body = `Kto ustanawia inspektora? ${SecureRandom.uuidV7Unsafe()}`
  const questionId = await publishQuestion(editor.jar, source, body)
  const readRevisionId = await publishedRevision(editor.jar, questionId)

  await republish(editor.jar, questionId)
  await shareSession(page, editor.jar, adminUrl)

  const accessToken = await approveClient(page)

  const { guidelines } = Schema.decodeUnknownSync(
    Schema.Struct({
      guidelines: Schema.Array(Schema.Struct({ kind: Schema.String, version: Schema.Int })),
    }),
  )(await callTool(accessToken, 'read_guidelines', { kind: 'written_question' }))

  const proposed = Schema.decodeUnknownSync(Proposal)(
    await callTool(accessToken, 'propose_question_fix', {
      kind: 'written_question',
      questionId,
      readRevisionId,
      body: changedBody,
      answers: [
        { text: 'Inwestor', isCorrect: true },
        { text: 'Projektant', isCorrect: false },
        { text: 'Wykonawca', isCorrect: false },
      ],
      explanation: 'Uzasadnienie z **propozycji**.',
      references: [],
      guidelinesVersions: guidelines.map(({ kind, version }) => ({ kind, version })),
      sources: [],
    }),
  )

  expect(proposed.needsCompatibilityCheck).toBe(true)

  await page.goto(`/tresci/pytania-pisemne/${questionId}`)
  await expect(page.getByRole('textbox', { name: 'Treść pytania' })).toHaveValue(changedBody)
  await expect(proposalOn(page)).toContainText('Ogólne 1, Pytania testowe 1')
  await expect(proposalOn(page)).toContainText('Źródło zmieniło się w trakcie proponowania')
  await expect(proposalOn(page)).toContainText(body)
  await expectNoSidewaysScroll(page)

  await expect(proposalOn(page).getByRole('link', { name: 'Otwórz zadanie' })).toHaveAttribute(
    'href',
    `/zgloszenia/${proposed.workItemId}`,
  )

  await page.getByRole('button', { name: 'Oznacz jako sprawdzone' }).click()
  await expect(proposalOn(page)).toContainText('Zmiany sprawdził')

  await proposalOn(page).getByRole('link', { name: 'Otwórz zadanie' }).click()
  await expect(page.getByText('Propozycja treści').first()).toBeVisible()
})
