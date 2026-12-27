import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

import { categoryRouteApi } from '../utils'
import { CategoryDetails } from './CategoryDetails'
import { ManagedCategories } from './ManagedCategories'

export const CategorySection = () => {
  const { categoryId } = categoryRouteApi.useParams()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/oral-categories' }} />
      <ManagedCategories>
        {data => {
          const category = data.categories.find(({ id }) => id === categoryId)

          return category ? (
            <CategoryDetails
              key={category.id}
              category={category}
              paths={data.paths}
            />
          ) : (
            <EmptyMessage title={m['oralCategories.notFound']()} />
          )
        }}
      </ManagedCategories>
    </section>
  )
}
