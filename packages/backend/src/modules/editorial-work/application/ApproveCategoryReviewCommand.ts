import type { Uuid } from '@inzpro/domain/common/id'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionCategoryId,
  type OralSubcategoryId,
  documentOralCategory,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { createOralCategoryOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { workStatusDone } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { OralCategoryTree } from '~backend/modules/learning-content/public.js'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { CategoryReviewPayload } from '../domain/CategoryReview.js'
import { WorkItemCommand } from '../domain/WorkItemDecider.js'
import { WorkChangeRefused } from '../domain/WorkItemErrors.js'
import { isActiveWork } from '../domain/WorkItemKinds.js'
import { CandidateReader } from './ports/CandidateReader.js'
import { CandidateRepository } from './ports/CandidateRepository.js'
import { WorkItems } from './WorkItems.js'

const invalid = () => new WorkChangeRefused({ reason: 'target_not_accepted' })

type Input = {
  readonly actorId: UserId
  readonly id: Uuid
  readonly payload: CategoryReviewPayload
}

export const execute = Effect.fn('EditorialWork.ApproveCategoryReviewCommand.execute')(function* ({
  actorId,
  id,
  payload,
}: Input) {
  const candidateRepository = yield* CandidateRepository
  const oralCategoryTree = yield* OralCategoryTree

  const approve = Effect.gen(function* () {
    yield* candidateRepository.lockReview(id)
    const found = yield* (yield* CandidateReader).categoryReview(id)

    if (Option.isNone(found)) {
      return yield* invalid()
    }

    const { review, workItemId, description } = found.value

    if (
      Option.isSome(review.mappings) ||
      review.roots.length !== payload.roots.length ||
      review.children.length !== payload.children.length ||
      (!payload.roots.length && !payload.children.length)
    ) {
      return yield* invalid()
    }

    const paths = new Set((yield* (yield* QualificationDirectory).paths).map(path => path.id))
    const existing = yield* oralCategoryTree.categories
    const categories: Record<Uuid, OralQuestionCategoryId> = {}
    const subcategories: Record<Uuid, OralSubcategoryId> = {}
    const topics = new Map<string, OralQuestionCategoryId>()
    const children = new Map<string, OralSubcategoryId>()

    for (const root of payload.roots) {
      const source = review.roots.find(row => row.id === root.id)

      if (!source || categories[root.id] || !root.pathIds.every(path => paths.has(path))) {
        return yield* invalid()
      }

      let categoryId = Option.getOrUndefined(root.targetId)

      if (categoryId) {
        const target = existing.find(row => row.id === categoryId)

        if (
          !target ||
          target.kind !== source.kind ||
          (Option.isSome(source.documentId) &&
            source.documentId.value !== Option.getOrNull(target.documentId))
        ) {
          return yield* invalid()
        }
      } else if (source.kind === documentOralCategory) {
        const documentId = Option.getOrUndefined(
          Option.orElse(source.documentId, () => root.documentId),
        )

        if (!documentId) {
          return yield* invalid()
        }

        categoryId = (yield* oralCategoryTree.documentRoot(documentId, root.name)).id
      } else {
        categoryId =
          topics.get(root.name) ??
          (yield* oralCategoryTree.topic({
            name: root.name,
            description: Option.filter(description, value => value.length > 0),
          })).id
        topics.set(root.name, categoryId)
      }

      if (source.kind !== documentOralCategory) {
        yield* oralCategoryTree.assign(categoryId, root.pathIds)
      }

      categories[root.id] = categoryId
    }

    for (const child of payload.children) {
      const source = review.children.find(row => row.id === child.id)

      if (!source || subcategories[child.id]) {
        return yield* invalid()
      }

      const parent = Option.isSome(workItemId)
        ? OralQuestionCategoryId.make(source.categoryId)
        : categories[source.categoryId]

      if (!parent) {
        return yield* invalid()
      }

      if (Option.isSome(child.targetId)) {
        const targetId = child.targetId.value

        if (!existing.find(row => row.id === parent)?.children.some(row => row.id === targetId)) {
          return yield* invalid()
        }

        subcategories[child.id] = targetId
      } else {
        const key = parent + '/' + child.name
        const childId = children.get(key) ?? (yield* oralCategoryTree.child(parent, child.name)).id
        children.set(key, childId)
        subcategories[child.id] = childId
      }
    }

    if (Option.isSome(workItemId)) {
      const workItems = yield* WorkItems
      const item = yield* workItems.lock(workItemId.value)

      if (!isActiveWork(item.status)) {
        return yield* invalid()
      }

      yield* workItems.apply(
        Option.some(actorId),
        item,
        WorkItemCommand.ChangeStatus({
          status: workStatusDone,
          reply: Option.none(),
          overrides: [],
        }),
      )
    }

    const mappings = { categories, subcategories }
    yield* candidateRepository.approve(id, actorId, mappings)
    const resourceId = Object.values(categories)[0] ?? review.children[0]?.categoryId

    if (!resourceId) {
      return yield* invalid()
    }

    return { mappings, resourceId: OralQuestionCategoryId.make(resourceId) }
  })

  return yield* (yield* Transaction)
    .run(
      (yield* StaffChanges).perform(
        actorId,
        sourcesManagePermission,
        approve,
        ({ resourceId }) => ({ operation: createOralCategoryOperation, resourceId }),
      ),
    )
    .pipe(Effect.map(result => result.mappings))
})
