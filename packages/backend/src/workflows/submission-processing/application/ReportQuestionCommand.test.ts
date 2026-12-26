import { describe, expect, it } from '@effect/vitest'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { WorkIntake } from '~backend/modules/editorial-work/public.js'
import { idOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import {
  EditorialQuestions,
  PublishedQuestionRevisions,
} from '~backend/modules/learning-content/public.js'
import { PathPermissionDenied, PreparationAccess } from '~backend/modules/preparation/public.js'
import { SubmissionIntake } from '~backend/modules/submissions/public.js'
import {
  learnerPath,
  pathId,
  questionReport,
  userId,
} from '~backend/modules/submissions/testing/SubmissionSamples.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ReportQuestionCommand from './ReportQuestionCommand.js'

const preview = {
  revisionId: questionReport.target.revisionId,
  questionId: idOf(60),
  type: 'written_question' as const,
  questionText: 'Pytanie',
  current: true,
  oralBody: Option.none(),
  solution: paragraphs('Wyjaśnienie.'),
  answers: [],
}

type Options = {
  readonly kind?: 'wrong_answer' | 'other'
  readonly published?: boolean
  readonly known?: boolean
  readonly hasAccess?: boolean
  readonly target?: typeof questionReport.target
}

const report = ({
  kind = 'wrong_answer',
  published = true,
  known = true,
  hasAccess = true,
  target = questionReport.target,
}: Options = {}) => {
  const { entries, note, transaction } = makeJournal()

  const effect = ReportQuestionCommand.execute({
    userId,
    pathId,
    report: {
      target,
      kind,
      comment: Option.none(),
      location: 'written_session',
      locationId: Option.none(),
      clientVersion: ClientVersion.make('test'),
    },
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        transaction,
        Layer.mock(PublishedQuestionRevisions)({
          isPublishedOnPath: () => Effect.succeed(published),
        }),
        Layer.mock(EditorialQuestions)({
          previews: () => Effect.succeed(known ? [preview] : []),
        }),
        Layer.mock(UserLocks)({ lockUser: () => note('lock user') }),
        Layer.mock(PreparationAccess)({
          require: (_userId, _pathId, access) =>
            note(`require ${access?.part ?? 'any'} access`).pipe(
              Effect.andThen(
                hasAccess ? Effect.succeed(learnerPath) : Effect.fail(new PathPermissionDenied()),
              ),
            ),
        }),
        Layer.mock(WorkIntake)({
          lockQuestionIssue: () => note('lock issue').pipe(Effect.as({ isInReview: false })),
          attachQuestionReport: () => note('attach'),
        }),
        Layer.mock(SubmissionIntake)({
          receiveQuestionReport: () =>
            note('receive').pipe(
              Effect.as({ report: questionReport, questionText: Option.none() }),
            ),
        }),
      ),
    ),
    Effect.mapError(({ _tag }) => _tag),
  )

  return { entries, effect }
}

describe('ReportQuestionCommand', () => {
  it.effect('checks access under the user lock and joins the report to its question', () =>
    Effect.gen(function* () {
      const { entries, effect } = report()

      yield* effect

      expect(entries).toEqual([
        'begin',
        'lock user',
        'require written access',
        'lock issue',
        'receive',
        'attach',
        'commit',
      ])
    }),
  )

  it.effect('asks for the exam part of the reported question', () =>
    Effect.gen(function* () {
      const { entries, effect } = report({
        target: { kind: 'oral_question', revisionId: OralRevisionId.make(idOf(61)) },
      })

      yield* effect

      expect(entries).toContain('require oral access')
    }),
  )

  it.effect('stores nothing for someone who lost access to the path', () =>
    Effect.gen(function* () {
      const { entries, effect } = report({ hasAccess: false })

      expect(yield* Effect.flip(effect)).toBe('PathPermissionDenied')
      expect(entries).toEqual(['begin', 'lock user', 'require written access', 'rollback'])
    }),
  )

  it.effect('refuses a report without its comment before reading anything', () =>
    Effect.gen(function* () {
      const { entries, effect } = report({ kind: 'other' })

      expect(yield* Effect.flip(effect)).toBe('QuestionReportCommentRequired')
      expect(entries).toEqual([])
    }),
  )

  it.effect('refuses a report about a question that is not on the path', () =>
    Effect.gen(function* () {
      for (const options of [{ published: false }, { known: false }]) {
        const { entries, effect } = report(options)

        expect(yield* Effect.flip(effect)).toBe('QuestionReportTargetNotFound')
        expect(entries).toEqual(['begin', 'lock user', 'require written access', 'rollback'])
      }
    }),
  )

  it.effect('tells someone without access nothing about the question', () =>
    Effect.gen(function* () {
      const { effect } = report({ hasAccess: false, published: false })

      expect(yield* Effect.flip(effect)).toBe('PathPermissionDenied')
    }),
  )
})
