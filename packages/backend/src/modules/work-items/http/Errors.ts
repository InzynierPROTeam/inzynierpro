import {
  EliBuildNotFound,
  ReferenceDocumentNotFound,
  SourceConflict,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { Effect } from 'effect'

export const workConflict = Effect.fail(new WorkConflict())

export const referenceDocumentNotFound = Effect.fail(new ReferenceDocumentNotFound())

export const sourceConflict = Effect.fail(new SourceConflict())

export const eliBuildNotFound = Effect.fail(new EliBuildNotFound())
