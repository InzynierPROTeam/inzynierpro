import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderActions,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { DocumentsTable } from './DocumentsTable'

export const DocumentsSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['sources.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button
          variant="outline"
          render={<Link to="/sources/add-eli" />}
        >
          {m['sources.addEli']()}
        </Button>
        <Button render={<Link to="/sources/add" />}>
          <Plus />
          {m['sources.add']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <DocumentsTable />
  </section>
)
