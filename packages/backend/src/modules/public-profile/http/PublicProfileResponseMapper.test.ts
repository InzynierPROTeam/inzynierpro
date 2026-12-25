import { describe, expect, it } from '@effect/vitest'
import { PublicProfile as PublicProfileResponse } from '@inzpro/api-contracts/modules/profiles/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Option, Schema } from 'effect'
import { EarnedBadge } from '~backend/modules/gamification/public.js'
import { UserQualificationPath } from '~backend/modules/preparation/public.js'

import * as PublicProfileResponseMapper from './PublicProfileResponseMapper.js'

const id = (suffix: number) => `00000000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

const path = Schema.decodeUnknownSync(Schema.toType(UserQualificationPath))({
  id: id(1),
  name: 'Drogowa',
  specialization: {
    id: id(2),
    code: 'inzynieryjna-drogowa',
    name: 'Drogowa',
    description: Option.none(),
  },
  qualificationKind: { id: id(3), code: 'kierowanie', name: 'Kierowanie' },
  qualificationScope: { id: id(4), code: 'bez-ograniczen', name: 'Bez ograniczeń' },
  accessScope: 'written',
  version: 1,
  archived: false,
  generalChamberId: id(5),
  districtChamber: Option.none(),
  goal: {
    version: 1,
    examSessionId: id(6),
    sessionName: 'Jesień 2026',
    sessionIsConfirmed: true,
    writtenAt: DateTime.makeUnsafe('2026-11-20T08:00:00.000Z'),
    oralPlanningAt: DateTime.makeUnsafe('2026-12-04T08:00:00.000Z'),
    oralExamDate: Option.none(),
    accessScopeAtChange: 'written',
  },
})

const Assembled = Schema.toType(
  Schema.Struct({
    profile: Schema.Struct({
      userId: UserId,
      name: Schema.String,
      image: Schema.Option(Schema.String),
      privateProfile: Schema.Boolean,
    }),
    totalXp: LearningXp,
    badges: Schema.Array(EarnedBadge),
    currentStreak: StreakLength,
    paths: Schema.Array(UserQualificationPath),
  }),
)

const assemble = Schema.decodeUnknownSync(Assembled)

const assembled = assemble({
  profile: {
    userId: id(7),
    name: 'Anna Nowak',
    image: Option.some('https://example.com/a.png'),
    privateProfile: true,
  },
  totalXp: 40,
  badges: [
    { code: 'first_written_session', earnedAt: DateTime.makeUnsafe('2026-11-01T10:00:00.000Z') },
  ],
  currentStreak: 3,
  paths: [path],
})

describe('PublicProfileResponseMapper', () => {
  it('shows only what is public: no identifiers of the account, dates of badges or privacy', () => {
    const response = PublicProfileResponseMapper.toResponse(assembled)

    expect(response).toEqual({
      name: 'Anna Nowak',
      image: 'https://example.com/a.png',
      totalXp: 40,
      badges: [{ code: 'first_written_session' }],
      currentStreak: 3,
      paths: [
        {
          specialization: { id: id(2), name: 'Drogowa' },
          qualificationKind: { id: id(3), name: 'Kierowanie' },
          qualificationScope: { id: id(4), name: 'Bez ograniczeń' },
          examSession: { id: id(6), name: 'Jesień 2026', writtenAt: '2026-11-20T08:00:00.000Z' },
        },
      ],
    })
  })

  it('answers a profile without a picture or paths', () => {
    const response = PublicProfileResponseMapper.toResponse(
      assemble({
        profile: { userId: id(7), name: 'Jan', image: Option.none(), privateProfile: false },
        totalXp: 0,
        badges: [],
        currentStreak: 0,
        paths: [],
      }),
    )

    expect(Schema.decodeSync(PublicProfileResponse)(response)).toMatchObject({
      image: null,
      paths: [],
    })
  })
})
