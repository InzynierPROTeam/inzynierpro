import type { Uuid } from '@inzpro/domain/common/id'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Option } from 'effect'
import type {
  EditionPair,
  FragmentVersionPair,
} from '~backend/modules/learning-content/domain/EditionImpactModel.js'

export type AffectedQuestion = {
  readonly questionKind: QuestionContentRevisionKind
  readonly questionId: Uuid
  readonly revisionId: Uuid
}

export type ReferenceCheck = EditionPair &
  AffectedQuestion & {
    readonly itemId: WorkItemId
    readonly fragments: ReadonlyArray<FragmentVersionPair>
  }

export type CheckedFragment = FragmentVersionPair & {
  readonly id: Uuid
  readonly itemId: WorkItemId
  readonly reasoning: typeof VerificationReasoning.Type
}

export const sameFragmentVersions = (left: FragmentVersionPair, right: FragmentVersionPair) =>
  Option.getOrNull(left.beforeAddress) === Option.getOrNull(right.beforeAddress) &&
  Option.getOrNull(left.afterAddress) === Option.getOrNull(right.afterAddress)

export const allFragmentsDecided = (
  fragments: ReadonlyArray<FragmentVersionPair>,
  decisions: ReadonlyArray<CheckedFragment>,
) =>
  fragments.every(fragment => decisions.some(decision => sameFragmentVersions(fragment, decision)))
