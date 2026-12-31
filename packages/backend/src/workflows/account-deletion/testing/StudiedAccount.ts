import { ChangeDailyPlanSettingsPayload } from '@inzpro/api-contracts/modules/daily-plan/requests'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import {
  SaveExamFeedbackPayload,
  SubmitAppReportPayload,
  SubmitRecalledQuestionSetPayload,
} from '@inzpro/api-contracts/modules/submissions/requests'
import { Uuid } from '@inzpro/domain/common/id'
import {
  contentEditPermission,
  contentPublishPermission,
  contentVerifyPermission,
  type Permission,
  teamManagePermission,
  type UserAccess,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { setStaffAccess, staffVisitor } from '~backend/testing/StaffVisitors.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

export const configuration = Schema.decodeSync(CompleteOnboardingPayload)({
  specializationId: '60000000-0000-7000-8000-000000000001',
  qualificationKindId: '70000000-0000-7000-8000-000000000001',
  qualificationScopeId: '80000000-0000-7000-8000-000000000001',
  accessScope: 'both',
  examSessionId: '90000000-0000-7000-8000-000000000001',
  oralExamDate: null,
})

export const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

const documentId = ReferenceDocumentId.make('20000000-0000-7000-8000-000000000001')

const path = { qualificationPathId: pathId }

const firstPosition = SessionQuestionPosition.make(1)

const dailyPlanOfTwoQuestions = Schema.decodeSync(ChangeDailyPlanSettingsPayload)({
  preference: { mode: 'daily_count', dailyQuestionCount: 2 },
  expectedVersion: 1,
})

const editorPermissions: ReadonlyArray<Permission> = [
  teamManagePermission,
  workItemsHandlePermission,
  contentEditPermission,
  contentVerifyPermission,
  contentPublishPermission,
]

const editor: UserAccess = { role: staffRole, permissions: editorPermissions }

const examFeedback = Schema.decodeSync(SaveExamFeedbackPayload)({
  examSessionId: configuration.examSessionId,
  step: 'nps',
  answers: {
    declaredResult: null,
    difficulty: null,
    usefulness: null,
    npsScore: 9,
    opinion: null,
    opinionQuoteConsent: false,
    suggestions: null,
  },
})

const recalledQuestionSet = Schema.decodeSync(SubmitRecalledQuestionSetPayload)({
  examSessionId: configuration.examSessionId,
  submissionId: '0198a000-0000-7000-8000-0000000000a1',
  districtChamberId: null,
  examPart: 'oral',
  examDate: null,
  items: [{ text: 'Test-only recalled question', wordingCertainty: 'verbatim', note: null }],
})

const idea = Schema.decodeSync(SubmitAppReportPayload)({
  submissionId: '0198a000-0000-7000-8000-0000000000a2',
  category: 'idea',
  text: 'Test-only app report',
  pageUrl: 'https://app.inzynierpro.pl/profil',
  clientVersion: 'web-test',
})

export type Visitor = Effect.Success<typeof signedInVisitor>

export const answerWrittenQuestion = Effect.fnUntraced(function* ({ client }: Visitor) {
  const preview = (yield* client.Study.GetSessionPreview({ params: path, query: { documentId } }))!

  const session = yield* client.Study.StartSession({
    params: path,
    payload: {
      documentId,
      questionCount: preview.availableQuestionCount,
      questionSelection: preview.questionSelection,
    },
  })

  const params = { ...path, sessionId: session.id, position: firstPosition }
  const question = (yield* client.Study.GetSessionQuestion({ params }))!

  yield* client.Study.SubmitSessionAnswer({
    params,
    payload: {
      questionRevisionId: question.questionRevisionId,
      answerId: question.answers.find(answer => answer.isCorrect)!.id,
    },
  })

  return { sessionId: session.id, question }
})

const studyWritten = Effect.fnUntraced(function* (visitor: Visitor) {
  const study = visitor.client.Study
  const { sessionId, question } = yield* answerWrittenQuestion(visitor)
  const params = { ...path, questionId: question.questionId }

  yield* study.MarkFavoriteQuestion({ params })
  yield* study.SaveQuestionNote({
    params,
    payload: { text: QuestionNoteText.make('Test-only private note') },
  })
  yield* study.ChangeDailyPlanSettings({ params: path, payload: dailyPlanOfTwoQuestions })
  yield* study.GetDailyPlan({ params: path })

  return { sessionId, question }
})

const studyOral = Effect.fnUntraced(function* ({ client }: Visitor) {
  const oral = client.OralStudy
  const materials = yield* oral.GetOralMaterials({ params: path, query: {} })
  const category = materials.data[0]!

  const preview = (yield* oral.GetOralSessionPreview({
    params: path,
    query: { categoryId: category.id },
  }))!

  const session = yield* oral.StartOralSession({
    params: path,
    payload: { categoryId: category.id, questionCount: preview.settings.defaultQuestionCount },
  })

  const params = { ...path, sessionId: session.id }
  const questionParams = { ...params, position: firstPosition }
  const question = (yield* oral.GetOralSessionQuestion({ params: questionParams }))!

  yield* oral.SubmitOralSelfAssessment({
    params: questionParams,
    payload: { oralRevisionId: question.oralRevisionId, selfAssessment: 'easy' },
  })
  yield* oral.EndOralSession({ params })
  yield* oral.StartOralSessionQuiz({
    params,
    payload: { formats: ['true_false', 'single_choice', 'multiple_choice'] },
  })

  const checks = yield* oral.GetOralQuizChecks({ params, query: {} })
  const check = checks.data[0]!

  yield* oral.AnswerOralQuizCheck({
    params: { ...params, position: check.position },
    payload: { optionIds: [check.options[0]!.id] },
  })

  const oralQuestion = { ...path, questionId: question.questionId }

  yield* oral.MarkOralFavoriteQuestion({ params: oralQuestion })
  yield* oral.SaveOralQuestionNote({
    params: oralQuestion,
    payload: { text: QuestionNoteText.make('Test-only private oral note') },
  })
  yield* oral.ChangeOralDailyPlanSettings({ params: path, payload: dailyPlanOfTwoQuestions })
  yield* oral.GetOralDailyPlan({ params: path })
})

const prepareForExam = Effect.fnUntraced(function* ({ client }: Visitor) {
  const attempt = yield* client.MockExams.StartMockExamAttempt({ params: path })

  yield* client.MockExams.FinishMockExamAttempt({ params: { ...path, attemptId: attempt.id } })

  const checklist = (yield* client.QualificationProcess.OpenChecklist({ params: path }))!

  yield* client.QualificationProcess.TickChecklistItem({
    params: { ...path, checklistId: checklist.id, itemId: checklist.entries[0]!.id },
  })
})

const sendSubmissions = Effect.fnUntraced(function* (
  { client }: Visitor,
  written: Effect.Success<ReturnType<typeof studyWritten>>,
) {
  yield* client.Submissions.SaveExamFeedback({
    params: { ...path, examPart: 'written' },
    payload: examFeedback,
  })
  yield* client.SubmissionIntake.SubmitRecalledQuestionSet({
    params: path,
    payload: recalledQuestionSet,
  })
  yield* client.SubmissionIntake.ReportQuestion({
    params: path,
    payload: {
      target: { kind: 'written_question', revisionId: written.question.questionRevisionId },
      kind: 'wrong_answer',
      comment: null,
      location: 'written_session',
      locationId: written.sessionId,
      clientVersion: idea.clientVersion,
    },
  })

  return yield* client.SubmissionIntake.SubmitAppReport({ payload: idea })
})

const authorContent = Effect.fnUntraced(function* ({ client }: Visitor) {
  const draft = yield* client.WrittenDrafts.CreateWrittenQuestion({
    payload: {
      documentId,
      pathIds: [pathId],
      classification: { difficulty: 2, importance: [{ pathId, importance: 'standard' }] },
      body: 'Test-only question by the account',
      answers: [
        { text: '4 m', isCorrect: true },
        { text: '3 m', isCorrect: false },
        { text: '5 m', isCorrect: false },
      ],
      explanation: paragraphs('Test-only explanation'),
      references: [],
    },
  })

  yield* client.WrittenQuestionEditing.VerifyWrittenDraft({
    params: { questionId: draft.questionId, revisionId: draft.revisionId },
    payload: {
      version: draft.version,
      verification: { kind: 'expert', reasoning: 'Test-only editorial verification' },
    },
  })

  const categories = yield* client.OralCatalogue.ListOralCategories({ query: {} })

  const oralDraft = yield* client.OralDrafts.CreateOralQuestion({
    payload: {
      categoryId: categories.data[0]!.id,
      pathIds: [pathId],
      classification: {
        difficulty: 2,
        importance: [{ pathId, importance: 'standard' }],
        drawing: false,
        experience: false,
        calculation: false,
      },
      body: paragraphs('Test-only oral question by the account'),
      answer: paragraphs('Test-only practical answer'),
      references: [],
    },
  })

  const params = { questionId: oralDraft.questionId, revisionId: oralDraft.revisionId }

  yield* client.OralQuestionEditing.VerifyOralDraft({
    params,
    payload: {
      noChecksReason: 'Pytanie opisowe.',
      version: oralDraft.version,
      verification: { kind: 'expert', reasoning: 'Test-only editorial verification' },
    },
  })

  yield* client.OralDrafts.PublishOralDraft({
    params,
    payload: { version: oralDraft.version, changeKind: null },
  })

  yield* client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
    params: { questionId: oralDraft.questionId },
    payload: {
      format: 'true_false',
      prompt: 'Test-only knowledge check by the account',
      correctAnswer: true,
      explanation: paragraphs('Test-only check explanation'),
    },
  })

  return oralDraft.questionId
})

