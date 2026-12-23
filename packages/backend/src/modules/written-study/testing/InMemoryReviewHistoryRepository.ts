import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { LearningEventId } from '@inzpro/domain/modules/learning/review'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'

import {
  type NewReviewState,
  ReviewHistoryRepository,
  type RevisionContent,
  type StoredReviewEvent,
} from '../application/ports/ReviewHistoryRepository.js'
import { EvidenceSource } from '../domain/AnswerEvidence.js'
import * as StudyFixtures from './StudyFixtures.js'

type LearnerOnPath = {
  readonly userId: UserId
  readonly qualificationPathId: QualificationPathId
}

const sourceKey = EvidenceSource.$match({
  StudySessionAnswer: ({ sessionId, position }) => `session ${sessionId} ${position}`,
  MockExamAnswer: ({ attemptId, position }) => `attempt ${attemptId} ${position}`,
})

const onPath =
  (userId: UserId, pathId: QualificationPathId) =>
  (stored: LearnerOnPath): boolean =>
    stored.userId === userId && stored.qualificationPathId === pathId

export const layer = ({
  revisions,
}: {
  readonly revisions: ReadonlyMap<QuestionRevisionId, RevisionContent>
}) =>
  Layer.sync(ReviewHistoryRepository, () => {
    let events: Array<StoredReviewEvent & LearnerOnPath> = []
    let states: Array<NewReviewState> = []
    const sources = new Set<string>()
    let recorded = 0

    return ReviewHistoryRepository.of({
      contents: questionRevisionIds =>
        Effect.sync(() =>
          questionRevisionIds.flatMap(id => {
            const content = revisions.get(id)

            return content === undefined ? [] : [content]
          }),
        ),
      events: (userId, pathId, questionIds) =>
        Effect.sync(() =>
          events
            .filter(onPath(userId, pathId))
            .filter(event => questionIds.includes(event.questionId))
            .map(event => ({
              id: event.id,
              questionId: event.questionId,
              substantiveRevisionId: event.substantiveRevisionId,
              answeredAt: event.answeredAt,
              isCorrect: event.isCorrect,
              assistance: event.assistance,
            })),
        ),
      addEvents: ({ userId, qualificationPathId }, evidence) =>
        Effect.suspend(() => {
          const added = new Map<WrittenQuestionId, LearningEventId>()

          for (const { source, questionRevisionId, ...answer } of evidence) {
            const content = revisions.get(questionRevisionId)

            if (content === undefined || sources.has(sourceKey(source))) {
              return Effect.die(new Error('The database would refuse this learning event'))
            }

            recorded += 1

            const id = LearningEventId.make(StudyFixtures.uuid(recorded))

            sources.add(sourceKey(source))
            added.set(answer.questionId, id)
            events.push({
              id,
              userId,
              qualificationPathId,
              questionId: answer.questionId,
              substantiveRevisionId: content.substantiveRevisionId,
              answeredAt: answer.answeredAt,
              isCorrect: answer.isCorrect,
              assistance: answer.assistance,
            })
          }

          return Effect.succeed(added)
        }),
      cards: (userId, pathId, questionIds) =>
        Effect.sync(
          () =>
            new Map(
              states
                .filter(onPath(userId, pathId))
                .filter(state => questionIds.includes(state.questionId))
                .filter(
                  state =>
                    revisions.get(state.substantiveRevisionId)?.currentSubstantiveRevisionId ===
                    state.substantiveRevisionId,
                )
                .map(state => [state.questionId, state.card]),
            ),
        ),
      storeStates: stored =>
        Effect.suspend(() => {
          if (stored.some(state => !events.some(event => event.id === state.learningEventId))) {
            return Effect.die(new Error('A review state needs the learning event that rated it'))
          }

          for (const next of stored) {
            states = states.filter(
              state =>
                !onPath(next.userId, next.qualificationPathId)(state) ||
                state.questionId !== next.questionId,
            )
            states.push(next)
          }

          return Effect.void
        }),
      deletePath: (userId, pathId) =>
        Effect.sync(() => {
          const elsewhere = (stored: LearnerOnPath) => !onPath(userId, pathId)(stored)

          events = events.filter(elsewhere)
          states = states.filter(elsewhere)
        }),
    })
  })
