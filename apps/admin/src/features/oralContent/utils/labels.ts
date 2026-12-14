import type { OralStructureChange } from '@inzpro/api-contracts/modules/oral-content/responses'
import { m } from '~admin/paraglide/messages.js'

export const sourceKindNames = {
  recollection: m['oralContent.recollection'],
  official: m['oralContent.official'],
}

const structureChangeNames = {
  path_added: ({ label }) => m['oralContent.pathAdded']({ name: label ?? '' }),
  path_removed: ({ label }) => m['oralContent.pathRemoved']({ name: label ?? '' }),
  chamber_added: ({ label }) => m['oralContent.chamberAdded']({ name: label ?? '' }),
  chamber_removed: ({ label }) => m['oralContent.chamberRemoved']({ name: label ?? '' }),
  reordered: ({ previousPosition, position }) =>
    m['oralContent.reordered']({ before: previousPosition ?? 0, after: position ?? 0 }),
} satisfies Record<OralStructureChange['kind'], (change: OralStructureChange) => string>

export const structureChangeName = (change: OralStructureChange) =>
  structureChangeNames[change.kind](change)
