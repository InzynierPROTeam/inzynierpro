import { mcpPath } from '@inzpro/domain/modules/identity/oauth'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { env } from '~admin/lib/env'
import { m } from '~admin/paraglide/messages.js'

import { ConnectedAppsTable } from './ConnectedAppsTable'

export const ConnectedAppsSection = () => (
  <section className="app-layout-section gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['connectedApps.title']()}</SectionHeaderTitle>
        <SectionHeaderDescription>{m['connectedApps.description']()}</SectionHeaderDescription>
        <SectionHeaderDescription className="break-all">
          {m['connectedApps.serverAddress']({ url: new URL(mcpPath, env.VITE_API_URL).href })}
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <ConnectedAppsTable />
  </section>
)
