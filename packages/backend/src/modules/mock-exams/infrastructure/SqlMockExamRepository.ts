import { ExamSectionPosition } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { MockExamRepository } from '~backend/modules/mock-exams/application/MockExamRepository.js'
import type { AttemptClock } from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeAttemptStatements } from './AttemptStatements.js'
import { makeBlueprintStatements } from './BlueprintStatements.js'
import { makeStatisticsStatements } from './StatisticsStatements.js'

export const layer = Layer.effect(
  MockExamRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const attempts = makeAttemptStatements(sql)
    const blueprints = makeBlueprintStatements(sql)
    const statistics = makeStatisticsStatements(sql)

    return MockExamRepository.of({
      scoreWithdrawnQuestions: Effect.fn('MockExamRepository.scoreWithdrawnQuestions')(
        attemptId => attempts.scoreWithdrawnQuestions(attemptId),
        InfrastructureError.wrap('MockExamRepository'),
      ),
      abandonAttempt: Effect.fn('MockExamRepository.abandonAttempt')(function* (attemptId, ending) {
        yield* attempts.abandon({
          id: attemptId,
          status: ending.status,
          finishedAt: Option.some(ending.finishedAt),
          pauseCount: Option.some(ending.pauseCount),
          pauseSeconds: Option.some(ending.pauseSeconds),
        })
      }, InfrastructureError.wrap('MockExamRepository')),
      finishAttempt: Effect.fn('MockExamRepository.finishAttempt')(function* (
        attemptId,
        ending,
        result,
        earnedXp,
      ) {
        yield* attempts.finish({
          id: attemptId,
          status: ending.status,
          earnedXp,
          endReason: Option.some(ending.endReason),
          finishedAt: Option.some(ending.finishedAt),
          correctCount: Option.some(result.correct),
          incorrectCount: Option.some(result.incorrect),
          unansweredCount: Option.some(result.unanswered),
          percent: Option.some(result.percent),
          passed: result.passed,
          activeSeconds: Option.some(result.activeSeconds),
          pauseCount: Option.some(result.pauseCount),
          pauseSeconds: Option.some(result.pauseSeconds),
        })

        for (const section of result.sections) {
          yield* attempts.addSectionResult({
            attemptId,
            position: section.position,
            questionCount: section.questionCount,
            correctCount: section.correct,
          })
        }
      }, InfrastructureError.wrap('MockExamRepository')),
      recordFinishedAttemptStatistic: Effect.fn(
        'MockExamRepository.recordFinishedAttemptStatistic',
      )(function* (statistic) {
        const { attemptId, studyDay } = statistic

        yield* statistics.addFinishedAttempt({
          attemptId,
          studyDay,
          passedCount: statistic.isPassed ? 1 : 0,
          activeSeconds: statistic.activeSeconds,
        })

        yield* statistics.addScore({ attemptId, studyDay, percent: statistic.percent })
      }, InfrastructureError.wrap('MockExamRepository')),
      createBlueprint: Effect.fn('MockExamRepository.createBlueprint')(function* (blueprintId) {
        yield* blueprints.createBlueprint({ id: blueprintId })
      }, InfrastructureError.wrap('MockExamRepository')),
      lockBlueprint: Effect.fn('MockExamRepository.lockBlueprint')(function* (blueprintId) {
        yield* blueprints.lockBlueprint(blueprintId)
      }, InfrastructureError.wrap('MockExamRepository')),
      insertBlueprintVersion: Effect.fn('MockExamRepository.insertBlueprintVersion')(function* (
        blueprint,
      ) {
        yield* blueprints.addVersion({
          blueprintId: blueprint.blueprintId,
          version: blueprint.version,
          durationMinutes: blueprint.durationMinutes,
          passThreshold: blueprint.passThreshold,
        })

        const sections = blueprint.sections.map((section, index) => ({
          blueprintId: blueprint.blueprintId,
          version: blueprint.version,
          position: ExamSectionPosition.make(index + 1),
          name: section.name,
          questionCount: section.questionCount,
        }))

        const documents = blueprint.sections.flatMap((section, index) =>
          section.documentIds.map(documentId => ({
            blueprintId: blueprint.blueprintId,
            version: blueprint.version,
            sectionPosition: ExamSectionPosition.make(index + 1),
            documentId,
          })),
        )

        if (Arr.isArrayNonEmpty(sections)) {
          yield* blueprints.addSections(sections)
        }

        if (Arr.isArrayNonEmpty(documents)) {
          yield* blueprints.addSectionDocuments(documents)
        }
      }, InfrastructureError.wrap('MockExamRepository')),
      assignBlueprint: Effect.fn('MockExamRepository.assignBlueprint')(function* (
        pathId,
        blueprintId,
      ) {
        yield* blueprints.assignBlueprint({ qualificationPathId: pathId, blueprintId })
      }, InfrastructureError.wrap('MockExamRepository')),
      createAttempt: Effect.fn('MockExamRepository.createAttempt')(function* (attempt) {
        const created = yield* attempts.add({
          userId: attempt.userId,
          qualificationPathId: attempt.qualificationPathId,
          blueprintId: attempt.blueprintId,
          blueprintVersion: attempt.blueprintVersion,
          userExamGoalVersion: attempt.goalVersion,
          retryOf: attempt.retryOf,
          status: attempt.status,
          startedAt: attempt.startedAt,
        })

        const questions = attempt.questions.map((question, index) => ({
          attemptId: created.id,
          position: AttemptQuestionPosition.make(index + 1),
          sectionPosition: question.section,
          questionId: question.questionId,
          questionRevisionId: question.questionRevisionId,
          version: attempt.questionVersion,
        }))

        const options = attempt.questions.flatMap((question, index) =>
          question.answerIds.map((answerId, optionIndex) => ({
            attemptId: created.id,
            position: AttemptQuestionPosition.make(index + 1),
            questionRevisionId: question.questionRevisionId,
            optionPosition: optionIndex + 1,
            questionAnswerId: answerId,
          })),
        )

        if (Arr.isArrayNonEmpty(questions)) {
          yield* attempts.addQuestions(questions)
        }

        if (Arr.isArrayNonEmpty(options)) {
          yield* attempts.addAnswerOptions(options)
        }

        return created.id
      }, InfrastructureError.wrap('MockExamRepository')),
      resetPath: Effect.fn('MockExamRepository.resetPath')(function* (userId, pathId) {
        yield* attempts.deletePathAttempts({ userId, pathId })
      }, InfrastructureError.wrap('MockExamRepository')),
      lockAttempt: Effect.fn('MockExamRepository.lockAttempt')(function* (
        userId,
        pathId,
        attemptId,
      ) {
        const attempt = yield* attempts.lockClock({ userId, pathId, attemptId })

        if (Option.isNone(attempt)) {
          return Option.none()
        }

        const pauses = yield* attempts.findPauses(attemptId)

        return Option.some<AttemptClock>({ ...attempt.value, pauses })
      }, InfrastructureError.wrap('MockExamRepository')),
      changeAttemptStatus: Effect.fn('MockExamRepository.changeAttemptStatus')(
        (attemptId, status) => attempts.changeStatus({ id: attemptId, status }),
        InfrastructureError.wrap('MockExamRepository'),
      ),
      startPause: Effect.fn('MockExamRepository.startPause')(
        (attemptId, pausedAt) => attempts.addPause({ attemptId, pausedAt }),
        InfrastructureError.wrap('MockExamRepository'),
      ),
      endOpenPause: Effect.fn('MockExamRepository.endOpenPause')(
        (attemptId, endedAt) => attempts.endOpenPause({ attemptId, endedAt }),
        InfrastructureError.wrap('MockExamRepository'),
      ),
      saveAttemptAnswer: Effect.fn('MockExamRepository.saveAttemptAnswer')(function* (
        attemptId,
        position,
        answerId,
        version,
      ) {
        yield* attempts.saveAnswer({
          attemptId,
          position,
          selectedAnswerId: Option.some(answerId),
          version,
        })
      }, InfrastructureError.wrap('MockExamRepository')),
      flagAttemptQuestion: Effect.fn('MockExamRepository.flagAttemptQuestion')(function* (
        attemptId,
        position,
        isFlagged,
        version,
      ) {
        yield* attempts.flagQuestion({ attemptId, position, isFlagged, version })
      }, InfrastructureError.wrap('MockExamRepository')),
    })
  }),
)
