import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Schema } from 'effect'
import {
  ConflictAnnotations,
  contractError,
  NotFoundAnnotations,
  UnprocessableEntityAnnotations,
} from '~api-contracts/utils/api-error.js'

export class OralCategoryNotFound extends Schema.TaggedError<
  OralCategoryNotFound,
  { readonly brand: unique symbol }
>()(
  'OralCategoryNotFound',
  contractError('oral_category_not_found', 'The oral category was not found on this path.'),
  NotFoundAnnotations(),
) {}

export class DistrictChamberNotChosen extends Schema.TaggedError<
  DistrictChamberNotChosen,
  { readonly brand: unique symbol }
>()(
  'DistrictChamberNotChosen',
  contractError(
    'district_chamber_not_chosen',
    'Choose a district chamber on this path to study questions reported in your chamber.',
  ),
  ConflictAnnotations(),
) {}

export class OralSessionAlreadyStarted extends Schema.TaggedError<
  OralSessionAlreadyStarted,
  { readonly brand: unique symbol }
>()(
  'OralSessionAlreadyStarted',
  {
    ...contractError(
      'oral_session_already_started',
      'This oral category already has an unfinished session. Continue it instead.',
    ),
    sessionId: OralStudySessionId,
    currentPosition: SessionQuestionPosition,
  },
  ConflictAnnotations(),
) {}

export class InvalidOralSelfAssessment extends Schema.TaggedError<
  InvalidOralSelfAssessment,
  { readonly brand: unique symbol }
>()(
  'InvalidOralSelfAssessment',
  contractError(
    'invalid_oral_self_assessment',
    'The self-assessment does not refer to the revision this session shows.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class OralSelfAssessmentAlreadySubmitted extends Schema.TaggedError<
  OralSelfAssessmentAlreadySubmitted,
  { readonly brand: unique symbol }
>()(
  'OralSelfAssessmentAlreadySubmitted',
  contractError(
    'oral_self_assessment_already_submitted',
    'This question already has a self-assessment in this session.',
  ),
  ConflictAnnotations(),
) {}

export class OralQuizUnavailable extends Schema.TaggedError<
  OralQuizUnavailable,
  { readonly brand: unique symbol }
>()(
  'OralQuizUnavailable',
  contractError(
    'oral_quiz_unavailable',
    'This oral session has no knowledge checks to offer in the supported formats.',
  ),
  ConflictAnnotations(),
) {}

export class OralQuizFormatUnsupported extends Schema.TaggedError<
  OralQuizFormatUnsupported,
  { readonly brand: unique symbol }
>()(
  'OralQuizFormatUnsupported',
  contractError(
    'oral_quiz_format_unsupported',
    'This quiz contains a check format the client does not support. Update the app.',
  ),
  UnprocessableEntityAnnotations(),
) {}

export class OralQuizCheckNotFound extends Schema.TaggedError<
  OralQuizCheckNotFound,
  { readonly brand: unique symbol }
>()(
  'OralQuizCheckNotFound',
  contractError('oral_quiz_check_not_found', 'The quiz check was not found.'),
  NotFoundAnnotations(),
) {}

export class InvalidOralQuizSelection extends Schema.TaggedError<
  InvalidOralQuizSelection,
  { readonly brand: unique symbol }
>()(
  'InvalidOralQuizSelection',
  contractError('invalid_oral_quiz_selection', 'The selected options do not fit this quiz check.'),
  UnprocessableEntityAnnotations(),
) {}

export class OralQuizCheckWithdrawn extends Schema.TaggedError<
  OralQuizCheckWithdrawn,
  { readonly brand: unique symbol }
>()(
  'OralQuizCheckWithdrawn',
  contractError(
    'oral_quiz_check_withdrawn',
    'This quiz check was withdrawn and cannot be answered.',
  ),
  ConflictAnnotations(),
) {}

export class OralQuizCheckAlreadyAnswered extends Schema.TaggedError<
  OralQuizCheckAlreadyAnswered,
  { readonly brand: unique symbol }
>()(
  'OralQuizCheckAlreadyAnswered',
  contractError('oral_quiz_check_already_answered', 'This quiz check already has a final answer.'),
  ConflictAnnotations(),
) {}
