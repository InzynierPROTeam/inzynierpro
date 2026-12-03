import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~platform/config/app'
import { OralFavoritesPage } from '~platform/features/oralFavorites/OralFavoritesPage'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/_oralValid/ustny/ulubione/')(
  {
    staticData: { backLabel: 'Ulubione pytania ustne' },
    component: OralFavoritesPage,
    head: () => ({ meta: seo({ title: 'Ulubione pytania ustne' }) }),
  },
)
