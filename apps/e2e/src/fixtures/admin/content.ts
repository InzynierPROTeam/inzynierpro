import type {
  PublishDraftPayload,
  DraftReference,
  VerifyDraftPayload,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import { WrittenDraftRef } from '@inzpro/api-contracts/modules/written-content/responses'
import type { CookieJar } from '@inzpro/testing/cookie-jar'
import { expect, type Page } from '@playwright/test'
import { Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { apiUrl, platformUrl } from '~e2e/environment'
import { test as base } from '~e2e/fixtures/admin/test'
import { prepareLearnerPage } from '~e2e/fixtures/platform/test'
import { runApiScript } from '~e2e/fixtures/shared/api-script'

export const test = base.extend<{ learner: Page }>({
  learner: async ({ browser }, use) => {
    const context = await browser.newContext({ baseURL: platformUrl })
    const page = await context.newPage()

    await prepareLearnerPage(page)
    await use(page)
    await context.close()
  },
})

const PreparedDocument = Schema.fromJsonString(
  Schema.Struct({ pathId: Schema.String, documentId: Schema.String }),
)

export const prepareContentDocument = async (specialization: number) => {
  const specializationId = `60000000-0000-7000-8000-00000000000${specialization}`
  const title = `Test-only source ${SecureRandom.uuidV7Unsafe()}`
  const output = await runApiScript('prepare-content-document', specializationId, title)

  return {
    ...Schema.decodeSync(PreparedDocument)(output),
    title,
    configuration: {
      specializationId,
      qualificationKindId: '70000000-0000-7000-8000-000000000001',
      qualificationScopeId: '80000000-0000-7000-8000-000000000001',
      accessScope: 'both' as const,
      examSessionId: '90000000-0000-7000-8000-000000000001',
      oralExamDate: null,
    },
  }
}

export type PreparedContentDocument = Awaited<ReturnType<typeof prepareContentDocument>>

export const collectMaterialUpdate = (pathId: string) =>
  runApiScript('collect-material-update', pathId)

const sendJson = async (jar: CookieJar, method: string, path: string, body: string) => {
  const response = await jar.fetch(`${apiUrl}/api/v1/admin/written-questions${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body,
  })

  expect(response.ok, await response.clone().text()).toBe(true)

  return response
}

export const publishQuestion = async (
  jar: CookieJar,
  { pathId, documentId }: PreparedContentDocument,
  body: string,
  references: ReadonlyArray<DraftReference> = [],
  verification: VerifyDraftPayload['verification'] = {
    kind: 'expert',
    reasoning: 'Ocena ekspercka.',
  },
) => {
  const created = await sendJson(
    jar,
    'POST',
    '',
    JSON.stringify({
      documentId,
      pathIds: [pathId],
      body,
      answers: [
        { text: 'Inwestor', isCorrect: true },
        { text: 'Projektant', isCorrect: false },
        { text: 'Kierownik budowy', isCorrect: false },
      ],
      explanation: {
        version: 1,
        doc: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Uzasadnienie.' }] }],
        },
      },
      references,
    }),
  )

  const draft = Schema.decodeUnknownSync(WrittenDraftRef)(await created.json())
  const draftPath = `/${draft.questionId}/drafts/${draft.revisionId}`

  await sendJson(
    jar,
    'PUT',
    `${draftPath}/verification`,
    JSON.stringify({
      version: draft.version,
      verification,
    } satisfies typeof VerifyDraftPayload.Encoded),
  )

  await sendJson(
    jar,
    'POST',
    `${draftPath}/publication`,
    JSON.stringify({
      version: draft.version,
      changeKind: null,
    } satisfies typeof PublishDraftPayload.Encoded),
  )

  return draft.questionId
}