const handleTeamWork = Effect.fnUntraced(function* (visitor: Visitor, appReportId: string) {
  const { client, userId } = visitor
  const admin = yield* staffVisitor({ role: adminRole, permissions: [] })
  const colleague = yield* signedInVisitor

  yield* setStaffAccess(userId, editor)
  yield* admin.client.Staff.ChangeTeamMemberAccess({
    params: { userId },
    payload: { access: { role: staffRole, permissions: editorPermissions.slice(0, -1) } },
  })
  yield* admin.client.Staff.ChangeTeamMemberAccess({
    params: { userId },
    payload: { access: { role: staffRole, permissions: editorPermissions } },
  })
  yield* client.Staff.AddTeamMember({
    payload: {
      email: colleague.email,
      access: { role: staffRole, permissions: [contentEditPermission] },
    },
  })
  const oralQuestionId = yield* authorContent(visitor)
  yield* admin.client.OralDrafts.OpenOralDraft({
    params: { questionId: oralQuestionId },
    query: {},
  })
  yield* SourceFixtures.createEliBuild({
    identifier: EliIdentifier.make('DU/1903/1'),
    actorId: userId,
  })

  yield* SourceFixtures.createSyllabusInterpretation(userId)

  const sourceId = Uuid.make(appReportId)
  const items = yield* client.WorkItems.ListWorkItems({ query: { sourceId } })
  const params = { id: items.data[0]!.id }

  yield* client.WorkItems.AssignWork({ params, payload: { assigneeId: userId } })
  yield* client.WorkSubmissions.RedactField({
    params,
    payload: { sourceId, field: 'text', position: 0 },
  })
})

export const studiedAccount = Effect.gen(function* () {
  const visitor = yield* signedInVisitor

  yield* visitor.client.Preparation.CompleteOnboarding({ payload: configuration })

  const written = yield* studyWritten(visitor)

  yield* studyOral(visitor)
  yield* prepareForExam(visitor)

  const appReport = yield* sendSubmissions(visitor, written)

  yield* handleTeamWork(visitor, appReport.id)

  return visitor
})
