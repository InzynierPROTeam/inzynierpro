import { Exit, Schema } from 'effect'
import { describe, expect, it } from 'vitest'

import { OnboardingSearch } from './validation'

const specializationId = '60000000-0000-7000-8000-000000000001'

describe('onboarding search', () => {
  const decode = Schema.decodeUnknownExit(OnboardingSearch)

  it('accepts a complete draft taken from the URL', () => {
    const draft = {
      specjalnosc: specializationId,
      rodzaj: '70000000-0000-7000-8000-000000000001',
      zakres: '80000000-0000-7000-8000-000000000001',
      krok: 5,
      egzamin: 'both',
      sesja: '90000000-0000-7000-8000-000000000001',
    }

    expect(decode(draft)).toEqual(Exit.succeed(draft))
  })

  it.each([0, 6, 2.5])('rejects step %s outside the five wizard steps', krok =>
    expect(Exit.isFailure(decode({ krok }))).toBe(true),
  )

  it('rejects an exam part that is not offered', () =>
    expect(Exit.isFailure(decode({ egzamin: 'practical' }))).toBe(true))
})
