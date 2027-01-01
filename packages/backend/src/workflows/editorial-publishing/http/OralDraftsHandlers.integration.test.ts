import { expect } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  RecalledQuestionPosition,
  RecalledQuestionSetId,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'
import { anonymousClient, signedInVisitor } from '~backend/testing/TestVisitor.js'

const missing = '0190a000-0000-7000-8000-000000000001'

const params = {
  questionId: OralQuestionId.make(missing),
  revisionId: OralRevisionId.make(missing),
}

const publication = { version: QuestionDraftVersion.make(1), changeKind: null }

const question = {
  ...Editors.oralContent('Pytanie'),
  categoryId: OralQuestionCategoryId.make(missing),
}

const recall = {
  itemId: WorkItemId.make(missing),
  sourceId: RecalledQuestionSetId.make(missing),
  position: RecalledQuestionPosition.make(1),
}

const tagOf = <A, E extends { readonly _tag: string }, R>(operation: Effect.Effect<A, E, R>) =>
  Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

type Client = Effect.Success<typeof signedInVisitor>['client']

const refusals = ({ OralDrafts }: Client) =>
  Effect.all([
    tagOf(OralDrafts.CreateOralQuestion({ payload: question })),
    tagOf(OralDrafts.OpenOralDraft({ params, query: {} })),
    tagOf(OralDrafts.PublishOralDraft({ params, payload: publication })),
    tagOf(OralDrafts.DiscardOralDraft({ params, query: { version: publication.version } })),
  ])

integration('the oral draft endpoints', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuse a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const tags = yield* refusals(yield* anonymousClient)

        expect(new Set(tags)).toEqual(new Set(['Unauthenticated']))
      }),
    )

    it.effect('refuse someone who may not edit content', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor
        const tags = yield* refusals(client)

        expect(new Set(tags)).toEqual(new Set(['StaffPermissionRequired']))
      }),
    )

    it.effect('report what does not exist, and publishing to an editor who may not', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor({
          role: staffRole,
          permissions: [contentEditPermission],
        })

        expect(yield* refusals(client)).toEqual([
          'OralCategoryNotFound',
          'OralQuestionNotFound',
          'StaffPermissionRequired',
          'OralQuestionNotFound',
        ])
      }),
    )

    it.effect('refuse work on an item to someone who may not handle work', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor

        expect(
          yield* tagOf(client.OralDrafts.CreateOralQuestion({ payload: { ...question, recall } })),
        ).toBe('StaffPermissionRequired')
        expect(
          yield* tagOf(
            client.OralDrafts.OpenOralDraft({
              params,
              query: { workItemId: recall.itemId },
            }),
          ),
        ).toBe('StaffPermissionRequired')
      }),
    )

    it.effect('report a question that does not exist, also one to publish', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor

        expect(
          yield* tagOf(client.OralDrafts.PublishOralDraft({ params, payload: publication })),
        ).toBe('OralQuestionNotFound')
      }),
    )
  })
})
