import { expect } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  contentEditPermission,
  contentPublishPermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  RecalledQuestionPosition,
  RecalledQuestionText,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { RichContent, richContentVersion } from '@inzpro/rich-content/rich-content'
import { Effect, Option, Result, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import * as QuestionDrivers from '~backend/modules/learning-content/testing/QuestionDrivers.js'
import {
  addExamDocument,
  addExamQuestion,
  examConfiguration,
  examRuntime,
} from '~backend/testing/ExamContent.js'
import { oralExamConfiguration } from '~backend/testing/OralExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { setStaffAccess, staffVisitor } from '~backend/testing/StaffVisitors.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as OpenWrittenDraftCommand from '../application/OpenWrittenDraftCommand.js'
import * as PublishWrittenDraftCommand from '../application/PublishWrittenDraftCommand.js'

const onboardedLearner = Effect.fnUntraced(function* (payload: typeof examConfiguration) {
  const visitor = yield* signedInVisitor

  const { qualificationPathId } = yield* visitor.client.Preparation.CompleteOnboarding({
    payload,
  })

  return { ...visitor, pathId: qualificationPathId, params: { qualificationPathId } }
})

const limit = PageLimit.make(20)

const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7())

const contentEditor = staffVisitor({
  role: staffRole,
  permissions: [...Editors.editorialAccess.permissions, workItemsHandlePermission],
})

const published = Effect.fnUntraced(function* (actor: Effect.Success<typeof contentEditor>) {
  const learner = yield* onboardedLearner(examConfiguration)
  const documentId = yield* addExamDocument(learner.pathId)
  const question = yield* addExamQuestion(learner.pathId, documentId)

  const reported = yield* learner.client.SubmissionIntake.ReportQuestion({
    params: learner.params,
    payload: {
      target: {
        kind: 'written_question',
        revisionId: QuestionRevisionId.make(question.revisionId),
      },
      kind: 'wrong_answer',
      comment: null,
      location: 'written_session',
      locationId: null,
      clientVersion: ClientVersion.make('web-test'),
    },
  })

  const page = yield* actor.client.WorkItems.ListWorkItems({
    query: { sourceId: reported.id, limit },
  })

  const params = { questionId: question.id }

  return { learner, documentId, question, params, itemId: page.data[0]!.id }
})

const verifiedByExpert = Effect.fnUntraced(function* (
  actor: Effect.Success<typeof contentEditor>,
  draft: {
    readonly questionId: Parameters<
      typeof PublishWrittenDraftCommand.execute
    >[0]['target']['questionId']
    readonly revisionId: QuestionRevisionId
    readonly version: Parameters<typeof PublishWrittenDraftCommand.execute>[0]['target']['version']
  },
) {
  yield* actor.client.WrittenQuestionEditing.VerifyWrittenDraft({
    params: { questionId: draft.questionId, revisionId: draft.revisionId },
    payload: { version: draft.version, verification: Editors.expertCheck },
  })
})

const blankExplanation = Schema.decodeSync(RichContent)({
  version: richContentVersion,
  doc: { type: 'doc', content: [{ type: 'paragraph' }] },
})

