import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { TeamTable } from './TeamTable'

export const TeamSection = () => (
  <section className="app-layout-section gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['team.title']()}</SectionHeaderTitle>
        <SectionHeaderDescription>{m['team.description']()}</SectionHeaderDescription>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/team/add" />}>
          <UserPlus />
          {m['team.add']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <TeamTable />
  </section>
)
