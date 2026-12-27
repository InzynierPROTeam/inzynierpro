import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

import { CatalogueCode } from './catalogue.js'

export const QualificationScopeId = Uuid.pipe(Schema.brand('QualificationScopeId'))

export type QualificationScopeId = typeof QualificationScopeId.Type

export const unrestrictedQualificationScopeCode = 'bez-ograniczen'
export const restrictedQualificationScopeCode = 'w-ograniczonym-zakresie'

export const qualificationScopeCodes = [
  unrestrictedQualificationScopeCode,
  restrictedQualificationScopeCode,
] as const

export const QualificationScopeCode = CatalogueCode

export type QualificationScopeCode = typeof QualificationScopeCode.Type
