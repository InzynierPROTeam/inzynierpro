import { Effect, Layer, Option } from 'effect'
import { ChamberProposalWork } from '~backend/modules/editorial-work/public.js'
import { ExamDateAnnouncements } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import {
  type AnnouncedSession,
  ChamberRecords,
  ChamberUpdateProposalLookup,
  ChamberUpdateProposals,
  ChamberUpdates,
} from '~backend/modules/qualifications/public.js'
import { makeStaffJournal } from '~backend/modules/qualifications/testing/CatalogueStubs.js'
import * as samples from '~backend/modules/qualifications/testing/ChamberUpdateSamples.js'

export const chamberList = {
  generalChambers: [{ id: samples.generalChamberId, code: 'piib', shortName: 'PIIB' }],
  districtChambers: [],
}

const createdAt = samples.createdAt

export const chamberProposalWorld = ({
  refused = false,
  proposed = true,
  announcement = Option.none<AnnouncedSession>(),
  current = Option.some(samples.officeBefore),
} = {}) => {
  const journal = makeStaffJournal({ refused })

  const layer = Layer.mergeAll(
    journal.transaction,
    journal.staff,
    Layer.mock(ChamberRecords)({
      chambers: Effect.succeed(chamberList),
      details: () =>
        Effect.succeed({
          contacts: { offices: [], websites: [] },
          process: { stages: [], dates: [], checklistItems: [] },
          sessions: [],
        }),
      read: () =>
        Effect.succeed({
          chamber: { kind: 'general', id: samples.generalChamberId, shortName: 'PIIB' },
          name: Option.some('Biuro'),
          current,
        }),
    }),
    Layer.mock(ChamberProposalWork)({
      open: ({ name }) => journal.note(`open ${name}`).pipe(Effect.as(samples.proposalItemId)),
      settle: (_, __, status) => journal.note(`settle ${status}`),
    }),
    Layer.mock(ChamberUpdateProposals)({ record: () => journal.note('record') }),
    Layer.mock(ChamberUpdateProposalLookup)({
      find: itemId =>
        Effect.succeed(
          proposed
            ? Option.some({
                itemId,
                authorName: Option.some('Redaktor'),
                createdAt,
                change: samples.officeChange,
                before: Option.some(samples.officeBefore),
              })
            : Option.none(),
        ),
    }),
    Layer.mock(ChamberUpdates)({
      apply: () => journal.note('apply').pipe(Effect.as({ announcement })),
    }),
    Layer.mock(LearnerPaths)({}),
    Layer.mock(ExamDateAnnouncements)({
      announce: session => journal.note(`announce ${session.name}`),
    }),
  )

  return { journal, layer }
}
