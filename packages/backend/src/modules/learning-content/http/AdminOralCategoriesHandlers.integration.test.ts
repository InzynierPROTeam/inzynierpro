import { expect } from '@effect/vitest'
import {
  ManagedOralCategoryNotFound,
  OralCategoryAssignmentInvalid,
  OralCategoryHasQuestions,
} from '@inzpro/api-contracts/modules/oral-categories/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { sourcesManagePermission, type UserAccess } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { Layer } from 'effect'
import { Effect } from 'effect'
import { Digest } from 'effect/crypto'
import { otherExamConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { connectMcpClient, mcpSession } from '~backend/testing/McpClients.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as Editors from '../testing/Editors.js'
import { categoryWithDrafts } from '../testing/OralCategoryDrafts.js'

const managing: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const firstPathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

integration('the oral categories', shared => {
  shared.layer(Layer.merge(Editors.editingRuntime, Digest.layerWebCrypto))(it => {
    it.effect('appends a document root in scope and reuses it on a second call', () =>
      Effect.gen(function* () {
        const editor = yield* Editors.editor
        const { pathId, documentId } = yield* Editors.pathWithDocument
        const otherPathId = yield* pathOf(otherExamConfiguration)
        yield* SourceFixtures.attachPathDocument(otherPathId, documentId)
        const { accessToken } = yield* connectMcpClient(editor)
        const session = yield* mcpSession(editor.baseUrl, accessToken)
        const { client } = yield* staffVisitor(managing)
        const api = client.AdminOralCategories
        const before = yield* api.GetManagedOralCategories()

        const expectedPaths = [pathId, otherPathId].toSorted().map(id => ({
          pathId: id,
          position:
            Math.max(
              0,
              ...before.categories.flatMap(c =>
                c.paths.filter(p => p.pathId === id).map(p => p.position),
              ),
            ) + 1,
        }))

        const create = (name: string) =>
          session.callTool('create_document_category', { documentId, name })

        const first = yield* create('Prawo')
        const again = yield* create('Inna nazwa')

        const roots = (yield* api.GetManagedOralCategories()).categories.filter(
          c => c.documentId === documentId,
        )

        expect(roots).toMatchObject([
          {
            name: 'Prawo',
            kind: 'document',
            paths: expectedPaths,
          },
        ])
        expect(first.result).toMatchObject({ structuredContent: { id: roots[0]?.id } })
        expect(again.result).toEqual(first.result)
      }),
    )
    it.effect(
      'approves a proposed topic on the selected paths and a child under that topic only once',
      () =>
        Effect.gen(function* () {
          const editor = yield* Editors.editor
          const { accessToken } = yield* connectMcpClient(editor)
          const session = yield* mcpSession(editor.baseUrl, accessToken)
          const { client } = yield* staffVisitor(managing)
          const { pathId } = yield* Editors.pathWithDocument

          const proposed = yield* session.callTool('propose_topic_category', {
            name: 'Fundamenty',
            description: 'Posadowienie',
            pathIds: [firstPathId],
          })

          const receipt = Schema.decodeUnknownEffect(
            Schema.Struct({ structuredContent: Schema.Struct({ workItemId: WorkItemId }) }),
          )

          const {
            structuredContent: { workItemId: id },
          } = yield* receipt(proposed.result)

          const params = { id }
          const pending = yield* client.Candidates.GetCategoryReview({ params })
          expect(pending).toMatchObject({ roots: [{ name: 'Fundamenty', pathIds: [firstPathId] }] })

          const payload = {
            roots: [
              { id, name: 'Fundamenty', targetId: null, documentId: null, pathIds: [pathId] },
            ],
            children: [],
          }

          expect(
            yield* Effect.flip(editor.client.Candidates.ApproveCategoryReview({ params, payload })),
          ).toEqual(new StaffPermissionRequired())
          const result = yield* client.Candidates.ApproveCategoryReview({ params, payload })
          expect((yield* client.Candidates.GetCategoryReview({ params }))?.mappings).toEqual(result)
          const categoryId = result.categories[id]!

          const read = () =>
            client.AdminOralCategories.GetManagedOralCategories().pipe(
              Effect.map(data => data.categories.find(c => c.id === categoryId)),
            )

          expect(yield* read()).toMatchObject({
            description: 'Posadowienie',
            paths: [{ pathId }],
            children: [],
          })
          expect(
            yield* Effect.flip(client.Candidates.ApproveCategoryReview({ params, payload })),
          ).toEqual(new OralCategoryAssignmentInvalid())

          const child = yield* session.callTool('propose_subcategory', {
            categoryId,
            name: 'Pale',
            description: 'Pale wiercone',
          })

          const {
            structuredContent: { workItemId: childId },
          } = yield* receipt(child.result)

          expect((yield* read())?.children).toEqual([])
          yield* client.Candidates.ApproveCategoryReview({
            params: { id: childId },
            payload: { roots: [], children: [{ id: childId, name: 'Pale', targetId: null }] },
          })
          const children = (yield* read())?.children
          expect(children).toMatchObject([{ name: 'Pale', questionCount: 0 }])
          const subcategoryId = children![0]!.id

          const third = yield* session.callTool('propose_subcategory', {
            categoryId: subcategoryId,
            name: 'Nested',
            description: null,
          })

          expect(third.result).toMatchObject({ isError: true })

          const question = {
            ...Editors.oralContent('Jakie pale?'),
            categoryId,
            subcategoryId,
            pathIds: [pathId],
          }

          yield* editor.client.OralDrafts.CreateOralQuestion({ payload: question })
          expect((yield* read())?.children).toMatchObject([{ name: 'Pale', questionCount: 1 }])

          const other = yield* client.AdminOralCategories.CreateOralCategory({
            payload: { name: 'Inne', description: null },
          })

          const refused = yield* Effect.flip(
            editor.client.OralDrafts.CreateOralQuestion({
              payload: { ...question, categoryId: other.id, pathIds: [] },
            }),
          )

          expect(refused._tag).toBe('OralCategoryNotFound')
        }),
    )
    it.effect('are managed only with the sources permission', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor

        const refused = yield* Effect.flip(client.AdminOralCategories.GetManagedOralCategories())

        expect(refused).toEqual(new StaffPermissionRequired())
      }),
    )

    it.effect('are created, described, assigned to a path, ordered and deleted', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const api = client.AdminOralCategories

        const read = (categoryId: string) =>
          api
            .GetManagedOralCategories()
            .pipe(
              Effect.map(({ categories }) =>
                categories.find(category => category.id === categoryId),
              ),
            )

        const { id } = yield* api.CreateOralCategory({
          payload: { name: 'Geodezja', description: null },
        })

        const params = { categoryId: id }

        yield* api.EditOralCategory({
          params,
          payload: { name: 'Geodezja i kartografia', description: 'Pomiary.' },
        })
        yield* api.SetOralCategoryPaths({ params, payload: { pathIds: [firstPathId] } })

        const assigned = yield* read(id)

        expect(assigned).toMatchObject({
          name: 'Geodezja i kartografia',
          description: 'Pomiary.',
          kind: 'topic',
          documentId: null,
          children: [],
          questionCount: 0,
          paths: [{ pathId: firstPathId }],
        })

        const partialOrder = yield* Effect.flip(
          api.ReorderPathOralCategories({
            params: { pathId: firstPathId },
            payload: {
              categoryIds: [OralQuestionCategoryId.make('0198a000-0000-7000-8000-0000000000ff')],
            },
          }),
        )

        expect(partialOrder).toEqual(new OralCategoryAssignmentInvalid())

        yield* api.DeleteOralCategory({ params })

        expect(yield* read(id)).toBeUndefined()
        expect(yield* Effect.flip(api.DeleteOralCategory({ params }))).toEqual(
          new ManagedOralCategoryNotFound(),
        )
      }),
    )

    it.effect('cannot be deleted while they hold questions', () =>
      Effect.gen(function* () {
        const { categoryId } = yield* categoryWithDrafts(['Pytanie'])
        const { client } = yield* staffVisitor(managing)

        const refused = yield* Effect.flip(
          client.AdminOralCategories.DeleteOralCategory({ params: { categoryId } }),
        )

        expect(refused).toEqual(new OralCategoryHasQuestions())
      }),
    )
  })
})
