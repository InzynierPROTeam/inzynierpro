import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option } from 'effect'

import type { CheckedFragment, FragmentAddresses } from './ReferenceCheck.js'

export const sameFragmentVersions = (left: FragmentAddresses, right: FragmentAddresses) =>
  Option.getOrNull(left.beforeAddress) === Option.getOrNull(right.beforeAddress) &&
  Option.getOrNull(left.afterAddress) === Option.getOrNull(right.afterAddress)

export const allFragmentsDecided = (
  fragments: ReadonlyArray<FragmentAddresses>,
  decisions: ReadonlyArray<CheckedFragment>,
) =>
  fragments.every(fragment => decisions.some(decision => sameFragmentVersions(fragment, decision)))

export const reasoningOf = (
  fragments: ReadonlyArray<FragmentAddresses>,
  decisions: ReadonlyArray<CheckedFragment>,
) =>
  [
    ...new Set(
      decisions.flatMap(decision =>
        fragments.some(fragment => sameFragmentVersions(fragment, decision))
          ? [decision.reasoning]
          : [],
      ),
    ),
  ].join('\n')

export const addressesOf = (fragments: ReadonlyArray<FragmentAddresses>) => [
  ...new Set(
    fragments.flatMap(fragment => [
      ...Option.toArray(fragment.beforeAddress),
      ...Option.toArray(fragment.afterAddress),
    ]),
  ),
]

export const citedFragments = <Fragment extends FragmentAddresses>(
  fragments: ReadonlyArray<Fragment>,
  addresses: ReadonlyArray<DocumentSectionAddress>,
) => {
  const cited = new Set(addresses)

  return fragments.filter(
    fragment =>
      Option.exists(fragment.beforeAddress, address => cited.has(address)) ||
      Option.exists(fragment.afterAddress, address => cited.has(address)),
  )
}

export const isOutdatedCheck = ({
  hasPublishedOwnFix,
  isCurrent,
  isPublished,
  isAffected,
}: {
  readonly hasPublishedOwnFix: boolean
  readonly isCurrent: boolean
  readonly isPublished: boolean
  readonly isAffected: boolean
}) => !hasPublishedOwnFix && (!isCurrent || (isPublished && !isAffected))

export const coversCitedFragments = (
  saved: ReadonlyArray<FragmentAddresses>,
  current: ReadonlyArray<FragmentAddresses>,
) =>
  current.length > 0 &&
  current.length === saved.length &&
  current.every(fragment => saved.some(stored => sameFragmentVersions(stored, fragment)))
