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

import { CandidatesTable } from './CandidatesTable'

export const CandidatesSection = () => (
  <section className="app-layout-section gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['candidates.title']()}</SectionHeaderTitle>
        <SectionHeaderDescription>{m['candidates.intro']()}</SectionHeaderDescription>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/candidates/add" />}>
          <Plus />
          {m['candidates.add']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <CandidatesTable />
  </section>
)
