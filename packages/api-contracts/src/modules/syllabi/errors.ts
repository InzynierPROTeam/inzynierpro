import { SyllabusRefusal } from '@inzpro/domain/modules/learning-content/syllabus'
import { Schema } from 'effect'
import {
  ConflictAnnotations,
  NotFoundAnnotations,
  ServiceUnavailableAnnotations,
  UnprocessableEntityAnnotations,
  contractError,
} from '~api-contracts/utils/api-error.js'

export class SyllabusNotFound extends Schema.TaggedError<
  SyllabusNotFound,
  { readonly brand: unique symbol }
>()(
  'SyllabusNotFound',
  contractError('syllabus_not_found', 'The requested syllabus was not found.'),
  NotFoundAnnotations(),
) {}

export class SyllabusConflict extends Schema.TaggedError<
  SyllabusConflict,
  { readonly brand: unique symbol }
>()(
  'SyllabusConflict',
  contractError('syllabus_conflict', 'This syllabus already exists.'),
  ConflictAnnotations(),
) {}

export class SyllabusRefused extends Schema.TaggedError<
  SyllabusRefused,
  { readonly brand: unique symbol }
>()(
  'SyllabusRefused',
  {
    ...contractError('syllabus_refused', 'The syllabus refers to something that does not exist.'),
    reason: SyllabusRefusal,
  },
  UnprocessableEntityAnnotations(),
) {}

export class CitationUnavailable extends Schema.TaggedError<
  CitationUnavailable,
  { readonly brand: unique symbol }
>()(
  'CitationUnavailable',
  contractError('citation_unavailable', 'ELI could not answer for this citation.'),
  ServiceUnavailableAnnotations(),
) {}
