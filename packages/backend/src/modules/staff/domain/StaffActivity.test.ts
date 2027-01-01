import { describe, expect, it } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  clearCompatibilityFlagOperation,
  contentProposalOperations,
  proposeChamberUpdateOperation,
  staffOperations,
  submitCandidatesOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Option, String as Str } from 'effect'

import { activityRecord } from './StaffActivity.js'

const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')
const targetId = UserId.make('0190a000-0000-7000-8000-000000000002')
const resourceId = WorkItemId.make('0190a000-0000-7000-8000-000000000003')
const occurredAt = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

describe('StaffActivity', () => {
  it('records the actor and the account acted on', () => {
    expect(activityRecord({ actorId, operation: 'add_team_member', targetId }, occurredAt)).toEqual(
      {
        actorKind: 'account',
        actorUserId: Option.some(actorId),
        operation: 'add_team_member',
        targetUserId: Option.some(targetId),
        resourceId: Option.none(),
        occurredAt,
      },
    )
  })

  it('records the resource acted on', () => {
    expect(
      activityRecord({ actorId, operation: 'note_work', resourceId }, occurredAt),
    ).toMatchObject({ targetUserId: Option.none(), resourceId: Option.some(resourceId) })
  })

  it('records a bootstrap, which no account makes', () => {
    expect(activityRecord({ operation: 'bootstrap_staff', targetId }, occurredAt)).toMatchObject({
      actorKind: 'bootstrap',
      actorUserId: Option.none(),
    })
  })

  it('has an operation for every change made through an admin endpoint or an MCP tool', () => {
    const mutations = Object.values(Api.groups).flatMap(group =>
      Object.entries<{ readonly path: string; readonly method: string }>(group.endpoints)
        .filter(
          ([, endpoint]) => endpoint.path.startsWith('/api/v1/admin/') && endpoint.method !== 'GET',
        )
        .flatMap(([name]) => {
          switch (name) {
            case 'GetEditorialQueues':
              return []
            case 'PublishBatch':
              return ['publish_written_draft', 'publish_oral_draft']
            case 'ApproveCategoryReview':
              return ['create_oral_category']
            default:
              return [Str.pascalToSnake(name)]
          }
        }),
    )

    const proposalTools = [
      ...contentProposalOperations.filter(
        operation => operation !== clearCompatibilityFlagOperation,
      ),
      proposeChamberUpdateOperation,
      submitCandidatesOperation,
      'next_candidates',
      'request_image',
    ]

    expect([...staffOperations].sort()).toEqual(
      [...new Set([...mutations, ...proposalTools])].sort(),
    )
  })
})
