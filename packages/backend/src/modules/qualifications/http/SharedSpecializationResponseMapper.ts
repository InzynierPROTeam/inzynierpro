import type { Specialization as SpecializationResponse } from '@inzpro/api-contracts/modules/qualification-paths/responses'
import { Option } from 'effect'

import type { Specialization } from '../domain/QualificationPath.js'

export const toResponse = (specialization: Specialization): SpecializationResponse => ({
  ...specialization,
  description: Option.getOrNull(specialization.description),
})
