import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~platform/config/app'
import { FavoritesPage } from '~platform/features/favorites/FavoritesPage'

export const Route = createFileRoute(
  '/(app)/_authenticated/_onboarded/_writtenValid/nauka/ulubione/',
)({
  staticData: { backLabel: 'Ulubione' },
  component: FavoritesPage,
  head: () => ({ meta: seo({ title: 'Ulubione pytania' }) }),
})
