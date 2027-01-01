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
import { useLearnerPage } from '~e2e/fixtures/platform/test'
import { runApiScript } from '~e2e/fixtures/shared/api-script'

export const test = base.extend<{ learner: Page }>({
  learner: async ({ browser }, use) => {
    const context = await browser.newContext({ baseURL: platformUrl })

    try {
      await useLearnerPage(await context.newPage(), use)
    } finally {
      await context.close()
    }
  },
})

const PreparedDocument = Schema.fromJsonString(
  Schema.Struct({ pathId: Schema.String, documentId: Schema.String }),
)

export const prepareContentDocument = async (specialization: number, article = '') => {
  const specializationId = `60000000-0000-7000-8000-00000000000${specialization}`
  const title = `Test-only source ${SecureRandom.uuidV7Unsafe()}`
  const output = await runApiScript('PrepareContentDocument', specializationId, title, article)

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
  runApiScript('CollectMaterialUpdate', pathId)

const sendJson = async (jar: CookieJar, method: string, path: string, body: string) => {
  const response = await jar.fetch(`${apiUrl}/api/v1/admin/written-questions${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body,
  })

  expect(response.ok, await response.clone().text()).toBe(true)

  return response
}

export const verifyQuestionDraft = async (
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
      classification: { difficulty: 2, importance: [{ pathId, importance: 'core' }] },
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

  return { ...draft, path: draftPath }
}

export const publishQuestion = async (
  jar: CookieJar,
  ...question: Parameters<typeof verifyQuestionDraft> extends [CookieJar, ...infer Rest]
    ? Rest
    : never
) => {
  const draft = await verifyQuestionDraft(jar, ...question)

  await sendJson(
    jar,
    'POST',
    `${draft.path}/publication`,
    JSON.stringify({
      version: draft.version,
      changeKind: null,
    } satisfies typeof PublishDraftPayload.Encoded),
  )

  return draft.questionId
}
