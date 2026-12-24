import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'

import type { AddressMoves } from './BuildWarningRules.js'
import type { EditionRelocation } from './SourceModel.js'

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
