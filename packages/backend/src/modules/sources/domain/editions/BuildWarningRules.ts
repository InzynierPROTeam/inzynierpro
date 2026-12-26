import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { amendmentUnresolved } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliBuildId, EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Option } from 'effect'

import type { EliBuildWarning } from '../EliBuildModel.js'
import { warningIdentity } from '../EliBuildRules.js'
import { SourceConflict } from '../SourceErrors.js'

export type RecordedWarning = typeof EliBuildWarning.Type & {
  readonly buildId: EliBuildId
  readonly index: EliWarningIndex
}

export type WarningChoice = { readonly buildId: EliBuildId; readonly index: EliWarningIndex }

export type AddressMoves = ReadonlyMap<DocumentSectionAddress, DocumentSectionAddress>

export const requireOpenWarning = (
  warnings: ReadonlyArray<RecordedWarning>,
  choice: WarningChoice,
  saved: {
    readonly address: DocumentSectionAddress
    readonly originalAddress: Option.Option<DocumentSectionAddress>
    readonly changed: boolean
  },
) => {
  const warning = warnings.find(row => row.buildId === choice.buildId && row.index === choice.index)

  if (
    warning === undefined ||
    warning.handled ||
    (warning.kind === amendmentUnresolved && !saved.changed) ||
    Option.exists(
      warning.address,
      address => address !== saved.address && !Option.contains(saved.originalAddress, address),
    )
  ) {
    return Effect.fail(new SourceConflict())
  }

  return Effect.succeed(warning)
}

const isSamePlace = (left: Option.Option<string>, right: Option.Option<string>) =>
  Option.getOrNull(left) === Option.getOrNull(right)

export const followUnitSave = (
  warnings: ReadonlyArray<RecordedWarning>,
  {
    moves,
    handled,
    address: savedAddress,
  }: {
    readonly moves: AddressMoves
    readonly handled: Option.Option<RecordedWarning>
    readonly address: DocumentSectionAddress
  },
): ReadonlyArray<RecordedWarning> => {
  const identity = Option.map(handled, warningIdentity)
  const moved = (address: DocumentSectionAddress) => moves.get(address) ?? address

  return warnings.flatMap(warning => {
    if (warning.handled) {
      const resolutionAddress = Option.map(warning.resolutionAddress, moved)

      return isSamePlace(resolutionAddress, warning.resolutionAddress)
        ? []
        : [{ ...warning, resolutionAddress }]
    }

    if (Option.contains(identity, warningIdentity(warning))) {
      return [{ ...warning, handled: true, resolutionAddress: Option.some(savedAddress) }]
    }

    const address = Option.map(warning.address, moved)

    return isSamePlace(address, warning.address) ? [] : [{ ...warning, address }]
  })
}

export const followUnitRemoval = (
  warnings: ReadonlyArray<RecordedWarning>,
  removed: ReadonlySet<DocumentSectionAddress>,
) => {
  const isRemoved = (address: DocumentSectionAddress) => removed.has(address)

  if (warnings.some(row => !row.handled && Option.exists(row.address, isRemoved))) {
    return Effect.fail(new SourceConflict())
  }

  return Effect.succeed(
    warnings.flatMap(row =>
      Option.exists(row.resolutionAddress, isRemoved)
        ? [{ ...row, resolutionAddress: Option.none<DocumentSectionAddress>() }]
        : [],
    ),
  )
}

export const openWarnings = (warnings: ReadonlyArray<RecordedWarning>) => {
  const seen = new Set<string>()

  return warnings.filter(warning => {
    const identity = warningIdentity(warning)

    if (warning.handled || seen.has(identity)) {
      return false
    }

    seen.add(identity)

    return true
  })
}
