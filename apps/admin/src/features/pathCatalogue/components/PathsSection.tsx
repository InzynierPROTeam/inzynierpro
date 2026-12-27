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

import { PathsTable } from './PathsTable'

export const PathsSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['pathCatalogue.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/path-catalogue/add" />}>
          <Plus />
          {m['pathCatalogue.addPath']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <PathsTable />
  </section>
)
