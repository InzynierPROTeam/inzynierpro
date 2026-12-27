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

import { SyllabiTable } from './SyllabiTable'

export const SyllabiSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['syllabi.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button
          variant="outline"
          render={<Link to="/syllabi/paths" />}
        >
          {m['syllabi.pathOrder']()}
        </Button>
        <Button
          variant="outline"
          render={<Link to="/syllabi/add-series" />}
        >
          {m['syllabi.addSeries']()}
        </Button>
        <Button render={<Link to="/syllabi/add" />}>
          <Plus />
          {m['syllabi.addEdition']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <SyllabiTable />
  </section>
)
