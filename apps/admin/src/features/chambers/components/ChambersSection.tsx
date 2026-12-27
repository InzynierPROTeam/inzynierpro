import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { ChambersTable } from './ChambersTable'
import { GeneralChamberContacts } from './GeneralChamberContacts'

export const ChambersSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['chambers.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/chambers/add" />}>
          <Plus />
          {m['chambers.add']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <GeneralChamberContacts />
    <ChambersTable />
  </section>
)
