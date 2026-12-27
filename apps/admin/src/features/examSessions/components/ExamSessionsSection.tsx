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

import { ExamSessionsTable } from './ExamSessionsTable'

export const ExamSessionsSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['examSessions.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/exam-sessions/add" />}>
          <Plus />
          {m['examSessions.add']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <ExamSessionsTable />
  </section>
)
