import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { Card, CardContent } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

type CategoryListProps = { data: ManagedOralCategories }

export const CategoryList = ({ data }: CategoryListProps) =>
  data.categories.length === 0 ? (
    <EmptyMessage title={m['oralCategories.empty']()} />
  ) : (
    <Card>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {data.categories.map(category => (
            <li
              key={category.id}
              className="flex min-w-0 flex-col py-3 text-sm wrap-anywhere"
            >
              <Link
                to="/oral-categories/$categoryId"
                params={{ categoryId: category.id }}
                className="font-medium underline-offset-4 hover:underline"
              >
                {category.name}
              </Link>
              {category.description !== null && (
                <span className="text-muted-foreground">{category.description}</span>
              )}
              <span className="text-muted-foreground">
                {m['oralCategories.counts']({
                  questions: category.questionCount,
                  paths: category.paths.length,
                })}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
