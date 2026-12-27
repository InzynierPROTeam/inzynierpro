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

import { CategoryList } from './CategoryList'
import { ManagedCategories } from './ManagedCategories'

export const OralCategoriesSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['oralCategories.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
      <SectionHeaderActions>
        <Button
          variant="outline"
          render={<Link to="/oral-categories/order" />}
        >
          {m['oralCategories.order']()}
        </Button>
        <Button render={<Link to="/oral-categories/add" />}>
          <Plus />
          {m['oralCategories.add']()}
        </Button>
      </SectionHeaderActions>
    </SectionHeader>
    <ManagedCategories>{data => <CategoryList data={data} />}</ManagedCategories>
  </section>
)
