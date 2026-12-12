import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { WorkTable } from './WorkTable'

export const QueueSection = () => (
  <section className="app-layout-section gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['work.title']()}</SectionHeaderTitle>
        <SectionHeaderDescription>{m['work.intro']()}</SectionHeaderDescription>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/work/add" />}>
          <Plus />
          {m['work.add']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <WorkTable />
  </section>
)
