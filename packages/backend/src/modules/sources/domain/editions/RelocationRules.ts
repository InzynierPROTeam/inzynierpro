import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option } from 'effect'

import type { EditionRelocation, RecordedEdition } from '../SourceModel.js'
import type { AddressMoves } from './BuildWarningRules.js'

const cameFrom = (
  earlier: ReadonlyArray<DocumentEditionId>,
  olderId: DocumentEditionId,
  relocations: RecordedEdition['relocations'],
) => {
  if (relocations.length === 0) {
    return earlier.length - 1
  }

  const sources = new Set(relocations.flatMap(row => Option.toArray(row.fromEditionId)))

  return sources.has(olderId) ? 0 : earlier.findLastIndex(id => sources.has(id))
}

export const relocationChain = (
  olderId: DocumentEditionId,
  newerEditions: ReadonlyArray<RecordedEdition>,
): ReadonlyArray<ReadonlyArray<EditionRelocation>> => {
  const ids = [olderId, ...newerEditions.map(edition => edition.id)]
  const chain: Array<ReadonlyArray<EditionRelocation>> = []
  let current = newerEditions.length

  for (const [index, { relocations }] of [...newerEditions.entries()].toReversed()) {
    const position = index + 1

    if (position !== current) {
      continue
    }

    const previous = cameFrom(ids.slice(0, position), olderId, relocations)

    if (previous < 0) {
      return []
    }

    chain.unshift(
      relocations
        .filter(row => Option.exists(row.fromEditionId, id => ids.indexOf(id) === previous))
        .map(({ fromEditionId: _fromEditionId, ...relocation }) => relocation),
    )
    current = previous
  }

  return chain
}

export const followRelocations = (
  editions: ReadonlyArray<ReadonlyArray<EditionRelocation>>,
): ReadonlyArray<EditionRelocation> => {
  let followed: ReadonlyArray<EditionRelocation> = []

  for (const relocations of editions) {
    const bySource = new Map(relocations.map(row => [row.fromAddress, row]))
    const continued = new Set<DocumentSectionAddress>()

    const extended = followed.map(row => {
      const next = bySource.get(row.toAddress)

      if (next === undefined) {
        return row
      }

      continued.add(next.fromAddress)

      return { ...row, toAddress: next.toAddress, reason: next.reason }
    })

    const started = new Set(followed.map(row => row.fromAddress))

    followed = [
      ...extended,
      ...relocations.filter(
        row => !continued.has(row.fromAddress) && !started.has(row.fromAddress),
      ),
    ].filter(row => row.fromAddress !== row.toAddress)
  }

  return followed
}

export const retargetRelocations = (
  relocations: ReadonlyArray<EditionRelocation>,
  moves: AddressMoves,
) => {
  const retargeted: Array<EditionRelocation> = []
  const dropped: Array<DocumentSectionAddress> = []

  for (const relocation of relocations) {
    const toAddress = moves.get(relocation.toAddress)

    if (toAddress === undefined) {
      continue
    }

    if (toAddress === relocation.fromAddress) {
      dropped.push(relocation.fromAddress)
    } else {
      retargeted.push({ ...relocation, toAddress })
    }
  }

  return { retargeted, dropped }
}
