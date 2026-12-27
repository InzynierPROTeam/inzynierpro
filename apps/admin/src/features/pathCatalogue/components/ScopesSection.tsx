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

import { ScopesTable } from './ScopesTable'

export const ScopesSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['pathCatalogue.scopes']()}</SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/qualification-scopes/add" />}>
          <Plus />
          {m['pathCatalogue.addScope']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <ScopesTable />
  </section>
)
