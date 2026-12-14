import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { KnowledgeCheckFilters } from './KnowledgeCheckFilters'
import { KnowledgeChecksTable } from './KnowledgeChecksTable'

export const KnowledgeCheckCatalogueSection = () => (
  <section className="app-layout-section gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>
          {m['knowledgeCheckContent.title']()}
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <div className="flex min-w-0 flex-col gap-4">
      <KnowledgeCheckFilters />
      <KnowledgeChecksTable />
    </div>
  </section>
)
