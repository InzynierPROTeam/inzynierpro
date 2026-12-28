import {
  ChamberUpdate as ChamberUpdateInput,
  ExamSessionUpdate,
  OfficeUpdate,
  StageDateUpdate,
  WebsiteUpdate,
} from '@inzpro/api-contracts/modules/chamber-updates/requests'
import {
  examSessionUpdate,
  officeUpdate,
  stageDateUpdate,
  websiteUpdate,
} from '@inzpro/domain/modules/exam-calendar/chamber-update'
import { Option, Schema, Struct } from 'effect'
import {
  type ChamberDetails,
  ChamberUpdate,
  type UpdatedChamber,
} from '~backend/modules/qualifications/public.js'

export const toChange = (input: ChamberUpdateInput) => Schema.decodeSync(ChamberUpdate)(input)

const toInput = <S extends Schema.Codec<unknown, unknown>>(schema: S, update: ChamberUpdate) =>
  Schema.decodeSync(schema)(Schema.encodeSync(ChamberUpdate)(update))

export const toDetails = (
  owner: typeof UpdatedChamber.Type,
  { contacts, process, sessions }: ChamberDetails,
) => ({
  offices: contacts.offices.map(office =>
    toInput(OfficeUpdate, {
      kind: officeUpdate,
      owner,
      officeId: Option.some(office.id),
      entry: Struct.omit(office, ['id', 'checkedAt']),
    }),
  ),
  websites: contacts.websites.map(website =>
    toInput(WebsiteUpdate, {
      kind: websiteUpdate,
      owner,
      websiteId: Option.some(website.id),
      entry: Struct.omit(website, ['id', 'checkedAt']),
    }),
  ),
  stages: process.stages.map(({ id, name }) => ({ stageId: id, name })),
  stageDates: process.dates.map(date =>
    toInput(StageDateUpdate, {
      kind: stageDateUpdate,
      stageId: date.stageId,
      entry: {
        examSessionId: date.examSessionId,
        districtChamberId: date.districtChamberId,
        startsAt: date.startsAt,
        endsAt: date.endsAt,
        isConfirmed: date.isConfirmed,
        sourceUrl: date.sourceUrl,
      },
    }),
  ),
  examSessions: sessions.map(session =>
    toInput(ExamSessionUpdate, {
      kind: examSessionUpdate,
      sessionId: session.id,
      entry: Struct.omit(session, ['id', 'generalChamberId', 'checkedAt']),
    }),
  ),
})
