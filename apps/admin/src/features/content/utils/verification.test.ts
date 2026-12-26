import {
  RevisionReference,
  RevisionVerification,
} from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Schema } from 'effect'
import { describe, expect, test } from 'vitest'

import { isVerificationOutdated } from './verification'

const checked = '60000000-0000-7000-8000-000000000001'
const replacement = '60000000-0000-7000-8000-000000000002'

type Citation = { current?: string | null; isCritical?: boolean }

const reference = ({ current = checked, isCritical = true }: Citation = {}) =>
  Schema.decodeSync(RevisionReference)({
    position: 1,
    document: {
      id: '50000000-0000-7000-8000-000000000001',
      abbreviation: 'PB',
      title: 'Prawo budowlane',
    },
    address: 'art:18/ust:1',
    page: null,
    kind: 'direct_basis',
    isCritical,
    currentEdition: current === null ? null : { id: current, label: 'Tekst jednolity' },
    verification: isCritical
      ? { editionId: checked, editionLabel: 'Tekst jednolity', reasoning: 'Sprawdzone.' }
      : null,
  })

const verification = Schema.decodeSync(RevisionVerification)({
  verifiedAt: '2026-01-02T12:00:00.000Z',
  verifierName: 'Anna Nowak',
  expertReasoning: null,
})

describe('the verification of a draft', () => {
  test.each([
    ['its editions are still current', [reference()], false],
    ['a checked edition was replaced', [reference({ current: replacement })], true],
    ['a document has no current edition', [reference({ current: null })], true],
    [
      'only a reference nobody checks moved',
      [reference({ current: null, isCritical: false })],
      false,
    ],
  ])('is judged when %s', (_, references, outdated) => {
    expect(isVerificationOutdated({ verification, references })).toBe(outdated)
  })

  test('is not judged before the draft is verified', () => {
    expect(
      isVerificationOutdated({
        verification: null,
        references: [reference({ current: replacement })],
      }),
    ).toBe(false)
  })
})
