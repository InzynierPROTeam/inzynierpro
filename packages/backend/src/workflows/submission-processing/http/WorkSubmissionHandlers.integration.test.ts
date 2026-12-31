import { expect } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { AppReportPageUrl, AppReportText } from '@inzpro/domain/modules/submissions/app-report'
import {
  RecalledQuestionPosition,
  RecalledQuestionSetId,
  RecalledQuestionText,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { ClientVersion, EditorReply } from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Option, Result, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import { SubmissionOutcomes } from '~backend/modules/submissions/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import {
  addExamDocument,
  addExamQuestion,
  examConfiguration,
  examRuntime,
} from '~backend/testing/ExamContent.js'
import {
  addOralExamCategory,
  addOralExamQuestion,
  oralExamConfiguration,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as ChangeWorkStatusCommand from '../application/ChangeWorkStatusCommand.js'

const limit = PageLimit.make(20)
const clientVersion = ClientVersion.make('web-test')

const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => Uuid.make(id)),
)

const editorVisitor = staffVisitor({ role: adminRole, permissions: [] })

type Visitor = Effect.Success<typeof editorVisitor>

const itemOf = Effect.fnUntraced(function* (editor: Visitor, sourceId: Uuid) {
  const page = yield* editor.client.WorkItems.ListWorkItems({ query: { sourceId, limit } })

  return Option.getOrThrow(Option.fromUndefinedOr(page.data[0]))
})

const createTask = Effect.fnUntraced(function* (editor: Visitor) {
  const { id } = yield* editor.client.WorkItems.CreateTask({
    payload: { title: 'Przejrzyj', description: '', priority: 'normal', targets: [] },
  })

  return id
})

const sentAppReport = Effect.gen(function* () {
  const learner = yield* Learners.onboardedLearner(examConfiguration)

  const report = yield* learner.client.SubmissionIntake.SubmitAppReport({
    payload: {
      submissionId: yield* uuid,
      category: 'idea',
      text: AppReportText.make('Dodajcie tryb ciemny.'),
      pageUrl: AppReportPageUrl.make('https://app.inzynierpro.pl/'),
      clientVersion,
    },
  })

  return { learner, report, sourceId: Uuid.make(report.id) }
})

const questionToReport = Effect.gen(function* () {
  const author = yield* Learners.onboardedLearner(examConfiguration)
  const documentId = yield* addExamDocument(author.pathId)
  const question = yield* addExamQuestion(author.pathId, documentId)

  const reportBy = (learner: typeof author) =>
    learner.client.SubmissionIntake.ReportQuestion({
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
        clientVersion,
      },
    })

  return { author, reportBy }
})

const twoQuestions = Effect.gen(function* () {
  const author = yield* Learners.onboardedLearner(examConfiguration)
  const documentId = yield* addExamDocument(author.pathId)

  const first = yield* addExamQuestion(author.pathId, documentId)
  const second = yield* addExamQuestion(author.pathId, documentId)

  const report = (question: typeof first) =>
    Effect.gen(function* () {
      const learner = yield* Learners.onboardedLearner(examConfiguration)

      const sent = yield* learner.client.SubmissionIntake.ReportQuestion({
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
          clientVersion,
        },
      })

      return { sent, sourceId: Uuid.make(sent.id) }
    })

  return { first, second, report }
})

const questionsOf = (editor: Visitor, id: WorkItemId) =>
  editor.client.WorkItems.ListWorkTargets({ params: { id }, query: { limit } }).pipe(
    Effect.map(page => page.data.map(target => String(target.targetId)).toSorted()),
  )

const sentRecalledSet = Effect.fnUntraced(function* (
  learner: Effect.Success<ReturnType<typeof Learners.onboardedLearner>>,
) {
  return yield* learner.client.SubmissionIntake.SubmitRecalledQuestionSet({
    params: learner.params,
    payload: {
      submissionId: yield* uuid,
      examSessionId: ExamSessionId.make(examConfiguration.examSessionId),
      districtChamberId: null,
      examPart: 'oral',
      examDate: null,
      items: [
        {
          text: RecalledQuestionText.make('Omów odbiór robót.'),
          wordingCertainty: 'verbatim',
          note: null,
        },
      ],
    },
  })
})

