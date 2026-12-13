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

import { CatalogueFilters } from './CatalogueFilters'
import { QuestionsTable } from './QuestionsTable'

export const QuestionsSection = () => (
  <section className="app-layout-section gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['content.questions']()}</SectionHeaderTitle>
        <SectionHeaderDescription>{m['content.questionsDescription']()}</SectionHeaderDescription>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button render={<Link to="/content/written-questions/add" />}>
          <Plus />
          {m['content.add']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <div className="flex min-w-0 flex-col gap-4">
      <CatalogueFilters />
      <QuestionsTable />
    </div>
  </section>
)
