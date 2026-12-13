import type { OralStructureChange } from '@inzpro/api-contracts/modules/oral-content/responses'
import { Match } from 'effect'
import { m } from '~admin/paraglide/messages.js'

export const sourceKindNames = {
  recollection: m['oralContent.recollection'],
  official: m['oralContent.official'],
}

export const structureChangeName = (change: OralStructureChange) =>
  Match.value(change.kind).pipe(
    Match.when('path_added', () => m['oralContent.pathAdded']({ name: change.label ?? '' })),
    Match.when('path_removed', () => m['oralContent.pathRemoved']({ name: change.label ?? '' })),
    Match.when('chamber_added', () => m['oralContent.chamberAdded']({ name: change.label ?? '' })),
    Match.when('chamber_removed', () =>
      m['oralContent.chamberRemoved']({ name: change.label ?? '' }),
    ),
    Match.when('reordered', () =>
      m['oralContent.reordered']({
        before: change.previousPosition ?? 0,
        after: change.position ?? 0,
      }),
    ),
    Match.exhaustive,
  )