integration('publishing drafts with their editorial work', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('publishes a written question once, as its first revision', () =>
      Effect.gen(function* () {
        const editor = yield* contentEditor
        const { documentId } = yield* Editors.pathWithDocument
        const question = yield* QuestionDrivers.writtenDraft(editor.client, documentId)

        const refusalOf = <A, E extends { readonly _tag: string }, R>(
          operation: Effect.Effect<A, E, R>,
        ) => Effect.map(Effect.flip(operation), error => error._tag)

        expect(yield* refusalOf(question.publish(question.version))).toBe('WrittenDraftNotVerified')

        yield* question.verify(question.version, Editors.expertCheck)

        expect(yield* refusalOf(question.publish(question.version, 'substantive'))).toBe(
          'ChangeKindMismatch',
        )
        expect(yield* question.publish(question.version)).toEqual({ workItemId: null })
        expect(yield* question.revision()).toMatchObject({ changeKind: 'initial', isCurrent: true })
        expect(yield* refusalOf(question.publish(question.version))).toBe('WrittenDraftConflict')
        expect(
          yield* refusalOf(Effect.flatMap(question.open, () => question.publish(question.version))),
        ).toBe('WrittenDraftConflict')
      }),
    )

    it.effect('publishes a written question only with an explanation', () =>
      Effect.gen(function* () {
        const editor = yield* contentEditor
        const { documentId } = yield* Editors.pathWithDocument

        const content = {
          ...Editors.writtenContent('Bez wyjaśnienia'),
          classification: Editors.classificationFor(yield* Editors.defaultPath),
        }

        const draft = yield* editor.client.WrittenDrafts.CreateWrittenQuestion({
          payload: { documentId, ...content, explanation: blankExplanation },
        })

        expect((yield* Effect.flip(verifiedByExpert(editor, draft)))._tag).toBe(
          'WrittenDraftVerificationMismatch',
        )
        const params = { questionId: draft.questionId, revisionId: draft.revisionId }

        const saved = yield* editor.client.WrittenQuestionEditing.SaveWrittenDraft({
          params,
          payload: { version: draft.version, ...content },
        })

        yield* verifiedByExpert(editor, saved)

        expect(
          yield* editor.client.WrittenDrafts.PublishWrittenDraft({
            params,
            payload: { version: saved.version, changeKind: null },
          }),
        ).toEqual({ workItemId: null })
      }),
    )

    it.effect('resumes the open draft when it is opened again, also at the same time', () =>
      Effect.gen(function* () {
        const editor = yield* contentEditor
        const { question } = yield* published(editor)

        const open = OpenWrittenDraftCommand.execute({
          actorId: editor.userId,
          questionId: question.id,
          itemId: Option.none(),
        })

        const [first, second] = yield* overlap(open, open)

        expect(second).toEqual(first)
        expect(first.revisionId).not.toBe(question.revisionId)
      }),
    )

    it.effect('records the fix of a linked draft and leaves the issue open for a reply', () =>
      Effect.gen(function* () {
        const editor = yield* contentEditor
        const { question, params, itemId } = yield* published(editor)
        const untouched = yield* published(editor)

        const before = yield* editor.client.WorkItems.GetWorkItem({
          params: { id: untouched.itemId },
        })

        const open = editor.client.WrittenDrafts.OpenWrittenDraft({
          params,
          query: { workItemId: itemId },
        })

        const draft = yield* open

        expect(yield* open).toEqual(draft)

        const saved = yield* editor.client.WrittenQuestionEditing.SaveWrittenDraft({
          params: draft,
          payload: {
            version: draft.version,
            ...Editors.writtenContent('Poprawka'),
            classification: Editors.classificationFor(yield* Editors.defaultPath),
          },
        })

        yield* verifiedByExpert(editor, saved)

        const publication = yield* editor.client.WrittenDrafts.PublishWrittenDraft({
          params: { questionId: question.id, revisionId: draft.revisionId },
          payload: { version: saved.version, changeKind: 'substantive' },
        })

        expect(publication).toEqual({ workItemId: itemId })
        expect(
          yield* editor.client.WorkItems.GetWorkItem({ params: { id: itemId } }),
        ).toMatchObject({ status: 'open', resolvingRevisionId: draft.revisionId })
        expect(
          yield* editor.client.WorkItems.GetWorkItem({ params: { id: untouched.itemId } }),
        ).toEqual(before)

        const history = yield* editor.client.WorkItems.ListWorkHistory({
          params: { id: itemId },
          query: { limit },
        })

        expect(history.data.length).toBeGreaterThan(1)
      }),
    )

    it.effect('records a fix started from a task on every open item of the question', () =>
      Effect.gen(function* () {
        const editor = yield* contentEditor
        const { question, params, itemId } = yield* published(editor)

        const task = (title: string) =>
          editor.client.WorkItems.CreateTask({
            payload: {
              title,
              description: '',
              priority: 'normal',
              targets: [{ type: 'written_question', targetId: Uuid.make(question.id) }],
            },
          })

        const opened = yield* task('Popraw klucz')
        const closed = yield* task('Zamknięte')

        yield* editor.client.WorkSubmissions.ChangeWorkStatus({
          params: { id: closed.id },
          payload: { status: 'done', reply: null, overrides: [] },
        })

        const draft = yield* editor.client.WrittenDrafts.OpenWrittenDraft({
          params,
          query: { workItemId: opened.id },
        })

        const saved = yield* editor.client.WrittenQuestionEditing.SaveWrittenDraft({
          params: draft,
          payload: {
            version: draft.version,
            ...Editors.writtenContent('Poprawka'),
            classification: Editors.classificationFor(yield* Editors.defaultPath),
          },
        })

        yield* verifiedByExpert(editor, saved)

        const publication = yield* editor.client.WrittenDrafts.PublishWrittenDraft({
          params: { questionId: question.id, revisionId: draft.revisionId },
          payload: { version: saved.version, changeKind: 'substantive' },
        })

        const itemOf = (id: WorkItemId) => editor.client.WorkItems.GetWorkItem({ params: { id } })
        const resolved = { status: 'open', resolvingRevisionId: draft.revisionId }

        expect(publication).toEqual({ workItemId: opened.id })
        expect(yield* itemOf(opened.id)).toMatchObject(resolved)
        expect(yield* itemOf(itemId)).toMatchObject(resolved)
        expect(yield* itemOf(closed.id)).toMatchObject({
          status: 'done',
          resolvingRevisionId: null,
        })
      }),
    )

    it.effect('opens no draft when the linked work refuses it', () =>
      Effect.gen(function* () {
        const editor = yield* contentEditor
        const { question, params } = yield* published(editor)
        const other = yield* published(editor)

        const open = (workItemId: string) =>
          editor.client.WrittenDrafts.OpenWrittenDraft({
            params,
            query: { workItemId: WorkItemId.make(workItemId) },
          }).pipe(Effect.result)

        const aboutAnother = yield* open(other.itemId)
        const missing = yield* open(yield* uuid)

        expect([aboutAnother, missing].map(Result.isFailure)).toEqual([true, true])

        const revisions = yield* editor.client.WrittenCatalogue.GetWrittenQuestion({ params })

        expect(revisions.draft).toBeNull()
        expect(revisions.publishedRevisionId).toBe(question.revisionId)
      }),
    )

    it.effect(
      'creates a question from a recalled one and keeps none when the item is unknown',
      () =>
        Effect.gen(function* () {
          const editor = yield* contentEditor
          const learner = yield* onboardedLearner(examConfiguration)
          const documentId = yield* addExamDocument(learner.pathId)

          const { id } = yield* learner.client.SubmissionIntake.SubmitRecalledQuestionSet({
            params: learner.params,
            payload: {
              submissionId: Uuid.make(yield* uuid),
              examSessionId: examConfiguration.examSessionId,
              districtChamberId: null,
              examPart: 'written',
              examDate: null,
              items: [
                {
                  text: RecalledQuestionText.make('Odbiór robót'),
                  wordingCertainty: 'verbatim',
                  note: null,
                },
              ],
            },
          })

          const items = yield* editor.client.WorkItems.ListWorkItems({
            query: { sourceId: id, limit },
          })

          yield* editor.client.WorkSubmissions.AssessRecall({
            params: { id: items.data[0]!.id },
            payload: {
              sourceId: id,
              position: 1,
              assessment: 'candidate',
              questionId: null,
            },
          })

          const create = (itemId: string) =>
            editor.client.WrittenDrafts.CreateWrittenQuestion({
              payload: {
                documentId,
                ...Editors.writtenContent('Z zapamiętanego pytania'),
                recall: {
                  itemId: WorkItemId.make(itemId),
                  sourceId: id,
                  position: RecalledQuestionPosition.make(1),
                },
              },
            })

          const linked = () =>
            editor.client.WrittenCatalogue.ListWrittenQuestions({
              query: { documentId, limit },
            }).pipe(Effect.map(page => page.data.map(({ questionId }) => questionId)))

          expect(Result.isFailure(yield* Effect.result(create(yield* uuid)))).toBe(true)
          expect(yield* linked()).toEqual([])

          const draft = yield* create(items.data[0]!.id)

          expect(yield* linked()).toEqual([draft.questionId])

          const history = yield* editor.client.WorkItems.ListWorkHistory({
            params: { id: items.data[0]!.id },
            query: { limit },
          })

          expect(history.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ relatedId: draft.questionId })]),
          )
        }),
    )

    it.effect('needs the permission of each step', () =>
      Effect.gen(function* () {
        const editor = yield* contentEditor

        const editing = yield* staffVisitor({
          role: staffRole,
          permissions: [contentEditPermission],
        })

        const publishing = yield* staffVisitor({
          role: staffRole,
          permissions: [contentPublishPermission],
        })

        const { documentId } = yield* Editors.pathWithDocument
        const { params, itemId, question } = yield* published(editor)

        const tagOf = <A, E extends { readonly _tag: string }, R>(
          operation: Effect.Effect<A, E, R>,
        ) => Effect.map(Effect.flip(operation), error => error._tag)

        const classification = Editors.classificationFor(yield* Editors.defaultPath)

        const create = (actor: typeof editing) =>
          actor.client.WrittenDrafts.CreateWrittenQuestion({
            payload: { documentId, classification, ...Editors.writtenContent('Uprawnienia') },
          })

        const open = (actor: typeof editing, query: { readonly workItemId?: typeof itemId }) =>
          actor.client.WrittenDrafts.OpenWrittenDraft({ params, query })

        expect(yield* tagOf(create(publishing))).toBe('StaffPermissionRequired')
        expect(yield* tagOf(open(publishing, {}))).toBe('StaffPermissionRequired')
        expect(yield* tagOf(open(editing, { workItemId: itemId }))).toBe('StaffPermissionRequired')

        const draft = yield* create(editing)
        yield* verifiedByExpert(editor, draft)

        const publish = (actor: typeof editing) =>
          actor.client.WrittenDrafts.PublishWrittenDraft({
            params: { questionId: draft.questionId, revisionId: draft.revisionId },
            payload: { version: draft.version, changeKind: null },
          })

        expect(yield* tagOf(publish(editing))).toBe('StaffPermissionRequired')
        expect(yield* publish(publishing)).toEqual({ workItemId: null })
        expect(question.id).not.toBe(draft.questionId)
      }),
    )

    it.effect('publishes nothing for an editor whose access is revoked while it waits', () =>
      Effect.gen(function* () {
        const editor = yield* contentEditor
        const { documentId } = yield* Editors.pathWithDocument
        const question = yield* QuestionDrivers.writtenDraft(editor.client, documentId)
        yield* question.verify(question.version, Editors.expertCheck)

        const [, refused] = yield* overlap(
          setStaffAccess(editor.userId, { role: staffRole, permissions: [] }),
          Effect.result(
            PublishWrittenDraftCommand.execute({
              actorId: editor.userId,
              target: question,
              changeKind: Option.none(),
            }),
          ),
        )

        expect(Result.isFailure(refused) && refused.failure._tag).toBe('StaffPermissionMissing')

        yield* setStaffAccess(editor.userId, Editors.editorialAccess)

        expect(yield* question.revision()).toMatchObject({ publishedAt: null })
      }),
    )

    it.effect('publishes an oral draft and names the issue only to who may handle it', () =>
      Effect.gen(function* () {
        const editor = yield* contentEditor
        const handlesNothing = yield* staffVisitor(Editors.editorialAccess)
        const learner = yield* onboardedLearner(oralExamConfiguration)
        const categoryId = yield* Editors.oralCategoryOn(learner.pathId)

        const issue = Effect.gen(function* () {
          const question = yield* QuestionDrivers.oralDraft(editor.client, categoryId)
          yield* question.verify(question.version, Editors.expertCheck)
          yield* question.publish(question.version)

          const reported = yield* onboardedLearner(oralExamConfiguration).pipe(
            Effect.flatMap(reporter =>
              reporter.client.SubmissionIntake.ReportQuestion({
                params: reporter.params,
                payload: {
                  target: {
                    kind: 'oral_question',
                    revisionId: OralRevisionId.make(question.revisionId),
                  },
                  kind: 'wrong_answer',
                  comment: null,
                  location: 'oral_session',
                  locationId: null,
                  clientVersion: ClientVersion.make('web-test'),
                },
              }),
            ),
          )

          const page = yield* editor.client.WorkItems.ListWorkItems({
            query: { sourceId: reported.id, limit },
          })

          const itemId = page.data[0]!.id

          const draft = yield* editor.client.OralDrafts.OpenOralDraft({
            params: { questionId: question.questionId },
            query: { workItemId: itemId },
          })

          yield* editor.client.OralQuestionEditing.VerifyOralDraft({
            params: { questionId: draft.questionId, revisionId: draft.revisionId },
            payload: {
              noChecksReason: 'Pytanie opisowe.',
              version: draft.version,
              verification: Editors.expertCheck,
            },
          })

          const publish = (actor: typeof editor) =>
            actor.client.OralDrafts.PublishOralDraft({
              params: { questionId: draft.questionId, revisionId: draft.revisionId },
              payload: { version: draft.version, changeKind: 'cosmetic' },
            })

          return { itemId, draft, publish }
        })

        const first = yield* issue
        const second = yield* issue

        expect(yield* first.publish(editor)).toEqual({ workItemId: first.itemId })
        expect(yield* second.publish(handlesNothing)).toEqual({ workItemId: null })
        expect(
          yield* editor.client.WorkItems.GetWorkItem({ params: { id: second.itemId } }),
        ).toMatchObject({ resolvingRevisionId: second.draft.revisionId })
      }),
    )
  })
})
