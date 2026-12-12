import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Counters } from '~admin/features/work/components/Counters'
import { m } from '~admin/paraglide/messages.js'

import { roleNames, staffRouteApi } from '../utils'
import { PermissionBadges } from './AccessBadges'

export const StartSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-8">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle
            className="break-words"
            render={<h1 />}
          >
            {session.user.name === ''
              ? m['start.greetingWithoutName']()
              : m['start.greeting']({ name: session.user.name })}
          </SectionHeaderTitle>
          <SectionHeaderDescription>
            {m['start.role']({ role: roleNames[session.role]() })}
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <div className="flex flex-col items-start gap-3">
        <h2 className="font-semibold">{m['start.yourPermissions']()}</h2>
        <PermissionBadges
          role={session.role}
          permissions={session.permissions}
        />
      </div>
      {hasPermission(session, workItemsHandlePermission) && <Counters />}
    </section>
  )
}
