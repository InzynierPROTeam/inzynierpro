import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { Option } from 'effect'

import { idOf, itemIdOf } from '../testing/WorkItemSamples.js'
import * as ReferenceCheckPolicy from './ReferenceCheckPolicy.js'

const address = (value: string) => DocumentSectionAddress.make(value)

const fragment = (before: string | null, after: string | null) => ({
  beforeAddress: Option.map(Option.fromNullOr(before), address),
  afterAddress: Option.map(Option.fromNullOr(after), address),
})

const changed = fragment('art:1', 'art:2')
const removed = fragment('art:3', null)

const decided = {
  ...changed,
  id: idOf(1),
  itemId: itemIdOf(1),
  reasoning: VerificationReasoning.make('Bez wpływu.'),
}

describe('ReferenceCheckPolicy', () => {
  it('tells fragments apart by both of their versions', () => {
    expect(ReferenceCheckPolicy.sameFragmentVersions(changed, fragment('art:1', 'art:2'))).toBe(
      true,
    )
    expect(ReferenceCheckPolicy.sameFragmentVersions(changed, fragment('art:1', 'art:9'))).toBe(
      false,
    )
    expect(ReferenceCheckPolicy.sameFragmentVersions(changed, fragment(null, 'art:2'))).toBe(false)
  })

  it('counts fragments decided only when each has a decision', () => {
    expect(ReferenceCheckPolicy.allFragmentsDecided([changed], [decided])).toBe(true)
    expect(ReferenceCheckPolicy.allFragmentsDecided([changed, removed], [decided])).toBe(false)
  })

  it('lists each address once', () => {
    expect(
      ReferenceCheckPolicy.addressesOf([changed, fragment('art:2', 'art:1'), removed]),
    ).toEqual(['art:1', 'art:2', 'art:3'])
  })

  it('keeps the fragments that hold a cited address on either side', () => {
    expect(ReferenceCheckPolicy.citedFragments([changed, removed], [address('art:2')])).toEqual([
      changed,
    ])
    expect(ReferenceCheckPolicy.citedFragments([changed, removed], [address('art:3')])).toEqual([
      removed,
    ])
  })

  it.each([
    [{ hasPublishedOwnFix: true, isCurrent: false, isPublished: true, isAffected: false }, false],
    [{ hasPublishedOwnFix: false, isCurrent: false, isPublished: false, isAffected: true }, true],
    [{ hasPublishedOwnFix: false, isCurrent: true, isPublished: true, isAffected: false }, true],
    [{ hasPublishedOwnFix: false, isCurrent: true, isPublished: false, isAffected: false }, false],
    [{ hasPublishedOwnFix: false, isCurrent: true, isPublished: true, isAffected: true }, false],
  ])('judges %o outdated: %s', (check, outdated) => {
    expect(ReferenceCheckPolicy.isOutdatedCheck(check)).toBe(outdated)
  })

  it('covers the cited fragments only when the saved ones are the same', () => {
    expect(ReferenceCheckPolicy.coversCitedFragments([changed, removed], [removed, changed])).toBe(
      true,
    )
    expect(ReferenceCheckPolicy.coversCitedFragments([changed], [removed])).toBe(false)
    expect(ReferenceCheckPolicy.coversCitedFragments([changed, removed], [changed])).toBe(false)
    expect(ReferenceCheckPolicy.coversCitedFragments([], [])).toBe(false)
  })
})