const mine = (learner: { readonly client: Visitor['client'] }) =>
  learner.client.Submissions.GetMySubmissions({ query: { limit } }).pipe(
    Effect.map(page => page.data),
  )

const notices = (learner: { readonly client: Visitor['client'] }) =>
  learner.client.Notifications.GetNotifications({ query: {} }).pipe(Effect.map(page => page.data))

const tagOf = (result: Result.Result<unknown, { readonly _tag: string }>) =>
  Result.isFailure(result) ? result.failure._tag : 'done'

const changeStatus = (
  editor: Visitor,
  id: WorkItemId,
  status: 'in_progress' | 'done' | 'dismissed',
  reply: string | null = null,
) =>
  editor.client.WorkSubmissions.ChangeWorkStatus({
    params: { id },
    payload: { status, reply: reply === null ? null : EditorReply.make(reply), overrides: [] },
  })

integration('work on submissions', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('follows the item with the status of each report and notifies once', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const { author, reportBy } = yield* questionToReport
        const other = yield* Learners.onboardedLearner(examConfiguration)
        const report = yield* reportBy(author)
        const item = yield* itemOf(editor, Uuid.make(report.id))

        yield* changeStatus(editor, item.id, 'in_progress')

        expect(yield* mine(author)).toMatchObject([{ status: 'in_review' }])
        expect(yield* notices(author)).toEqual([])

        yield* changeStatus(editor, item.id, 'done', 'Poprawiliśmy klucz.')

        expect(yield* mine(author)).toMatchObject([
          { status: 'resolved', editorReply: 'Poprawiliśmy klucz.' },
        ])
        expect(yield* notices(author)).toMatchObject([
          {
            kind: 'report_resolved',
            submission: {
              type: 'question_report',
              id: report.id,
              status: 'resolved',
              editorReply: 'Poprawiliśmy klucz.',
            },
          },
        ])
        expect(yield* notices(other)).toEqual([])

        const activity = yield* editor.client.Staff.ListStaffActivity({
          query: { actorId: editor.userId, limit },
        })

        expect(activity.data.map(entry => [entry.operation, entry.targetId])).toContainEqual([
          'change_work_status',
          item.id,
        ])

        yield* reportBy(author)

        const blocked = yield* Effect.result(changeStatus(editor, item.id, 'in_progress'))

        expect(tagOf(blocked)).toBe('WorkConflict')
        expect(yield* notices(author)).toHaveLength(1)
      }),
    )

    it.effect('keeps the earlier status when the notification fails, and a retry notifies', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const { learner, sourceId } = yield* sentAppReport
        const item = yield* itemOf(editor, sourceId)

        const failingDelivery = SubmissionOutcomes.layer.pipe(
          Layer.provide(
            Layer.mock(NotificationDelivery)({
              deliver: () =>
                Effect.fail(new InfrastructureError({ service: 'test', cause: 'unavailable' })),
            }),
          ),
        )

        const failed = yield* ChangeWorkStatusCommand.execute({
          actorId: editor.userId,
          itemId: item.id,
          status: 'done',
          reply: Option.some(EditorReply.make('Gotowe.')),
          overrides: [],
        }).pipe(Effect.provide(failingDelivery), Effect.flip)

        expect(failed._tag).toBe('InfrastructureError')
        expect(yield* mine(learner)).toMatchObject([{ status: 'received' }])
        expect(yield* notices(learner)).toEqual([])
        expect(yield* itemOf(editor, sourceId)).toMatchObject({ status: 'open' })

        yield* changeStatus(editor, item.id, 'done', 'Gotowe.')

        expect(yield* mine(learner)).toMatchObject([{ status: 'resolved' }])
        expect(yield* notices(learner)).toHaveLength(1)
      }),
    )

    it.effect('keeps in the history why an item without submissions was dismissed', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const task = yield* createTask(editor)

        const unexplained = yield* Effect.result(changeStatus(editor, task, 'dismissed'))

        yield* changeStatus(editor, task, 'dismissed', 'Duplikat innego zadania.')

        const history = yield* editor.client.WorkItems.ListWorkHistory({
          params: { id: task },
          query: { limit },
        })

        expect(tagOf(unexplained)).toBe('WorkConflict')
        expect(history.data).toContainEqual(
          expect.objectContaining({
            kind: 'status',
            value: 'dismissed',
            reason: 'Duplikat innego zadania.',
          }),
        )
      }),
    )

    it.effect('moves and merges without answering, and rejects on detachment', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const { learner, sourceId } = yield* sentAppReport
        const item = yield* itemOf(editor, sourceId)
        const task = yield* createTask(editor)
        const params = { id: item.id }

        yield* editor.client.WorkSubmissions.MoveSource({
          params,
          payload: { targetId: task, sourceId },
        })
        yield* editor.client.WorkSubmissions.MergeWork({ params, payload: { targetId: task } })

        const merged = yield* editor.client.WorkItems.GetWorkItem({ params })

        const history = yield* editor.client.WorkItems.ListWorkHistory({
          params,
          query: { limit },
        })

        const note = yield* Effect.result(
          editor.client.WorkItems.NoteWork({ params, payload: { note: 'x' } }),
        )

        expect(merged).toMatchObject({ status: 'merged', mergedInto: task })
        expect(history.data.map(entry => entry.kind)).toEqual(
          expect.arrayContaining(['moved', 'merged']),
        )
        expect(tagOf(note)).toBe('WorkConflict')
        expect(yield* mine(learner)).toMatchObject([{ status: 'received' }])

        yield* editor.client.WorkSubmissions.DetachSource({
          params: { id: task },
          payload: { sourceId, reply: EditorReply.make('Dziękujemy.') },
        })

        expect(yield* mine(learner)).toMatchObject([
          { status: 'rejected', editorReply: 'Dziękujemy.' },
        ])
        expect(yield* notices(learner)).toHaveLength(1)
      }),
    )

    it.effect('hides redacted text and keeps its original with the item that has the source', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const { learner, sourceId, report } = yield* sentAppReport
        const item = yield* itemOf(editor, sourceId)
        const task = yield* createTask(editor)
        const params = { id: item.id }
        const target = { id: task }
        const query = { limit }

        yield* editor.client.WorkSubmissions.RedactField({
          params,
          payload: { sourceId, position: 0, field: 'text' },
        })

        const sources = yield* editor.client.WorkSubmissions.ListWorkSources({ params, query })

        expect(sources.data).toMatchObject([{ text: '[redacted]' }])
        expect(yield* mine(learner)).toMatchObject([{ text: '[redacted]' }])

        yield* editor.client.WorkSubmissions.MergeWork({ params, payload: { targetId: task } })

        const redactions = yield* editor.client.WorkSubmissions.ListWorkRedactions({
          params: target,
          query,
        })

        const redactionId = Option.getOrThrow(Option.fromUndefinedOr(redactions.data[0])).id
        const original = { id: task, redactionId }

        expect(yield* editor.client.WorkSubmissions.GetOriginal({ params: original })).toEqual({
          original: report.text,
        })

        yield* editor.client.WorkSubmissions.RestoreField({
          params: target,
          payload: { redactionId },
        })

        const restored = yield* Effect.result(
          editor.client.WorkSubmissions.GetOriginal({ params: original }),
        )

        expect(tagOf(restored)).toBe('WorkConflict')
        expect(yield* mine(learner)).toMatchObject([{ text: report.text }])
      }),
    )

    it.effect('keeps a detached report on its item for redaction and nothing else', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const outsider = yield* staffVisitor({ role: staffRole, permissions: [] })
        const { learner, sourceId, report } = yield* sentAppReport
        const item = yield* itemOf(editor, sourceId)
        const task = yield* createTask(editor)
        const params = { id: item.id }
        const query = { limit }
        const field = { sourceId, position: 0, field: 'text' as const }

        yield* editor.client.WorkSubmissions.DetachSource({
          params,
          payload: { sourceId, reply: EditorReply.make('Dziękujemy.') },
        })
        yield* changeStatus(editor, item.id, 'done')

        const sources = yield* editor.client.WorkSubmissions.ListWorkSources({ params, query })

        const refused = yield* Effect.result(
          outsider.client.WorkSubmissions.RedactField({ params, payload: field }),
        )

        expect(sources.data).toMatchObject([{ id: sourceId, attached: false, text: report.text }])
        expect(tagOf(refused)).toBe('StaffPermissionRequired')
        expect(yield* mine(learner)).toMatchObject([
          { status: 'rejected', editorReply: 'Dziękujemy.' },
        ])
        expect(yield* notices(learner)).toHaveLength(1)
        expect(yield* itemOf(editor, sourceId)).toMatchObject({ submissionCount: 0 })

        yield* editor.client.WorkSubmissions.RedactField({ params, payload: field })
        yield* changeStatus(editor, item.id, 'in_progress')
        yield* editor.client.WorkSubmissions.MergeWork({ params, payload: { targetId: task } })

        const target = { id: task }

        const redactions = yield* editor.client.WorkSubmissions.ListWorkRedactions({
          params: target,
          query,
        })

        const redactionId = Option.getOrThrow(Option.fromUndefinedOr(redactions.data[0])).id

        const moved = yield* editor.client.WorkSubmissions.ListWorkSources({
          params: target,
          query,
        })

        expect(moved.data).toMatchObject([{ id: sourceId, attached: false, text: '[redacted]' }])
        expect(
          yield* editor.client.WorkSubmissions.GetOriginal({
            params: { id: task, redactionId },
          }),
        ).toEqual({ original: report.text })

        yield* editor.client.WorkSubmissions.RestoreField({
          params: target,
          payload: { redactionId },
        })

        expect(yield* mine(learner)).toMatchObject([{ status: 'rejected', text: report.text }])
      }),
    )

    it.effect(
      'counts a set once across positions and removes the chamber only after its last confirmation is corrected',
      () =>
        Effect.gen(function* () {
          const editor = yield* editorVisitor
          const learner = yield* Learners.onboardedLearner(oralExamConfiguration)
          const categoryId = yield* addOralExamCategory()
          const question = yield* addOralExamQuestion(learner.pathId, categoryId, 1)

          const preview = learner.client.OralStudy.GetOralSessionPreview({
            params: learner.params,
            query: { categoryId },
          })

          const districtChamberId = DistrictChamberId.make('51000000-0000-7000-8000-000000000008')
          yield* learner.client.Preparation.SetDistrictChamber({
            params: learner.params,
            payload: { districtChamberId },
          })

          const { id } = yield* learner.client.SubmissionIntake.SubmitRecalledQuestionSet({
            params: learner.params,
            payload: {
              submissionId: yield* uuid,
              examSessionId: ExamSessionId.make(examConfiguration.examSessionId),
              districtChamberId,
              examPart: 'oral',
              examDate: null,
              items: ['Odbiór robót', 'Odbiór'].map(text => ({
                text: RecalledQuestionText.make(text),
                wordingCertainty: 'verbatim' as const,
                note: null,
              })),
            },
          })

          const sourceId = Uuid.make(id)
          const item = yield* itemOf(editor, sourceId)

          const assess = (position: number, assessment: 'duplicate' | 'unusable') =>
            editor.client.WorkSubmissions.AssessRecall({
              params: { id: item.id },
              payload: {
                sourceId,
                position,
                assessment,
                questionId: assessment === 'duplicate' ? Uuid.make(question.id) : null,
              },
            })

          const read = editor.client.OralCatalogue.GetOralQuestion({
            params: { questionId: question.id },
          })

          yield* assess(1, 'duplicate')
          yield* assess(2, 'duplicate')
          expect(yield* read).toMatchObject({
            examReports: { confirmed: 1 },
            publishedRevisionId: question.revisionId,
            draft: null,
          })
          yield* assess(1, 'unusable')
          expect(yield* preview).toMatchObject({
            reportedInMyChamberQuestionCount: 1,
          })

          const details = yield* learner.client.OralStudy.GetOralQuestionDetails({
            params: { ...learner.params, questionId: question.id },
          })

          expect(details).toMatchObject({ myChamberSourceKinds: ['recollection'] })
          expect(details).not.toHaveProperty('examReports')
          yield* assess(2, 'unusable')
          expect(yield* preview).toMatchObject({
            reportedInMyChamberQuestionCount: 0,
          })
          expect(yield* read).toMatchObject({ examReports: { confirmed: 0 } })
        }),
    )

    it.effect('keeps independent reports when merging work and corrects only the chosen set', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const learner = yield* Learners.onboardedLearner(examConfiguration)
        const documentId = yield* addExamDocument(learner.pathId)
        const question = yield* addExamQuestion(learner.pathId, documentId)

        const confirm = Effect.gen(function* () {
          const { id } = yield* sentRecalledSet(learner)
          const sourceId = Uuid.make(id)
          const item = yield* itemOf(editor, sourceId)
          yield* editor.client.WorkSubmissions.AssessRecall({
            params: { id: item.id },
            payload: {
              sourceId,
              position: 1,
              assessment: 'duplicate',
              questionId: Uuid.make(question.id),
            },
          })

          return { sourceId, itemId: item.id }
        })

        const first = yield* confirm
        const second = yield* confirm
        yield* editor.client.WorkSubmissions.MergeWork({
          params: { id: first.itemId },
          payload: { targetId: second.itemId },
        })
        const params = { questionId: question.id }
        const read = editor.client.WrittenCatalogue.GetWrittenQuestion({ params })
        expect(yield* read).toMatchObject({ examReports: { confirmed: 2, band: 'medium' } })
        yield* editor.client.WorkSubmissions.AssessRecall({
          params: { id: second.itemId },
          payload: {
            sourceId: first.sourceId,
            position: 1,
            assessment: 'unusable',
            questionId: null,
          },
        })
        expect(yield* read).toMatchObject({ examReports: { confirmed: 1, band: 'single' } })
        expect(
          (yield* editor.client.WrittenCatalogue.ListWrittenRevisions({ params, query: {} })).data,
        ).toMatchObject([{ revisionId: question.revisionId, isCurrent: true }])
      }),
    )

    it.effect('assesses a recalled question and redacts only the chosen field of it', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const learner = yield* Learners.onboardedLearner(examConfiguration)

        const set = yield* sentRecalledSet(learner)
        const sourceId = Uuid.make(set.id)
        const item = yield* itemOf(editor, sourceId)
        const params = { id: item.id }

        const recalls = editor.client.WorkSubmissions.ListWorkSources({
          params,
          query: { limit },
        }).pipe(Effect.map(page => page.data.flatMap(source => source.recalls)))

        const documentId = yield* addExamDocument(learner.pathId)
        const duplicated = yield* addExamQuestion(learner.pathId, documentId)
        const questionId = Uuid.make(duplicated.id)

        yield* editor.client.WorkSubmissions.AssessRecall({
          params,
          payload: { sourceId, position: 1, assessment: 'candidate', questionId: null },
        })

        expect(yield* recalls).toMatchObject([{ assessment: 'candidate', questionId: null }])

        yield* editor.client.WorkSubmissions.AssessRecall({
          params,
          payload: { sourceId, position: 1, assessment: 'candidate', questionId: null },
        })

        const history = yield* editor.client.WorkItems.ListWorkHistory({ params, query: { limit } })

        const candidateIds = history.data
          .filter(event => event.value === 'candidate')
          .map(event => event.relatedId)

        const id = Uuid.make(candidateIds[0] ?? '')
        expect(candidateIds).toEqual([id, id])

        const candidateHistory = editor.client.Candidates.ListCandidateHistory({
          params: { id },
          query: {},
        })

        const detail = editor.client.Candidates.GetCandidate({ params: { id } })
        const saved = yield* detail
        expect(Schema.is(Uuid)(saved?.metadata.generalChamberId)).toBe(true)
        expect(saved).toMatchObject({
          origin: 'recalled',
          question: 'Omów odbiór robót.',
          status: 'new',
          metadata: {
            examSessionId: examConfiguration.examSessionId,
          },
          links: [{ targetType: 'work_item', targetId: item.id }],
        })
        expect((yield* candidateHistory).data).toMatchObject([{ status: 'new' }])

        const withoutQuestion = yield* Effect.result(
          editor.client.WorkSubmissions.AssessRecall({
            params,
            payload: { sourceId, position: 1, assessment: 'duplicate', questionId: null },
          }),
        )

        yield* editor.client.WorkSubmissions.AssessRecall({
          params,
          payload: { sourceId, position: 1, assessment: 'duplicate', questionId },
        })
        yield* editor.client.WorkSubmissions.RedactField({
          params,
          payload: { sourceId, position: 1, field: 'text' },
        })

        expect(yield* detail).toMatchObject({
          status: 'rejected',
          question: '[redacted]',
        })
        expect((yield* candidateHistory).data).toMatchObject([
          { status: 'new' },
          { status: 'rejected', reason: 'not_a_question' },
        ])

        const read = editor.client.WrittenCatalogue.GetWrittenQuestion({
          params: { questionId: duplicated.id },
        })

        yield* editor.client.WorkSubmissions.AssessRecall({
          params,
          payload: { sourceId, position: 1, assessment: 'duplicate', questionId },
        })
        expect(yield* read).toMatchObject({
          publishedRevisionId: duplicated.revisionId,
          draft: null,
          examReports: { historical: 0, confirmed: 1, total: 1, band: 'single', official: 0 },
        })
        expect(tagOf(withoutQuestion)).toBe('WorkConflict')
        expect(yield* recalls).toMatchObject([
          { text: '[redacted]', assessment: 'duplicate', questionId },
        ])
        yield* editor.client.WorkSubmissions.AssessRecall({
          params,
          payload: { sourceId, position: 1, assessment: 'unusable', questionId: null },
        })
        expect(yield* read).toMatchObject({ examReports: { total: 0, band: 'unobserved' } })
      }),
    )

    it.effect(
      'develops only a candidate into a recalled draft and records where it came from',
      () =>
        Effect.gen(function* () {
          const editor = yield* editorVisitor
          const learner = yield* Learners.onboardedLearner(examConfiguration)
          const set = yield* sentRecalledSet(learner)
          const sourceId = RecalledQuestionSetId.make(set.id)
          const position = RecalledQuestionPosition.make(1)
          const item = yield* itemOf(editor, Uuid.make(set.id))
          const documentId = yield* addExamDocument(learner.pathId)

          const develop = editor.client.WrittenDrafts.CreateWrittenQuestion({
            payload: {
              documentId,
              recall: { itemId: item.id, sourceId, position },
              ...Editors.writtenContent('Kto dokonuje odbioru robót?'),
            },
          })

          const unassessed = yield* Effect.result(develop)

          yield* editor.client.WorkSubmissions.AssessRecall({
            params: { id: item.id },
            payload: { sourceId, position, assessment: 'candidate', questionId: null },
          })

          const draft = yield* develop
          const other = yield* develop
          yield* editor.client.WorkSubmissions.AssessRecall({
            params: { id: item.id },
            payload: { sourceId, position, assessment: 'candidate', questionId: null },
          })
          expect(
            yield* editor.client.WrittenCatalogue.GetWrittenQuestion({
              params: { questionId: other.questionId },
            }),
          ).toMatchObject({ examReports: { confirmed: 1 } })

          const revision = yield* editor.client.WrittenCatalogue.GetWrittenRevision({
            params: { questionId: draft.questionId, revisionId: draft.revisionId },
          })

          const history = yield* editor.client.WorkItems.ListWorkHistory({
            params: { id: item.id },
            query: { limit },
          })

          expect(tagOf(unassessed)).toBe('WorkConflict')
          expect(revision).toMatchObject({ origin: 'recalled' })
          expect(
            yield* editor.client.WrittenCatalogue.GetWrittenQuestion({
              params: { questionId: draft.questionId },
            }),
          ).toMatchObject({
            publishedRevisionId: null,
            draft: { revisionId: draft.revisionId },
            examReports: { confirmed: 1, total: 1, band: 'single' },
          })
          yield* editor.client.WorkSubmissions.AssessRecall({
            params: { id: item.id },
            payload: { sourceId, position, assessment: 'unusable', questionId: null },
          })

          for (const { questionId } of [draft, other]) {
            expect(
              yield* editor.client.WrittenCatalogue.GetWrittenQuestion({
                params: { questionId },
              }),
            ).toMatchObject({ examReports: { confirmed: 0 } })
          }

          expect(history.data).toContainEqual(
            expect.objectContaining({
              kind: 'developed',
              value: 'written_question',
              sourceId,
              position,
              relatedId: draft.questionId,
            }),
          )
        }),
    )

    it.effect('joins a report to the item its question was merged into', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const { first, second, report } = yield* twoQuestions
        const merged = yield* itemOf(editor, (yield* report(first)).sourceId)
        const into = yield* itemOf(editor, (yield* report(second)).sourceId)

        yield* editor.client.WorkSubmissions.MergeWork({
          params: { id: merged.id },
          payload: { targetId: into.id },
        })
        yield* changeStatus(editor, into.id, 'in_progress')

        const later = yield* report(first)

        expect(later.sent.status).toBe('in_review')
        expect((yield* itemOf(editor, later.sourceId)).id).toBe(into.id)
      }),
    )

    it.effect('takes the question of a moved report with it', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const { first, second, report } = yield* twoQuestions
        const moved = yield* report(first)
        const home = yield* itemOf(editor, moved.sourceId)
        const away = yield* itemOf(editor, (yield* report(second)).sourceId)
        const awayQuestions = [String(second.id)]

        const move = (from: WorkItemId, targetId: WorkItemId) =>
          editor.client.WorkSubmissions.MoveSource({
            params: { id: from },
            payload: { sourceId: moved.sourceId, targetId },
          })

        yield* move(home.id, away.id)

        expect(yield* questionsOf(editor, away.id)).toEqual(
          [String(first.id), ...awayQuestions].toSorted(),
        )
        expect((yield* itemOf(editor, (yield* report(first)).sourceId)).id).toBe(home.id)

        yield* move(away.id, home.id)

        expect(yield* questionsOf(editor, away.id)).toEqual(awayQuestions)

        yield* changeStatus(editor, away.id, 'done')
        yield* changeStatus(editor, away.id, 'in_progress')
      }),
    )

    it.effect('refuses every endpoint to staff who may not handle work', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const outsider = yield* staffVisitor({ role: staffRole, permissions: [] })
        const { sourceId } = yield* sentAppReport
        const { id } = yield* itemOf(editor, sourceId)
        const targetId = yield* createTask(editor)
        const redactionId = yield* uuid
        const params = { id }
        const field = { sourceId, position: 0, field: 'text' as const }
        const { WorkSubmissions } = outsider.client

        const refusals = yield* Effect.all(
          [
            WorkSubmissions.ListWorkSources({ params, query: { limit } }),
            WorkSubmissions.ListWorkRedactions({ params, query: { limit } }),
            WorkSubmissions.GetOriginal({ params: { id, redactionId } }),
            WorkSubmissions.ChangeWorkStatus({
              params,
              payload: { status: 'in_progress', reply: null, overrides: [] },
            }),
            WorkSubmissions.MoveSource({ params, payload: { sourceId, targetId } }),
            WorkSubmissions.MergeWork({ params, payload: { targetId } }),
            WorkSubmissions.DetachSource({
              params,
              payload: { sourceId, reply: EditorReply.make('Nie dotyczy.') },
            }),
            WorkSubmissions.AssessRecall({
              params,
              payload: { sourceId, position: 1, assessment: 'candidate', questionId: null },
            }),
            WorkSubmissions.RedactField({ params, payload: field }),
            WorkSubmissions.RestoreField({ params, payload: { redactionId } }),
          ],
          { mode: 'result' },
        )

        expect(refusals.map(tagOf)).toEqual(
          Array.from({ length: 10 }, () => 'StaffPermissionRequired'),
        )
      }),
    )

    it.effect('gives reports sent at once about one question a single item', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const { author, reportBy } = yield* questionToReport
        const other = yield* Learners.onboardedLearner(examConfiguration)

        const [first, second] = yield* Effect.all([reportBy(author), reportBy(other)], {
          concurrency: 'unbounded',
        })

        const item = yield* itemOf(editor, Uuid.make(first.id))

        expect((yield* itemOf(editor, Uuid.make(second.id))).id).toBe(item.id)
        expect(item.submissionCount).toBe(2)
      }),
    )

    it.effect('lets only one of two opposite merges through', () =>
      Effect.gen(function* () {
        const editor = yield* editorVisitor
        const [left, right] = [yield* createTask(editor), yield* createTask(editor)]

        const merge = (from: WorkItemId, targetId: WorkItemId) =>
          editor.client.WorkSubmissions.MergeWork({ params: { id: from }, payload: { targetId } })

        const outcomes = yield* Effect.all([merge(left, right), merge(right, left)], {
          concurrency: 'unbounded',
          mode: 'result',
        })

        expect(outcomes.map(tagOf).toSorted()).toEqual(['WorkConflict', 'done'])
      }),
    )
  })
})
