import { describe, expect, it } from '@effect/vitest'
import { Specialization as SpecializationResponse } from '@inzpro/api-contracts/modules/qualification-paths/responses'
import {
  SpecializationId,
  structuralSpecializationCode,
} from '@inzpro/domain/modules/qualification-paths/specialization'
import { Option, Schema } from 'effect'

import type { Specialization } from '../domain/QualificationPath.js'
import * as SharedSpecializationResponseMapper from './SharedSpecializationResponseMapper.js'

const specialization: Omit<Specialization, 'description'> = {
  id: SpecializationId.make('0190a000-0000-7000-8000-000000000001'),
  code: structuralSpecializationCode,
  name: 'Name',
}

describe('SharedSpecializationResponseMapper', () => {
  it.each([
    [Option.some('Description'), 'Description'],
    [Option.none<string>(), null],
  ])('sends the description %o as the contract expects it', (description, expected) => {
    const response = SharedSpecializationResponseMapper.toResponse({
      ...specialization,
      description,
    })

    expect(response).toEqual({ ...specialization, description: expected })
    expect(Schema.is(SpecializationResponse)(response)).toBe(true)
  })
})
