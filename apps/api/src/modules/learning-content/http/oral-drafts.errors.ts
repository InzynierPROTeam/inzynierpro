import { QuestionPathUnavailable } from '@inzpro/api-contracts/modules/learning-content/errors'
import {
  OralCategoryNotFound,
  OralDraftConflict,
  OralDraftContentInvalid,
  OralDraftNotVerified,
  OralDraftVerificationMismatch,
  OralQuestionNotFound,
  OralRevisionNotWithdrawable,
  OralStructureInvalid,
} from '@inzpro/api-contracts/modules/oral-content/errors'
import { Effect } from 'effect'

export const oralQuestionNotFound = Effect.fail(
  new OralQuestionNotFound({
    type: 'oral_question_not_found',
    message: 'This oral question does not exist.',
  }),
)

export const oralCategoryNotFound = Effect.fail(
  new OralCategoryNotFound({
    type: 'oral_category_not_found',
    message: 'The selected oral category does not exist.',
  }),
)

export const oralDraftConflict = Effect.fail(
  new OralDraftConflict({
    type: 'oral_draft_conflict',
    message: 'This draft was changed or removed in the meantime.',
  }),
)

export const oralDraftNotVerified = Effect.fail(
  new OralDraftNotVerified({
    type: 'oral_draft_not_verified',
    message: 'Verify this draft before publishing it.',
  }),
)

export const oralRevisionNotWithdrawable = Effect.fail(
  new OralRevisionNotWithdrawable({
    type: 'oral_revision_not_withdrawable',
    message: 'Only a published revision that is still available can be withdrawn.',
  }),
)

export const oralStructureInvalid = Effect.fail(
  new OralStructureInvalid({
    type: 'oral_structure_invalid',
    message: 'The selected order, chamber or source is invalid, or the link already exists.',
  }),
)

export const oralQuestionPathUnavailable = Effect.fail(
  new QuestionPathUnavailable({
    type: 'question_path_unavailable',
    message: 'A selected path does not include this oral category.',
  }),
)

export const oralDraftContentInvalid = Effect.fail(
  new OralDraftContentInvalid({
    type: 'oral_draft_content_invalid',
    message: 'The question and answer must contain valid rich content.',
  }),
)

export const oralDraftVerificationMismatch = Effect.fail(
  new OralDraftVerificationMismatch({
    type: 'oral_draft_verification_mismatch',
    message: 'Check every essential reference, or use expert judgement when there is none.',
  }),
)
