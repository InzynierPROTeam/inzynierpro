import { Effect, Layer, Option } from 'effect'
import type { Journal } from '~backend/testing/Journal.js'

import { EditionRepository } from '../application/ports/EditionRepository.js'
import { ReferenceDocuments } from '../application/ReferenceDocuments.js'
import { ReferenceDocumentNotFound } from '../domain/SourceErrors.js'
import type { SourceEdition } from '../domain/SourceModel.js'

export const storedEdition = (journal: Journal, edition: Option.Option<SourceEdition>) =>
  Layer.mergeAll(
    Layer.mock(ReferenceDocuments, {
      requireEdition: () =>
        journal.note('read edition').pipe(
          Effect.andThen(Effect.fromOption(edition)),
          Effect.mapError(() => new ReferenceDocumentNotFound()),
        ),
    }),
    Layer.mock(EditionRepository, {
      lockEdition: id => journal.note(`lock edition ${id}`),
      edit: changed => journal.note(`edit ${changed.id}`),
      remove: id => journal.note(`remove edition ${id}`),
      share: changed => journal.note(`share ${changed.id} as ${changed.availability}`),
      addRelocation: (id, previous, relocation) =>
        journal.note(
          `relocate ${relocation.fromAddress} to ${relocation.toAddress} in ${id} after ${previous}`,
        ),
      replaceSections: (id, sections) =>
        journal.note(
          `sections ${sections.map(row => `${String(row.position)}:${row.address}`).join()} of ${id}`,
        ),
      removeRelocation: (_, address) => journal.note(`drop relocation ${address}`),
      retargetRelocation: (_, relocation) =>
        journal.note(`retarget ${relocation.fromAddress} to ${relocation.toAddress}`),
    }),
  )
