import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useNavigate } from '@tanstack/react-router'
import { BackLink } from '~admin/components/BackLink'
import { SelectField } from '~admin/components/SelectField'
import { m } from '~admin/paraglide/messages.js'

import { categoryOrderRouteApi } from '../utils'
import { ManagedCategories } from './ManagedCategories'
import { PathCategoryOrder } from './PathCategoryOrder'

export const CategoryOrderSection = () => {
  const { path: pathId } = categoryOrderRouteApi.useSearch()
  const navigate = useNavigate()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/oral-categories' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['oralCategories.order']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <ManagedCategories>
        {data => (
          <>
            <SelectField
              className="max-w-2xl"
              label={m['oralCategories.path']()}
              placeholder={m['oralCategories.choosePath']()}
              value={pathId}
              items={data.paths.map(path => ({ value: path.id, label: path.name }))}
              onChange={path => void navigate({ to: '/oral-categories/order', search: { path } })}
            />
            {pathId !== undefined && (
              <PathCategoryOrder
                key={pathId}
                pathId={pathId}
                categories={data.categories}
              />
            )}
          </>
        )}
      </ManagedCategories>
    </section>
  )
}
