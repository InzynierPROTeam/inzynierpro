import type { ManagedChambers } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import type { ManagedProcess } from '@inzpro/api-contracts/modules/admin-process/responses'
import { getCurrentUtcIsoDateTime } from '@inzpro/utils/date'
import { useState } from 'react'
import { SelectField } from '~admin/components/SelectField'
import { m } from '~admin/paraglide/messages.js'

import { upcomingSession } from '../lib/upcoming-session'
import { StageDateCard } from './StageDateCard'

const sharedScope = 'shared'

type StageDateGridProps = {
  sessions: ManagedChambers['sessions']
  districtChambers: ManagedChambers['districtChambers']
  process: ManagedProcess
}

export const StageDateGrid = ({ sessions, districtChambers, process }: StageDateGridProps) => {
  const [sessionId, setSessionId] = useState(
    () => upcomingSession(sessions, getCurrentUtcIsoDateTime())?.id,
  )

  const [scope, setScope] = useState<string>(sharedScope)
  const session = sessions.find(({ id }) => id === sessionId)
  const districtChamberId = districtChambers.find(({ id }) => id === scope)?.id ?? null

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SelectField
        label={m['process.session']()}
        value={sessionId}
        placeholder={m['process.chooseSession']()}
        items={sessions.map(({ id, name }) => ({ value: id, label: name }))}
        onChange={setSessionId}
      />
      <SelectField
        label={m['process.scope']()}
        value={scope}
        items={[
          { value: sharedScope, label: m['process.shared']() },
          ...districtChambers.map(({ id, shortName }) => ({ value: id, label: shortName })),
        ]}
        onChange={setScope}
      />
      {session && (
        <ul className="flex min-w-0 flex-col gap-3">
          {process.stages.map(stage => {
            const dates = process.dates.filter(
              date => date.stageId === stage.id && date.examSessionId === session.id,
            )

            const shared = dates.find(date => date.districtChamberId === null)

            return (
              <StageDateCard
                key={`${stage.id}-${session.id}-${scope}`}
                stage={stage}
                examSessionId={session.id}
                districtChamberId={districtChamberId}
                date={dates.find(date => date.districtChamberId === districtChamberId)}
                shared={districtChamberId === null ? undefined : shared}
              />
            )
          })}
        </ul>
      )}
    </div>
  )
}
