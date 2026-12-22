import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option } from 'effect'

import { compareEliSections } from './eli-build.rules.js'
import type { DocumentSection } from './reference-document.model.js'
import type { EditionRelocation } from './source.model.js'

export const compareEditionFragments = (
  fromEditionId: DocumentEditionId,
  previous: ReadonlyArray<DocumentSection>,
  next: ReadonlyArray<DocumentSection>,
  forward: ReadonlyArray<EditionRelocation>,
  backward: ReadonlyArray<EditionRelocation>,
) => {
  const comparison = compareEliSections(fromEditionId, previous, next)

  const relocations = [
    ...forward,
    ...backward.map(({ fromAddress, toAddress, reason }) => ({
      fromAddress: toAddress,
      toAddress: fromAddress,
      reason,
    })),
  ]

  const previousAddresses = new Set(previous.map(unit => unit.address))
  const nextAddresses = new Set(next.map(unit => unit.address))
  const movedFrom = new Set<DocumentSectionAddress>()
  const movedTo = new Set<DocumentSectionAddress>()

  const moved = relocations.flatMap(({ fromAddress, toAddress }) => {
    if (
      movedFrom.has(fromAddress) ||
      !previousAddresses.has(fromAddress) ||
      !nextAddresses.has(toAddress)
    ) {
      return []
    }

    movedFrom.add(fromAddress)
    movedTo.add(toAddress)

    return [{ beforeAddress: Option.some(fromAddress), afterAddress: Option.some(toAddress) }]
  })

  return [
    ...moved,
    ...comparison.changed
      .filter(address => !movedFrom.has(address))
      .map(address => ({
        beforeAddress: Option.some(address),
        afterAddress: Option.some(address),
      })),
    ...comparison.added
      .filter(address => !movedTo.has(address))
      .map(address => ({
        beforeAddress: Option.none(),
        afterAddress: Option.some(address),
      })),
    ...comparison.removed
      .filter(address => !movedFrom.has(address))
      .map(address => ({
        beforeAddress: Option.some(address),
        afterAddress: Option.none(),
      })),
  ]
}
